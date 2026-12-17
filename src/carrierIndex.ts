import path from 'node:path';
import { readFile, readdir, stat } from 'node:fs/promises';
import { makeIndexedArtifact, IndexedArtifact, normalizePath } from './core/artifactTree';
import { comparePackageRecency } from './core/outgoingUx';
import { carrierDownloadName, newestCarrierDownloads } from './core/carrierFilename';
import { withZipFile, withZipEntryFile, withZipSnapshot, readExactZipEntryFromFile, sha256File } from './host/zip';

export interface IndexedWorkspaceFile { path: string; bytes: number; directory: boolean; mtimeMs: number }

export interface IndexedCarrierWorkspace {
  workspaceId: string;
  label: string;
  descriptorPath: string;
  archivePath: string;
  repository: string;
  ref: string;
  descriptorMarkdown: string;
  artifacts: IndexedArtifact[];
  files: IndexedWorkspaceFile[];
}

export interface IndexedCarrierPackage {
  packagePath: string;
  filename: string;
  mtimeMs: number;
  bytes: number;
  /** Exact bytes read and qualified when this carrier was indexed. */
  sourceSha256: string;
  carrierFiles: IndexedWorkspaceFile[];
  carrierArtifacts: IndexedArtifact[];
  workspaces: IndexedCarrierWorkspace[];
  workspaceIdentityQualified?: boolean;
}

export interface IndexedLocalWorkspace {
  workspaceId: string;
  root: string;
  artifacts: IndexedArtifact[];
}

export async function indexCarrierPackage(packagePath: string): Promise<IndexedCarrierPackage> {
  const resolved = path.resolve(packagePath);
  const info = await stat(resolved);
  if (!info.isFile()) throw new Error('tiinex.discovery.package-not-file');
  return withZipSnapshot(resolved, async (snapshot, digest) => withZipFile(snapshot, async outer => {
  const outerEntries = outer.entries;
  const carrierFiles: IndexedWorkspaceFile[] = outerEntries.map((entry) => ({
    path: normalizePath(entry.path),
    bytes: entry.bytes,
    directory: entry.directory,
    mtimeMs: entry.mtimeMs
  }));
  const carrierArtifacts: IndexedArtifact[] = [];
  const descriptorEntries = outerEntries.filter((entry) => !entry.directory && /\.workspace\.md$/i.test(entry.path));
  const workspaces: IndexedCarrierWorkspace[] = [];

  for (const entry of outerEntries.filter(item => !item.directory && /\.md$/i.test(item.path) && !/\.workspace\.md$/i.test(item.path))) {
    const artifact = makeIndexedArtifact({ path: entry.path, carrierPath: entry.path, markdown: (await outer.read(entry.path)).toString('utf8'), mtimeMs: entry.mtimeMs });
    if (artifact) carrierArtifacts.push(artifact);
  }

  for (const descriptorEntry of descriptorEntries) {
    const descriptorMarkdown = (await outer.read(descriptorEntry.path)).toString('utf8');
    const descriptorArtifact = makeIndexedArtifact({ path: descriptorEntry.path, carrierPath: descriptorEntry.path, markdown: descriptorMarkdown, mtimeMs: descriptorEntry.mtimeMs });
    if (descriptorArtifact) carrierArtifacts.push(descriptorArtifact);
    const prefix = descriptorEntry.path.replace(/\.workspace\.md$/i, '');
    const archivePath = `${prefix}.workspace.zip`;
    const archiveMatch = outerEntries.filter((item) => item.path === archivePath && !item.directory);
    const workspaceId = workspaceIdFromDescriptorPath(descriptorEntry.path);
    const label = workspaceLabel(descriptorMarkdown, workspaceId);
    const repository = field(descriptorMarkdown, 'Repository');
    const ref = field(descriptorMarkdown, 'Ref');
    const artifacts: IndexedArtifact[] = [];
    let files: IndexedWorkspaceFile[] = [];
    if (archiveMatch.length === 1) {
      await withZipEntryFile(outer, archivePath, filename => withZipFile(filename, async nested => {
        files = [...nested.entries];
        for (const entry of nested.entries.filter(item => !item.directory && /\.md$/i.test(item.path))) {
          const artifact = makeIndexedArtifact({ workspaceId, path: entry.path, carrierPath: `${archivePath}::${entry.path}`, markdown: (await nested.read(entry.path)).toString('utf8'), mtimeMs: entry.mtimeMs });
          if (artifact) artifacts.push(artifact);
        }
      }));
    }
    workspaces.push({ workspaceId, label, descriptorPath: descriptorEntry.path, archivePath: archiveMatch.length === 1 ? archivePath : '', repository, ref, descriptorMarkdown, artifacts, files });
  }

  workspaces.sort((a, b) => a.workspaceId.localeCompare(b.workspaceId, undefined, { sensitivity: 'base' }));
  carrierArtifacts.sort((a, b) => a.path.localeCompare(b.path));
  const after = await stat(resolved);
  if (!after.isFile() || after.size !== info.size || after.mtimeMs !== info.mtimeMs || after.ctimeMs !== info.ctimeMs) {
    throw new Error('tiinex.discovery.source-changed');
  }
  return { packagePath: resolved, filename: path.basename(resolved), mtimeMs: after.mtimeMs, bytes: after.size, sourceSha256: digest, carrierFiles, carrierArtifacts, workspaces };
  }));
}

/** Core's exact package bindings, not the human-facing filename slug, identify a Workspace. */
export async function bindQualifiedCarrierWorkspaces(index: IndexedCarrierPackage, bindings: ReadonlyArray<{ workspaceId?: string; artifactPath?: string; archivePath?: string; qualification?: string; bindingState?: string }>): Promise<IndexedCarrierPackage> {
  if (await sha256File(index.packagePath) !== index.sourceSha256) throw new Error('tiinex.discovery.source-changed');
  const ids = new Set<string>();
  if (bindings.length !== index.workspaces.length) throw new Error('tiinex.discovery.workspace-binding-cardinality');
  const workspaces = index.workspaces.map(workspace => {
    const matches = bindings.filter(binding => binding.artifactPath === workspace.descriptorPath && binding.archivePath === workspace.archivePath && binding.bindingState === 'verified');
    const id = String(matches[0]?.workspaceId || '');
    if (matches.length !== 1 || !id || ids.has(id)) throw new Error('tiinex.discovery.workspace-binding-unresolved');
    ids.add(id);
    return { ...workspace, workspaceId: id, artifacts: workspace.artifacts.map(artifact => ({ ...artifact, id: `${id}::${artifact.path}`, workspaceId: id })) };
  });
  return { ...index, workspaceIdentityQualified: true, workspaces: workspaces.sort((a,b) => a.workspaceId.localeCompare(b.workspaceId, undefined, { sensitivity: 'base' })) };
}

export async function readCarrierWorkspaceFile(packagePath: string, archivePath: string, filePath: string): Promise<Buffer> {
  return withZipSnapshot(path.resolve(packagePath), snapshot => withZipFile(snapshot, outer =>
    withZipEntryFile(outer, normalizePath(archivePath), filename => readExactZipEntryFromFile(filename, normalizePath(filePath)))));
}

export async function indexLocalWorkspace(root: string, workspaceId: string): Promise<IndexedLocalWorkspace> {
  const resolved = path.resolve(root);
  const artifacts: IndexedArtifact[] = [];
  const topicsRoot = path.join(resolved, '.topics');
  try {
    const info = await stat(topicsRoot);
    if (!info.isDirectory()) return { workspaceId, root: resolved, artifacts };
  } catch {
    return { workspaceId, root: resolved, artifacts };
  }
  // The Tiinex tree is not a general Explorer. Restrict local indexing to the
  // canonical artifact namespace so expanding a large repository stays cheap.
  await walkMarkdown(resolved, topicsRoot, async (relative, markdown, mtimeMs) => {
    const artifact = makeIndexedArtifact({ workspaceId, path: relative, carrierPath: relative, markdown, mtimeMs });
    if (artifact) artifacts.push(artifact);
  });
  artifacts.sort((a, b) => a.path.localeCompare(b.path));
  return { workspaceId, root: resolved, artifacts };
}


const DEFAULT_PAYLOAD_EXCLUDED_DIRECTORIES = new Set(['.git', '.tiinex', 'node_modules', '.site-publish']);

export async function indexLocalWorkspaceFiles(root: string): Promise<IndexedWorkspaceFile[]> {
  const resolved = path.resolve(root);
  const files: IndexedWorkspaceFile[] = [];
  await walkWorkspaceFiles(resolved, resolved, files);
  return files.sort((a, b) => a.path.localeCompare(b.path));
}

async function walkWorkspaceFiles(root: string, current: string, out: IndexedWorkspaceFile[]): Promise<void> {
  const entries = await readdir(current, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (entry.isDirectory() && DEFAULT_PAYLOAD_EXCLUDED_DIRECTORIES.has(entry.name)) continue;
    const absolute = path.join(current, entry.name);
    const relative = normalizePath(path.relative(root, absolute));
    if (!relative) continue;
    if (entry.isDirectory()) {
      out.push({ path: relative, bytes: 0, directory: true, mtimeMs: 0 });
      await walkWorkspaceFiles(root, absolute, out);
      continue;
    }
    if (!entry.isFile()) continue;
    const info = await stat(absolute);
    out.push({ path: relative, bytes: info.size, directory: false, mtimeMs: info.mtimeMs });
  }
}

export async function discoveryPackages(folder: string): Promise<Array<{ path: string; filename: string; mtimeMs: number; bytes: number }>> {
  const resolved = path.resolve(folder);
  const entries = await readdir(resolved, { withFileTypes: true });
  const out: Array<{ path: string; filename: string; mtimeMs: number; bytes: number }> = [];
  for (const entry of entries) {
    if (!entry.isFile() || !carrierDownloadName(entry.name)) continue;
    const filePath = path.join(resolved, entry.name);
    try {
      const info = await stat(filePath);
      if (info.isFile()) out.push({ path: filePath, filename: entry.name, mtimeMs: info.mtimeMs, bytes: info.size });
    } catch (error) {
      // A download can be renamed while the directory is being scanned.
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
  return newestCarrierDownloads(out).sort(comparePackageRecency);
}

function workspaceIdFromDescriptorPath(value: string): string {
  const base = path.posix.basename(normalizePath(value)).replace(/\.workspace\.md$/i, '');
  const match = base.match(/^\d+(?:-\d+)*-(.+)$/);
  return String(match?.[1] || base).trim();
}

function workspaceLabel(markdown: string, fallback: string): string {
  const divider = markdown.indexOf('\n---');
  const body = divider >= 0 ? markdown.slice(divider + 4) : markdown;
  return String(body.match(/^#\s+(.+?)\s*$/m)?.[1] || fallback).trim();
}

function field(markdown: string, name: string): string {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = markdown.match(new RegExp(`^\\s*-\\s+${escaped}:\\s*(.+?)\\s*$`, 'mi'));
  return String(match?.[1] || '').trim().replace(/^`|`$/g, '');
}

async function walkMarkdown(root: string, current: string, visit: (relative: string, markdown: string, mtimeMs: number) => Promise<void>): Promise<void> {
  const entries = await readdir(current, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.site-publish' || entry.name === '.tiinex') continue;
    const absolute = path.join(current, entry.name);
    if (entry.isDirectory()) {
      await walkMarkdown(root, absolute, visit);
      continue;
    }
    if (!entry.isFile() || !/\.md$/i.test(entry.name)) continue;
    const relative = normalizePath(path.relative(root, absolute));
    const [markdown, info] = await Promise.all([readFile(absolute, 'utf8'), stat(absolute)]);
    await visit(relative, markdown, info.mtimeMs);
  }
}
