import path from 'node:path';
import { stat, readdir } from 'node:fs/promises';
import { sha256File } from '../host/zip';
import * as vscode from 'vscode';
import { StandaloneWorkspaceCandidate, PreparedStandaloneWorkspace, discoverStandaloneWorkspaces, withStandaloneWorkspaceRoots, verifyStandaloneArchiveCarrier } from '../host/workspaceDiscovery';
import { buildHandoffPackageFromForm, PackageBuildResult, PackageWorkspaceChoice } from '../packageBuilder';
import { prepareHostCoreRuntime, projectWorkspacePackageSources, PackageRuntime } from '../tiinex/bootstrap';

export async function qualifyStandaloneRoot(runtime: PackageRuntime, root: string): Promise<PackageWorkspaceChoice> {
  const projected = await projectWorkspacePackageSources(runtime, [root]);
  const direct = (projected.candidates || []).filter(item => item.qualification === 'qualified-exact' && /^\.topics\/\.workspaces\/[^/]+\.workspace\.md$/i.test(item.workspaceTargetPath));
  if (projected.status !== 'ready' || (projected.findings || []).some(f => f.severity === 'error') || direct.length !== 1) throw new Error('tiinex.workspace-discovery.workspace-unqualified-or-ambiguous');
  const item = direct[0];
  return { workspaceId: item.workspaceId, root, title: item.title, repository: item.repository, ref: item.ref, workspaceTargetPath: item.workspaceTargetPath, sourceKind: item.sourceKind };
}

/** Presentation cache only; actions independently qualify actual bytes. */
async function discoveryFingerprint(candidate: StandaloneWorkspaceCandidate): Promise<string> {
  if (candidate.kind === 'archive') {
    const info = await stat(candidate.source);
    return `archive:${info.size}:${info.mtimeMs}:${info.ctimeMs}`;
  }
  const folder = path.join(candidate.source,'.topics','.workspaces');
  const records = (await readdir(folder,{withFileTypes:true})).filter(item => item.isFile() && /\.workspace\.md$/i.test(item.name)).map(item => item.name).sort();
  return JSON.stringify(await Promise.all(records.map(async name => [name,await sha256File(path.join(folder,name))])));
}
export async function qualifiedStandaloneWorkspaces(extensionPath: string, folder: string, cache?: Map<string,string>): Promise<StandaloneWorkspaceCandidate[]> {
  const candidates = await discoverStandaloneWorkspaces(folder);
  const sources = new Set(candidates.map(candidate => candidate.source));
  for (const key of cache?.keys() || []) if (!sources.has(key)) cache?.delete(key);
  let runtime: PackageRuntime | undefined;
  try {
    const qualified: StandaloneWorkspaceCandidate[] = [];
    for (const candidate of candidates) {
      try {
        const signature = await discoveryFingerprint(candidate);
        if (cache?.get(candidate.source) === signature) { qualified.push(candidate); continue; }
        cache?.delete(candidate.source);
        runtime ??= await prepareHostCoreRuntime(extensionPath,(vscode.workspace.workspaceFolders || []).map(folder => folder.uri.fsPath));
        await withStandaloneWorkspaceRoots([candidate], async ([source]) => { await qualifyStandaloneRoot(runtime!,source.root); });
        if (signature !== await discoveryFingerprint(candidate)) continue;
        cache?.set(candidate.source,signature);
        qualified.push(candidate);
      } catch (error) { console.info(`Tiinex Workspace Discovery skipped ${candidate.name}: ${String(error)}`); }
    }
    return qualified;
  } finally { await runtime?.dispose(); }
}

/** Explicit Pack only; direct Incoming does not manufacture a carrier. */
export async function packStandaloneWorkspaces(extensionPath: string, candidates: readonly StandaloneWorkspaceCandidate[], outputDirectory: string, reportProgress?: (message: string) => void): Promise<PackageBuildResult> {
  return withStandaloneWorkspaceRoots(candidates, async sources => {
    const openRoots = (vscode.workspace.workspaceFolders || []).map(folder => folder.uri.fsPath);
    const runtime = await prepareHostCoreRuntime(extensionPath, openRoots);
    const byId = new Map<string, PreparedStandaloneWorkspace>();
    try {
      for (const source of sources) {
        reportProgress?.(`Qualifying ${source.candidate.name}…`);
        const id = (await qualifyStandaloneRoot(runtime, source.root)).workspaceId;
        if (byId.has(id)) throw new Error(`tiinex.workspace-discovery.workspace-id-ambiguous:${id}`);
        byId.set(id, source);
      }
    } finally { await runtime.dispose(); }
    return buildHandoffPackageFromForm(extensionPath, {
      routeId: 'workspace-carrier:none', workspaceIds: [...byId.keys()],
      workspaceSourceOverrides: [...byId].map(([workspaceId, source]) => ({ workspaceId, root: source.root })),
      // Do not execute code from a selected archive (including a Core archive).
      hostRuntimeOnly: true, outputDirectory, reportProgress,
      reviewWorkspaceCarrier: (filename, workspaces) => verifyStandaloneArchiveCarrier(filename, workspaces, byId)
    });
  });
}
