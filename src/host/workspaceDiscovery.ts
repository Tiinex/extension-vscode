import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { lstat, mkdtemp, readdir, rm } from 'node:fs/promises';
import { safeTarget } from '../core/paths';
import { carrierDownloadName } from '../core/carrierFilename';
import { sha256File, withZipFile, withZipEntryFile, withZipSnapshot, ZipEntryInfo } from './zip';

export type StandaloneWorkspaceCandidate = { source: string; kind: 'directory' | 'archive'; name: string };
export interface PreparedStandaloneWorkspace {
  candidate: StandaloneWorkspaceCandidate;
  root: string;
  archiveFiles?: ReadonlyMap<string, { bytes: number; sha256: string }>;
}
const manifestPattern = /^\.topics\/\.workspaces\/[^/]+\.workspace\.md$/i;
const ignoredDirectories = new Set(['.git', '.tiinex', 'node_modules', '.release', '.outgoing-handoff-packages']);

export function workspaceArchiveName(name: string): boolean {
  return /\.zip(?:\.docx)?$/i.test(name) && !carrierDownloadName(name.replace(/\.docx$/i, ''));
}

/** A direct descriptor or a single enclosing folder, not an arbitrary subtree
 * chosen from a mixed archive. Never discard other members to make it fit. */
export function workspaceArchiveLayout(entries: readonly ZipEntryInfo[]): { prefix: string; files: ZipEntryInfo[] } {
  const files = entries.filter(entry => !entry.directory);
  const descriptors = files.filter(entry => manifestPattern.test(entry.path) || manifestPattern.test(entry.path.slice(entry.path.indexOf('/') + 1)));
  const roots = new Set(descriptors.some(entry => manifestPattern.test(entry.path)) ? [''] : descriptors.map(entry => entry.path.slice(0, entry.path.indexOf('/') + 1)));
  if (roots.size !== 1) throw new Error('tiinex.workspace-discovery.archive-workspace-root-unresolved-or-ambiguous');
  const prefix = [...roots][0];
  if (prefix && entries.some(entry => entry.path !== prefix.slice(0, -1) && !entry.path.startsWith(prefix))) {
    throw new Error('tiinex.workspace-discovery.archive-material-outside-workspace');
  }
  // The actual descriptor and identity are qualified by Core after extraction.
  return { prefix, files };
}

async function directoryCandidate(root: string): Promise<boolean> {
  try {
    for (const component of [root, path.join(root, '.topics'), path.join(root, '.topics', '.workspaces')]) {
      const info = await lstat(component);
      if (!info.isDirectory() || info.isSymbolicLink()) return false;
    }
    return (await readdir(path.join(root, '.topics', '.workspaces'), { withFileTypes: true }))
      .some(entry => entry.isFile() && /\.workspace\.md$/i.test(entry.name));
  } catch (error) {
    if (['ENOENT', 'ENOTDIR'].includes((error as NodeJS.ErrnoException).code || '')) return false;
    throw error;
  }
}

/** Discovery is a shallow, read-only candidate list. No source is qualified by
 * its filename; no archive is extracted or executed during discovery. */
export async function discoverStandaloneWorkspaces(folder: string): Promise<StandaloneWorkspaceCandidate[]> {
  const root = path.resolve(folder);
  const result: StandaloneWorkspaceCandidate[] = [];
  if (await directoryCandidate(root)) result.push({ source: root, kind: 'directory', name: path.basename(root) });
  const entries = await readdir(root, { withFileTypes: true });
  for (const entry of entries.sort((a,b) => a.name.localeCompare(b.name))) {
    const source = path.join(root, entry.name);
    if (entry.isDirectory() && !ignoredDirectories.has(entry.name) && await directoryCandidate(source)) {
      result.push({ source, kind: 'directory', name: entry.name });
    } else if (entry.isFile() && workspaceArchiveName(entry.name)) {
      let candidate = false;
      try { await withZipFile(source, async archive => workspaceArchiveLayout(archive.entries), { exactPaths: true }); candidate = true; }
      catch { /* ordinary or incomplete archive */ }
      if (candidate) result.push({ source, kind: 'archive', name: entry.name });
    }
  }
  return result;
}

/** Session-local presentation dismissal. Use filesystem change identity, not
 * content qualification: no reads of file payloads, no source writes. Nested
 * material changes matter; excluded host/Git/cache directories do not. */
async function workspaceDiscoveryChangeIdentity(candidate: StandaloneWorkspaceCandidate): Promise<string> {
  const digest = createHash('sha256');
  const visit = async (target: string, relative: string): Promise<void> => {
    const info = await lstat(target, { bigint: true });
    if (info.isDirectory() && !info.isSymbolicLink()) {
      digest.update(JSON.stringify([relative, 'directory', String(info.dev), String(info.ino)]));
      const entries = (await readdir(target, { withFileTypes: true })).sort((a,b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
      for (const entry of entries) {
        if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue;
        await visit(path.join(target, entry.name), relative ? `${relative}/${entry.name}` : entry.name);
      }
    } else {
      digest.update(JSON.stringify([relative, String(info.mode), String(info.dev), String(info.ino), String(info.size), String(info.mtimeNs), String(info.ctimeNs)]));
    }
  };
  const current = await standaloneWorkspaceCandidate(candidate.source);
  if (current.kind !== candidate.kind) throw new Error('tiinex.workspace-discovery.source-changed');
  await visit(current.source, '');
  return digest.digest('hex');
}

export class WorkspaceDiscoveryDismissals {
  private readonly closed = new Map<string, { kind: StandaloneWorkspaceCandidate['kind']; signature: string }>();

  async close(candidate: StandaloneWorkspaceCandidate): Promise<void> {
    const signature = await workspaceDiscoveryChangeIdentity(candidate);
    this.closed.set(path.resolve(candidate.source), { kind: candidate.kind, signature });
  }

  /** Dismiss the currently presented sources independently. A disappearing
   * source must not prevent the other rows from being dismissed. */
  async clear(candidates: readonly StandaloneWorkspaceCandidate[]): Promise<void> {
    const results = await Promise.allSettled(candidates.map(candidate => this.close(candidate)));
    const failed = results.filter(result => result.status === 'rejected');
    if (failed.length) throw new Error(`${failed.length} Workspace source(s) changed or became unavailable while clearing.`);
  }

  /** Only closed rows need a recursive metadata read. Failure to establish
   * unchanged identity must not silently suppress a potentially new source. */
  async visible(candidates: readonly StandaloneWorkspaceCandidate[]): Promise<StandaloneWorkspaceCandidate[]> {
    const visible: StandaloneWorkspaceCandidate[] = [];
    for (const candidate of candidates) {
      const key = path.resolve(candidate.source);
      const closed = this.closed.get(key);
      if (closed) {
        try {
          if (candidate.kind === closed.kind && await workspaceDiscoveryChangeIdentity(candidate) === closed.signature && this.closed.get(key) === closed) continue;
        } catch { /* a source changed or cannot be confirmed unchanged */ }
        if (this.closed.get(key) === closed) this.closed.delete(key);
      }
      visible.push(candidate);
    }
    return visible;
  }

  /** Existing direct-entry/descriptor watches handle qualification. Observe
   * deeper changes only for dismissed directory sources. */
  affectsClosedDirectory(target: string): boolean {
    for (const [source, entry] of this.closed) {
      if (entry.kind !== 'directory') continue;
      const relative = path.relative(source, target);
      if (!relative || path.isAbsolute(relative) || relative === '..' || relative.startsWith(`..${path.sep}`)) continue;
      if (!relative.split(path.sep).some(part => ignoredDirectories.has(part))) return true;
    }
    return false;
  }
}

export async function standaloneWorkspaceCandidate(sourceValue: string): Promise<StandaloneWorkspaceCandidate> {
  const source = path.resolve(sourceValue);
  const info = await lstat(source);
  if (info.isDirectory() && !info.isSymbolicLink()) return { source, kind: 'directory', name: path.basename(source) };
  if (info.isFile() && workspaceArchiveName(source)) return { source, kind: 'archive', name: path.basename(source) };
  throw new Error('tiinex.workspace-discovery.select-directory-or-workspace-zip');
}

/** Keep archive extraction private and operation-local. Source directories are
 * read-only inputs. Preserve the exact archive member set and digest for the
 * pre-publication comparison, including arbitrary and empty binary material. */
export async function withStandaloneWorkspaceRoots<T>(candidates: readonly StandaloneWorkspaceCandidate[], work: (sources: PreparedStandaloneWorkspace[]) => Promise<T>): Promise<T> {
  if (!candidates.length) throw new Error('tiinex.workspace-discovery.selection-empty');
  const scratch = await mkdtemp(path.join(os.tmpdir(), 'tiinex-standalone-workspace-'));
  try {
    const sources: PreparedStandaloneWorkspace[] = [];
    for (const [index, original] of candidates.entries()) {
      const candidate = await standaloneWorkspaceCandidate(original.source);
      if (candidate.kind !== original.kind) throw new Error('tiinex.workspace-discovery.source-changed');
      if (candidate.kind === 'directory') {
        sources.push({ candidate, root: candidate.source });
        continue;
      }
      const destination = path.join(scratch, `archive-${index}`);
      const prepared = await withZipSnapshot(candidate.source, snapshot => withZipFile(snapshot, async archive => {
        const layout = workspaceArchiveLayout(archive.entries);
        await archive.extract(destination);
        const root = layout.prefix ? safeTarget(destination, layout.prefix) : destination;
        const archiveFiles = new Map<string, { bytes: number; sha256: string }>();
        for (const file of layout.files) {
          const relative = file.path.slice(layout.prefix.length);
          archiveFiles.set(relative, { bytes: file.bytes, sha256: await sha256File(safeTarget(root, relative)) });
        }
        return { candidate, root, archiveFiles };
      }, { exactPaths: true }));
      sources.push(prepared);
    }
    return await work(sources);
  } finally { await rm(scratch, { recursive: true, force: true, maxRetries: 5, retryDelay: 75 }); }
}

/** The reviewed carrier must contain the same archive files, not a silently
 * filtered/reencoded subset. Core decides Workspace identity and qualification. */
export async function verifyStandaloneArchiveCarrier(filename: string, workspaces: ReadonlyArray<{ workspaceId: string; archivePath: string }>, expected: ReadonlyMap<string, PreparedStandaloneWorkspace>): Promise<void> {
  if (![...expected.values()].some(source => source.archiveFiles)) return;
  await withZipFile(filename, async carrier => {
    for (const [id, source] of expected) {
      if (!source.archiveFiles) continue;
      const files = source.archiveFiles;
      const matches = workspaces.filter(workspace => workspace.workspaceId === id && workspace.archivePath);
      if (matches.length !== 1) throw new Error(`tiinex.workspace-discovery.carried-workspace-unresolved:${id}`);
      await withZipEntryFile(carrier, matches[0].archivePath, nestedPath => withZipFile(nestedPath, async nested => {
        const actual = nested.entries.filter(entry => !entry.directory);
        if (actual.length !== files.size || actual.some(entry => !files.has(entry.path))) throw new Error(`tiinex.workspace-discovery.archive-file-set-changed:${id}`);
        for (const entry of actual) {
          const expectedFile = files.get(entry.path)!;
          const identity = await nested.identity(entry.path);
          if (identity.bytes !== expectedFile.bytes || identity.sha256 !== expectedFile.sha256) throw new Error(`tiinex.workspace-discovery.archive-bytes-changed:${id}:${entry.path}`);
        }
      }, { exactPaths: true }));
    }
  }, { exactPaths: true });
}
