import { copyWorkspaceIntoNewChild, workspaceImportMaterialIdentity } from './host/workspaceImport';
import { repositoryContainsPath } from './core/repositoryPath';
import os from 'node:os';
import path from 'node:path';
import { access, copyFile, lstat, mkdir, mkdtemp, open, readFile, readdir, readlink, realpath, rm, writeFile } from 'node:fs/promises';
import * as vscode from 'vscode';
import { preferredNodeExecutable } from './host/nodeExecutable';
import { IndexedCarrierPackage, IndexedCarrierWorkspace } from './carrierIndex';
import { incomingSourceStatus, incomingSourceUnavailableMessage, copyQualifiedIncomingSnapshot } from './core/incomingSource';
import { loadIncomingLocalWorkspaceChoices, PackageWorkspaceChoice } from './packageBuilder';
import { compareIncomingWorkspaceToLocal, prepareBundledRuntime, prepareHostCoreRuntime, projectWorkspacePackageSources, SourceFrontierComparisonResult, WorkspacePackageSourcesResult, runTiinexJson } from './tiinex/bootstrap';
import { withZipFile, withZipEntryFile } from './host/zip';
import { safeRelativePath, safeTarget } from './core/paths';
import {
  changedPathsBetween,
  checkIgnoredPaths,
  commitWorkingTreeWithMessage,
  dirtyWorkingTreePaths,
  discardWorkingTree,
  generateTiinexCommitMessage,
  localBranchExists,
  listIgnoredFiles,
  listStagedMutationPaths,
  mergeBase,
  mergeCommitNoCommit,
  materializeUnmergedFileConflicts,
  repositoryFact,
  resolveCommit,
  stageLandingChanges,
  stashWorkingTree,
  switchToExistingLocalBranch,
  unstageLandingPaths
} from './host/git';
import { runChecked, runProcess } from './host/process';
import { classifyIncomingMergeConflict, planIncomingFileUnion, renderIncomingTextConflict, incomingNeedsMergeAnalysis, incomingCanRequestPreserve, incomingPathOverlapIndex } from './core/incomingMerge';
import { orderedBoundedMap } from './core/orderedBoundedMap';
import { pruneEmptyReplaceDirectories } from './core/replaceCleanup';
import { landingStagePolicy, LandingStagePolicy } from './vscode/landingStagePolicy';

export type IncomingApplyStrategy = 'merge' | 'replace';
type DirtyResolution = 'none' | 'preserve' | 'stash' | 'commit' | 'discard';
type MergeMode = 'git-native' | 'file-safe';
type WorkspaceCandidate = WorkspacePackageSourcesResult['candidates'][number];

let incomingApplyRunning = false;

async function withIncomingApplyMutex<T>(work: () => Promise<T>): Promise<T | null> {
  if (incomingApplyRunning) {
    await vscode.window.showWarningMessage('Tiinex Incoming merge/replace is already running. Wait for it to finish before starting another.');
    return null;
  }
  incomingApplyRunning = true;
  try {
    return await work();
  } finally {
    incomingApplyRunning = false;
  }
}

interface SnapshotMaterial {
  workspace: IndexedCarrierWorkspace;
  root: string;
  files: string[];
  candidate: WorkspaceCandidate;
}

interface WorkspaceComparisonSummary {
  state: string;
  added: number;
  modified: number;
  removed: number;
  total: number;
}

interface WorkspaceApplyPlan {
  workspaceId: string;
  label: string;
  local: PackageWorkspaceChoice;
  snapshot: SnapshotMaterial;
  comparison: WorkspaceComparisonSummary;
  strategy: IncomingApplyStrategy;
  hasGit: boolean;
  localBranch: string;
  incomingRef: string;
  switchBranch: boolean;
  dirtyResolution: DirtyResolution;
  commitMessage: string;
  mergeMode: MergeMode;
  incomingCommit: string;
  changedPaths: string[];
  safePreserveMerge: boolean;
  preOperationIgnoredPaths: string[];
  mutationPrecondition: string;
  stagePolicy: LandingStagePolicy;
}

export interface IncomingApplyResult {
  affectedWorkspaceIds: string[];
  conflictWorkspaceIds: string[];
}

interface TreeInventory {
  files: string[];
  directories: string[];
  symlinks: string[];
}

interface FileMergeAnalysis {
  writes: string[];
  conflicts: string[];
  blockedConflicts: string[];
  protectedPaths: string[];
}

interface FileMergeExecution {
  affected: boolean;
  conflicts: boolean;
  textConflictPaths: string[];
  binaryConflictPaths: string[];
}

function nodeExecutable(): string { return preferredNodeExecutable(vscode.workspace.getConfiguration('tiinex').get('nodePath', '').toString().trim()); }
function normalized(value: string): string { return String(value || '').replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+|\/+$/g, ''); }
function overlapAny(left: string[], right: string[]): boolean { const overlaps = incomingPathOverlapIndex(right); return left.some(overlaps); }
function shortError(error: unknown): string { const value = error instanceof Error ? error.message : String(error); return value.split(/\r?\n/)[0] || value; }

function sourceComparisonSummary(result: SourceFrontierComparisonResult, workspaceId: string): WorkspaceComparisonSummary {
  const workspace = (result.workspaces || []).find((item) => item.workspaceId === workspaceId);
  if (!workspace) throw new Error(`tiinex.incoming-apply.compare-workspace-missing:${workspaceId}`);
  const counts = workspace.delta?.counts || {};
  return {
    state: String(workspace.state || ''),
    added: Number(counts.added || 0),
    modified: Number(counts.byteChanged || 0),
    removed: Number(counts.removed || 0),
    total: Number(counts.total || 0)
  };
}

function sourceComparisonLabel(summary: WorkspaceComparisonSummary): string {
  if (summary.state === 'exact') return '✓ exact';
  return `+${summary.added}  ~${summary.modified}  -${summary.removed}`;
}

async function exists(file: string): Promise<boolean> { try { await access(file); return true; } catch { return false; } }

async function mutationPrecondition(root: string): Promise<string> {
  const fact = await repositoryFact(root);
  const head = await resolveCommit(root, 'HEAD');
  const dirty = await dirtyWorkingTreePaths(root);
  const paths: Array<{ path: string; state: string; sha256?: string; target?: string }> = [];
  for (const relative of dirty) {
    const absolute = safeTarget(root, relative);
    try {
      const info = await lstat(absolute);
      if (info.isSymbolicLink()) paths.push({ path: relative, state: 'symlink', target: await readlink(absolute) });
      else if (info.isFile()) paths.push({ path: relative, state: 'file', sha256: await fileSha(absolute) });
      else if (info.isDirectory()) paths.push({ path: relative, state: 'directory' });
      else paths.push({ path: relative, state: 'other' });
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') paths.push({ path: relative, state: 'missing' });
      else throw error;
    }
  }
  return JSON.stringify({
    root: path.resolve(root),
    repository: fact.repository,
    branch: fact.branch,
    head,
    clean: fact.clean,
    paths
  });
}

async function assertMutationPreconditions(plans: WorkspaceApplyPlan[]): Promise<void> {
  for (const plan of plans) {
    if (!plan.hasGit) throw new Error(`tiinex.incoming-apply.git-repository-required:${plan.workspaceId}`);
    const current = await mutationPrecondition(plan.local.root);
    if (current !== plan.mutationPrecondition) {
      throw new Error(`tiinex.incoming-apply.local-state-changed-after-review:${plan.workspaceId}`);
    }
  }
}


async function isGitWorkspace(root: string): Promise<boolean> {
  return exists(path.join(root, '.git'));
}

async function qualifyWorkspaceRoot(runtime: Awaited<ReturnType<typeof prepareBundledRuntime>>, root: string, workspaceId: string): Promise<WorkspaceCandidate> {
  const projected = await projectWorkspacePackageSources(runtime, [root]);
  const matches = (projected.candidates || []).filter((item) => item.workspaceId === workspaceId);
  if (projected.status !== 'ready' || matches.length !== 1) throw new Error(`tiinex.incoming-apply.workspace-unqualified:${workspaceId}`);
  return matches[0];
}

async function materializeSnapshot(runtime: Awaited<ReturnType<typeof prepareBundledRuntime>>, carrierSnapshot: string, workspace: IndexedCarrierWorkspace, scratch: string, ordinal: number): Promise<SnapshotMaterial> {
  if (!workspace.archivePath) throw new Error(`tiinex.incoming-apply.archive-missing:${workspace.workspaceId}`);
  return withZipFile(carrierSnapshot, outer => withZipEntryFile(outer, workspace.archivePath, filename => withZipFile(filename, async archive => {
    const files = archive.entries.filter((entry) => !entry.directory).map((entry) => safeRelativePath(entry.path));
    if (files.some((item) => item === '.git' || item.startsWith('.git/'))) throw new Error(`tiinex.incoming-apply.incoming-git-path:${workspace.workspaceId}`);
    const root = path.join(scratch, `i${ordinal}`);
    await archive.extract(root);
    const candidate = await qualifyWorkspaceRoot(runtime, root, workspace.workspaceId);
    return { workspace, root, files, candidate };
  })));
}

async function walkTree(root: string): Promise<TreeInventory> {
  const inventory: TreeInventory = { files: [], directories: [], symlinks: [] };
  async function visit(current: string, prefix: string): Promise<void> {
    const entries = await readdir(current, { withFileTypes: true });
    const children = await orderedBoundedMap(entries.filter(entry => !(!prefix && entry.name === '.git')), 16, async entry => {
      const absolute = path.join(current, entry.name);
      return {entry, absolute, info: await lstat(absolute)};
    });
    for (const {entry, absolute, info} of children) {
      const relative = normalized(prefix ? `${prefix}/${entry.name}` : entry.name);
      // Do not descend using a directory observation captured before an
      // earlier recursive visit. Refresh its type immediately before descent.
      const currentInfo = info.isDirectory() ? await lstat(absolute) : info;
      if (currentInfo.isSymbolicLink()) { inventory.symlinks.push(relative); continue; }
      if (currentInfo.isDirectory()) {
        inventory.directories.push(relative);
        await visit(absolute, relative);
      } else if (currentInfo.isFile()) inventory.files.push(relative);
    }
  }
  await visit(root, '');
  return { files: inventory.files.sort(), directories: inventory.directories.sort(), symlinks: inventory.symlinks.sort() };
}

async function ignoredPathsWithoutRepository(root: string, candidates: string[], scratch: string): Promise<string[]> {
  if (!candidates.length) return [];
  const gitRoot = path.join(scratch, `ignore-${Math.random().toString(36).slice(2)}`);
  await runChecked('git', ['init', '--quiet', gitRoot]);
  const gitDir = path.join(gitRoot, '.git');
  const result = await runProcess('git', ['--git-dir', gitDir, '--work-tree', root, 'check-ignore', '--no-index', '-z', '--stdin'], { cwd: root, input: `${candidates.join('\0')}\0` });
  if (result.code !== 0 && result.code !== 1) throw new Error(`tiinex.incoming-apply.check-ignore-failed:${result.stderr.trim() || result.stdout.trim() || result.code}`);
  return result.stdout.split('\0').map(normalized).filter(Boolean).sort();
}

async function ignoredPaths(root: string, candidates: string[], hasGit: boolean, scratch: string): Promise<string[]> {
  return hasGit ? checkIgnoredPaths(root, candidates) : ignoredPathsWithoutRepository(root, candidates, scratch);
}

async function fileSha(file: string): Promise<string> {
  const { createHash } = await import('node:crypto');
  const handle = await open(file, 'r');
  try {
    const hash = createHash('sha256');
    const size = (await handle.stat()).size;
    // Bound memory even when several large overlapping files are read.
    if (size <= 1024 * 1024) return hash.update(await handle.readFile()).digest('hex');
    for await (const chunk of handle.createReadStream({autoClose: false})) hash.update(chunk);
    return hash.digest('hex');
  } finally { await handle.close(); }
}

async function analyzeFileMerge(localRoot: string, snapshot: SnapshotMaterial, hasGit: boolean, scratch: string, preOperationIgnoredPaths: string[] = [], localInventory?: TreeInventory): Promise<FileMergeAnalysis> {
  const local = localInventory ?? await walkTree(localRoot);
  const allPaths = [...new Set([...local.files, ...local.directories, ...local.symlinks, ...snapshot.files])];
  const ignored = new Set([...preOperationIgnoredPaths, ...await ignoredPaths(localRoot, allPaths, hasGit, scratch)]);
  const protectedPaths = [...new Set([...local.symlinks, ...allPaths.filter((item) => ignored.has(item))])].sort();
  const localFileSet = new Set(local.files.filter((item) => !ignored.has(item)));
  const overlaps = snapshot.files.filter(relative => !ignored.has(relative) && localFileSet.has(relative));
  const equal = await orderedBoundedMap(overlaps, 4, async relative => {
    const [left, right] = await Promise.all([fileSha(safeTarget(localRoot, relative)), fileSha(safeTarget(snapshot.root, relative))]);
    return left === right;
  });
  const exactOverlapPaths = overlaps.filter((_, index) => equal[index]);
  const union = planIncomingFileUnion({
    localFiles: local.files,
    localDirectories: local.directories,
    localSymlinks: local.symlinks,
    incomingFiles: snapshot.files,
    ignoredPaths: [...ignored],
    exactOverlapPaths
  });
  return { ...union, protectedPaths };
}

async function listGitCommitTree(root: string, commit: string): Promise<Map<string, string> | null> {
  const result = await runProcess('git', ['ls-tree', '-r', '-z', '--full-tree', commit], { cwd: root });
  if (result.code !== 0) return null;
  const out = new Map<string, string>();
  for (const record of result.stdout.split('\0').filter(Boolean)) {
    const match = record.match(/^\d+\s+blob\s+([a-f0-9]+)\t(.+)$/);
    if (!match) return null;
    out.set(normalized(match[2]), match[1].toLowerCase());
  }
  return out;
}

async function hashSnapshotForRepository(repositoryRoot: string, snapshotRoot: string, files: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (let offset = 0; offset < files.length; offset += 64) {
    const chunk = files.slice(offset, offset + 64);
    const args = ['hash-object', '--no-filters', '--', ...chunk.map((item) => safeTarget(snapshotRoot, item))];
    const result = await runChecked('git', args, { cwd: repositoryRoot });
    const hashes = result.stdout.split(/\r?\n/).map((item) => item.trim().toLowerCase()).filter(Boolean);
    if (hashes.length !== chunk.length) throw new Error('tiinex.incoming-apply.snapshot-hash-count-mismatch');
    chunk.forEach((item, index) => out.set(item, hashes[index]));
  }
  return out;
}

async function exactIncomingCommit(root: string, snapshot: SnapshotMaterial, incomingRef: string): Promise<string> {
  if (!incomingRef) return '';
  const refs = [...new Set([incomingRef, `refs/heads/${incomingRef}`, `refs/remotes/origin/${incomingRef}`, `origin/${incomingRef}`])];
  let snapshotHashes: Map<string, string> | undefined;
  const snapshotPaths = new Set(snapshot.files);
  const checkedCommits = new Set<string>();
  for (const ref of refs) {
    const commit = await resolveCommit(root, ref);
    if (!commit || checkedCommits.has(commit)) continue;
    checkedCommits.add(commit);
    const tree = await listGitCommitTree(root, commit);
    if (!tree || tree.size !== snapshotPaths.size || [...snapshotPaths].some(file => !tree.has(file))) continue;
    // Only hash the snapshot if a resolved commit could actually match.
    snapshotHashes ??= await hashSnapshotForRepository(root, snapshot.root, snapshot.files);
    let same = true;
    for (const [file, hash] of snapshotHashes) if (tree.get(file) !== hash) { same = false; break; }
    if (same) return commit;
  }
  return '';
}

async function chooseStrategy(label: string, comparison: WorkspaceComparisonSummary): Promise<IncomingApplyStrategy | 'skip' | null> {
  const selected = await vscode.window.showQuickPick([
    { label: '$(git-merge) Merge', description: 'Preserve both sides when that can be proven safe.', strategy: 'merge' as const },
    { label: '$(replace-all) Replace', description: 'Incoming becomes the non-ignored local working tree.', strategy: 'replace' as const },
    { label: '$(circle-slash) Skip', description: 'Do not change this Workspace.', strategy: 'skip' as const }
  ], { title: `${label} · ${sourceComparisonLabel(comparison)}`, placeHolder: 'Merge / Replace', ignoreFocusOut: true });
  return selected?.strategy ?? null;
}

async function chooseDirtyResolution(plan: WorkspaceApplyPlan, qualifyPreserve: () => Promise<boolean>): Promise<{ resolution: DirtyResolution; switchToMerge: boolean } | null> {
  if (!plan.hasGit) return { resolution: 'none', switchToMerge: false };
  const fact = await repositoryFact(plan.local.root);
  if (fact.clean) return { resolution: 'none', switchToMerge: false };
  const branchDiffers = Boolean(plan.incomingRef && fact.branch !== plan.incomingRef);
  // Stage=yes uses the shared landing `git add -A` seam. Preserving dirty work
  // would make that seam absorb unrelated human changes, so Preserve is only
  // eligible when this Incoming operation is explicitly configured to remain unstaged.
  const canRequest = incomingCanRequestPreserve(plan.stagePolicy, fact.clean, branchDiffers);
  const canPreserve = plan.stagePolicy === 'no' && canRequest && plan.strategy === 'merge' && plan.safePreserveMerge && !overlapAny(await dirtyWorkingTreePaths(plan.local.root), plan.changedPaths);
  const options: Array<vscode.QuickPickItem & { resolution: DirtyResolution; switchToMerge?: boolean }> = [];
  if (canPreserve) options.push({
    label: '$(git-merge) Preserve + Merge', description: 'Dirty paths do not overlap the proven merge path set.', resolution: 'preserve'
  });
  else if (canRequest && plan.strategy === 'replace') options.push({
    label: '$(git-merge) Check Preserve + Merge instead', description: 'Check whether Merge can safely preserve local changes before switching strategy.', resolution: 'preserve', switchToMerge: true
  });
  options.push(
    { label: '$(archive) Stash local changes', description: 'Preserve tracked + untracked work in Git stash before execution.', resolution: 'stash' },
    { label: '$(git-commit) Commit local changes', description: 'Commit first; execution waits for the final confirmation.', resolution: 'commit' },
    { label: '$(discard) Discard local changes', description: 'Reset tracked files to HEAD and remove untracked non-ignored files before execution.', resolution: 'discard' }
  );
  const picker = { title: `${plan.label} · local changes`, placeHolder: 'Choose a safe precondition, or Esc to cancel everything', ignoreFocusOut: true };
  let selected = await vscode.window.showQuickPick(options, picker);
  if (selected?.switchToMerge && !await qualifyPreserve()) {
    // Failure is not permission to fall back to another mutation. Ask again.
    await vscode.window.showWarningMessage(`${plan.label}: Preserve + Merge could not be proven safe for the current local changes. Choose another option or cancel.`);
    selected = await vscode.window.showQuickPick(options.filter(option => option.resolution !== 'preserve'), picker);
  }
  return selected ? { resolution: selected.resolution, switchToMerge: Boolean(selected.switchToMerge) } : null;
}

async function confirmBranchSwitch(plan: WorkspaceApplyPlan): Promise<boolean | null> {
  if (!plan.hasGit || !plan.incomingRef || plan.localBranch === plan.incomingRef) return false;
  if (!await localBranchExists(plan.local.root, plan.incomingRef)) {
    await vscode.window.showWarningMessage(`${plan.label}: Incoming branch ${plan.incomingRef} is not available as a local branch. No changes were made.`, { modal: true }, 'Cancel');
    return null;
  }
  const targetCommit = await resolveCommit(plan.local.root, `refs/heads/${plan.incomingRef}`);
  const targetTree = targetCommit ? await listGitCommitTree(plan.local.root, targetCommit) : null;
  const ignoredLocal = await listIgnoredFiles(plan.local.root);
  const ignoredCollisions = targetTree ? ignoredLocal.filter(incomingPathOverlapIndex([...targetTree.keys()])) : [];
  if (ignoredCollisions.length) {
    await vscode.window.showWarningMessage(
      `${plan.label}: branch switch is blocked because ${ignoredCollisions.length} ignored local path${ignoredCollisions.length === 1 ? '' : 's'} would collide with tracked content on ${plan.incomingRef}. Tiinex will not overwrite ignored material.`,
      { modal: true },
      'Cancel'
    );
    return null;
  }
  const choice = await vscode.window.showWarningMessage(
    `${plan.label}: switch branch ${plan.localBranch || '(detached)'} → ${plan.incomingRef}?\n\nNo mutation occurs until the final Execute step.`,
    { modal: true },
    'Switch Branch',
    'Cancel'
  );
  return choice === 'Switch Branch' ? true : null;
}

async function prepareMergeAnalysis(plan: WorkspaceApplyPlan, scratch: string, inventory?: TreeInventory): Promise<void> {
  const {local, snapshot, incomingRef, hasGit, preOperationIgnoredPaths} = plan;
  plan.incomingCommit = await exactIncomingCommit(local.root, snapshot, incomingRef);
  plan.mergeMode = plan.incomingCommit ? 'git-native' : 'file-safe';
  plan.changedPaths = [];
  if (plan.incomingCommit) {
    const base = await mergeBase(local.root, 'HEAD', plan.incomingCommit);
    if (!base) { plan.incomingCommit = ''; plan.mergeMode = 'file-safe'; }
    else {
      plan.changedPaths = await changedPathsBetween(local.root, base, plan.incomingCommit);
      if (overlapAny(plan.changedPaths, preOperationIgnoredPaths)) { plan.incomingCommit = ''; plan.mergeMode = 'file-safe'; plan.changedPaths = []; }
    }
  }
  plan.safePreserveMerge = plan.mergeMode === 'git-native';
  if (plan.mergeMode === 'file-safe') {
    const analysis = await analyzeFileMerge(local.root, snapshot, hasGit, scratch, preOperationIgnoredPaths, inventory);
    plan.safePreserveMerge = analysis.conflicts.length === 0 && analysis.blockedConflicts.length === 0;
    plan.changedPaths = [...new Set([...analysis.writes, ...analysis.conflicts, ...analysis.blockedConflicts])].sort();
  }
}

async function preparePlan(
  runtime: Awaited<ReturnType<typeof prepareBundledRuntime>>,
  local: PackageWorkspaceChoice,
  snapshot: SnapshotMaterial,
  comparison: WorkspaceComparisonSummary,
  strategy: IncomingApplyStrategy,
  scratch: string,
  stagePolicy: LandingStagePolicy,
  reportPhase: (message: string) => void = () => undefined
): Promise<WorkspaceApplyPlan | null> {
  let phaseStarted = Date.now();
  reportPhase(`Qualifying local ${snapshot.workspace.label || snapshot.workspace.workspaceId}...`);
  const localCandidate = await qualifyWorkspaceRoot(runtime, local.root, snapshot.workspace.workspaceId);
  if (snapshot.candidate.repositoryIdentity && localCandidate.repositoryIdentity && snapshot.candidate.repositoryIdentity !== localCandidate.repositoryIdentity) {
    throw new Error(`tiinex.incoming-apply.repository-identity-mismatch:${snapshot.workspace.workspaceId}`);
  }
  const hasGit = await isGitWorkspace(local.root);
  if (!hasGit) throw new Error(`tiinex.incoming-apply.git-repository-required:${snapshot.workspace.workspaceId}`);
  const fact = await repositoryFact(local.root);
  const incomingRef = String(snapshot.candidate.ref || snapshot.workspace.ref || '').trim();
  const localBranch = String(fact?.branch || '').trim();
  console.info(`Tiinex Incoming ${snapshot.workspace.workspaceId} local qualification and Git state: ${Date.now()-phaseStarted} ms`);
  phaseStarted = Date.now();
  reportPhase(`Checking protected paths in ${snapshot.workspace.label || snapshot.workspace.workspaceId}...`);
  const localInventory = await walkTree(local.root);
  const ignoreCandidates = [...new Set([...localInventory.files, ...localInventory.symlinks, ...snapshot.files])];
  const preOperationIgnoredPaths = await ignoredPaths(local.root, ignoreCandidates, hasGit, scratch);
  console.info(`Tiinex Incoming ${snapshot.workspace.workspaceId} local inventory and ignored-path check: ${Date.now()-phaseStarted} ms`);
  phaseStarted = Date.now();
  const plan: WorkspaceApplyPlan = {
    workspaceId: snapshot.workspace.workspaceId,
    label: snapshot.workspace.label || snapshot.workspace.workspaceId,
    local,
    snapshot,
    comparison,
    strategy,
    hasGit,
    localBranch,
    incomingRef,
    switchBranch: false,
    dirtyResolution: 'none',
    commitMessage: '',
    mergeMode: 'file-safe',
    incomingCommit: '',
    changedPaths: [],
    safePreserveMerge: false,
    preOperationIgnoredPaths,
    mutationPrecondition: '',
    stagePolicy
  };
  // Actual Merge still needs a proof. A Replace does not pay for an
  // alternative before the operator has explicitly selected its check.
  const analyze = async (inventory?: TreeInventory) => {
    const started = Date.now();
    reportPhase(`Analyzing merge eligibility for ${plan.label}...`);
    await prepareMergeAnalysis(plan, scratch, inventory);
    console.info(`Tiinex Incoming ${plan.workspaceId} merge analysis: ${Date.now()-started} ms`);
  };
  if (incomingNeedsMergeAnalysis(strategy)) await analyze(localInventory);
  let preservePrecondition: string | undefined;
  reportPhase(`Checking local changes in ${plan.label}...`);
  const dirty = await chooseDirtyResolution(plan, async () => {
    // Expensive proof only after the alternative has been requested. Use a
    // fresh tree rather than the inventory captured before the picker.
    const before = await mutationPrecondition(plan.local.root);
    const freshInventory = await walkTree(plan.local.root);
    const freshPaths = [...new Set([...freshInventory.files, ...freshInventory.symlinks, ...plan.snapshot.files])];
    plan.preOperationIgnoredPaths = [...new Set([...plan.preOperationIgnoredPaths, ...await ignoredPaths(plan.local.root, freshPaths, plan.hasGit, scratch)])].sort();
    await analyze(freshInventory);
    const current = await repositoryFact(plan.local.root);
    const allowed = incomingCanRequestPreserve(plan.stagePolicy, current.clean, Boolean(plan.incomingRef && current.branch !== plan.incomingRef))
      && plan.safePreserveMerge && !overlapAny(await dirtyWorkingTreePaths(plan.local.root), plan.changedPaths);
    if (before !== await mutationPrecondition(plan.local.root)) throw new Error(`tiinex.incoming-apply.local-state-changed-after-review:${plan.workspaceId}`);
    if (!allowed) return false;
    preservePrecondition = before;
    return true;
  });
  if (!dirty) throw new Error('tiinex.incoming-apply.cancelled');
  plan.dirtyResolution = dirty.resolution;
  if (dirty.switchToMerge) plan.strategy = 'merge';
  else if (plan.strategy === 'replace') {
    // Do not keep a speculative/failed alternative as part of Replace.
    plan.mergeMode = 'file-safe';
    plan.incomingCommit = '';
    plan.changedPaths = [];
    plan.safePreserveMerge = false;
  }
  const switchBranch = await confirmBranchSwitch(plan);
  if (switchBranch === null) throw new Error('tiinex.incoming-apply.cancelled');
  plan.switchBranch = switchBranch;
  phaseStarted = Date.now();
  reportPhase(`Recording mutation preconditions for ${plan.label}...`);
  plan.mutationPrecondition = await mutationPrecondition(plan.local.root);
  if (preservePrecondition && plan.mutationPrecondition !== preservePrecondition) throw new Error(`tiinex.incoming-apply.local-state-changed-after-review:${plan.workspaceId}`);
  console.info(`Tiinex Incoming ${plan.workspaceId} mutation precondition: ${Date.now()-phaseStarted} ms`);
  return plan;
}

async function copyIncomingFiles(snapshot: SnapshotMaterial, localRoot: string, files: string[]): Promise<void> {
  for (const relative of files) {
    const target = safeTarget(localRoot, relative);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(safeTarget(snapshot.root, relative), target);
  }
}

async function gitFileMode(file: string): Promise<'100644' | '100755'> {
  const info = await lstat(file);
  if (!info.isFile()) throw new Error(`tiinex.incoming-apply.conflict-not-regular-file:${file}`);
  return (info.mode & 0o111) !== 0 ? '100755' : '100644';
}

async function applyFileMerge(plan: WorkspaceApplyPlan, scratch: string): Promise<FileMergeExecution> {
  const analysis = await analyzeFileMerge(plan.local.root, plan.snapshot, plan.hasGit, scratch, plan.preOperationIgnoredPaths);
  if (plan.dirtyResolution === 'preserve' && (analysis.conflicts.length || analysis.blockedConflicts.length || overlapAny(await dirtyWorkingTreePaths(plan.local.root), analysis.writes))) {
    throw new Error(`tiinex.incoming-apply.preserve-unqualified:${plan.workspaceId}`);
  }
  if (analysis.blockedConflicts.length) {
    throw new Error(`tiinex.incoming-apply.protected-or-structural-conflict:${plan.workspaceId}:${analysis.blockedConflicts.join(',')}`);
  }
  if (!analysis.writes.length && !analysis.conflicts.length) {
    return { affected: false, conflicts: false, textConflictPaths: [], binaryConflictPaths: [] };
  }

  const textConflictPaths: string[] = [];
  const binaryConflictPaths: string[] = [];
  const markerBytes = new Map<string, Buffer>();
  const originalBytes = new Map<string, Buffer>();
  const unmerged = [];
  for (const relative of analysis.conflicts) {
    const localPath = safeTarget(plan.local.root, relative);
    const incomingPath = safeTarget(plan.snapshot.root, relative);
    const [localBytes, incomingBytes, localMode, incomingMode] = await Promise.all([
      readFile(localPath),
      readFile(incomingPath),
      gitFileMode(localPath),
      gitFileMode(incomingPath)
    ]);
    const classification = classifyIncomingMergeConflict(localBytes, incomingBytes);
    originalBytes.set(relative, localBytes);
    unmerged.push({ path: relative, local: localBytes, incoming: incomingBytes, localMode, incomingMode });
    if (classification.kind === 'text') {
      textConflictPaths.push(relative);
      markerBytes.set(relative, renderIncomingTextConflict(localBytes, incomingBytes));
    } else {
      binaryConflictPaths.push(relative);
    }
  }

  const written: string[] = [];
  const marked: string[] = [];
  let indexAttempted = false;
  try {
    for (const relative of analysis.writes) {
      const target = safeTarget(plan.local.root, relative);
      await mkdir(path.dirname(target), { recursive: true });
      await copyFile(safeTarget(plan.snapshot.root, relative), target);
      written.push(relative);
    }
    for (const relative of textConflictPaths) {
      await writeFile(safeTarget(plan.local.root, relative), markerBytes.get(relative)!);
      marked.push(relative);
    }
    if (unmerged.length) {
      indexAttempted = true;
      await materializeUnmergedFileConflicts(plan.local.root, unmerged);
    }
    return {
      affected: analysis.writes.length > 0 || analysis.conflicts.length > 0,
      conflicts: analysis.conflicts.length > 0,
      textConflictPaths: textConflictPaths.sort(),
      binaryConflictPaths: binaryConflictPaths.sort()
    };
  } catch (error) {
    if (indexAttempted && analysis.conflicts.length) {
      await runProcess('git', ['reset', '--', ...analysis.conflicts], { cwd: plan.local.root }).catch(() => undefined);
    }
    for (const relative of marked.reverse()) {
      const original = originalBytes.get(relative);
      if (original) await writeFile(safeTarget(plan.local.root, relative), original).catch(() => undefined);
    }
    for (const relative of written.reverse()) await rm(safeTarget(plan.local.root, relative), { recursive: true, force: true }).catch(() => undefined);
    throw error;
  }
}

async function applyReplace(plan: WorkspaceApplyPlan, scratch: string, beforeReplace?: () => Promise<void>): Promise<boolean> {
  const local = await walkTree(plan.local.root);
  const all = [...new Set([...local.files, ...local.symlinks, ...plan.snapshot.files])];
  const ignored = new Set([...plan.preOperationIgnoredPaths, ...await ignoredPaths(plan.local.root, all, plan.hasGit, scratch)]);
  const protectedPaths = [...new Set([...local.symlinks, ...all.filter((item) => ignored.has(item))])].sort();
  const incomingFiles = plan.snapshot.files.filter((item) => !ignored.has(item));
  const overlapsProtected = incomingPathOverlapIndex(protectedPaths);
  const collisions = incomingFiles.filter(overlapsProtected);
  if (collisions.length) throw new Error(`tiinex.incoming-apply.ignored-or-symlink-collision:${plan.workspaceId}:${collisions.join(',')}`);
  const replaceable = local.files.filter((item) => !ignored.has(item));
  const backupRoot = await mkdtemp(path.join(scratch, 'b-'));
  for (const relative of replaceable) {
    const target = safeTarget(backupRoot, relative);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(safeTarget(plan.local.root, relative), target);
  }
  let mutated = false;
  await beforeReplace?.();
  try {
    for (const relative of replaceable) { await rm(safeTarget(plan.local.root, relative), { recursive: true, force: true }); mutated = true; }
    for (const relative of incomingFiles) {
      const target = safeTarget(plan.local.root, relative);
      await rm(target, { recursive: true, force: true });
      await mkdir(path.dirname(target), { recursive: true });
      await copyFile(safeTarget(plan.snapshot.root, relative), target);
      mutated = true;
    }
    // Incoming file paths already establish nonempty ancestors (or replaced
    // former directories). Avoid redundant rmdir calls and never attempt to
    // prune a former directory now occupied by an incoming regular file.
    const prunedDirectories = await pruneEmptyReplaceDirectories(plan.local.root, local.directories, [...protectedPaths, ...incomingFiles]);
    if (prunedDirectories.length) mutated = true;
    return mutated;
  } catch (error) {
    for (const relative of incomingFiles) await rm(safeTarget(plan.local.root, relative), { recursive: true, force: true });
    await copyIncomingFiles({ ...plan.snapshot, root: backupRoot }, plan.local.root, replaceable);
    throw error;
  }
}

async function executePlan(plan: WorkspaceApplyPlan, scratch: string, beforeReplace?: () => Promise<void>): Promise<FileMergeExecution & { nativeConflictPaths: string[] }> {
  // Stage=yes uses a package-wide staging closure, so a preserved dirty tree
  // would absorb unrelated human work. Fail before any mutation if a stale or
  // constructed plan bypasses the normal dirty-resolution UX.
  if (plan.dirtyResolution === 'preserve') {
    if (plan.stagePolicy === 'yes') throw new Error(`tiinex.incoming-apply.stage-preserve-unsafe:${plan.workspaceId}`);
    if (plan.strategy !== 'merge' || !plan.safePreserveMerge || overlapAny(await dirtyWorkingTreePaths(plan.local.root), plan.changedPaths)) {
      throw new Error(`tiinex.incoming-apply.preserve-unqualified:${plan.workspaceId}`);
    }
  }
  if (plan.hasGit) {
    if (plan.dirtyResolution === 'stash') await stashWorkingTree(plan.local.root);
    else if (plan.dirtyResolution === 'commit') {
      plan.commitMessage = await generateTiinexCommitMessage(plan.local.root, nodeExecutable());
      await commitWorkingTreeWithMessage(plan.local.root, plan.commitMessage);
    } else if (plan.dirtyResolution === 'discard') await discardWorkingTree(plan.local.root);
    if (plan.switchBranch) await switchToExistingLocalBranch(plan.local.root, plan.incomingRef);
  }
  if (plan.strategy === 'merge' && plan.mergeMode === 'git-native' && plan.incomingCommit) {
    const stagedBefore = plan.stagePolicy === 'no' ? new Set(await listStagedMutationPaths(plan.local.root)) : null;
    const result = await mergeCommitNoCommit(plan.local.root, plan.incomingCommit);
    if (stagedBefore && !result.conflicts.length && !result.alreadyUpToDate) {
      const newlyStaged = (await listStagedMutationPaths(plan.local.root)).filter((item) => !stagedBefore.has(item));
      await unstageLandingPaths(plan.local.root, newlyStaged);
    }
    return {
      affected: !result.alreadyUpToDate || result.conflicts.length > 0,
      conflicts: result.conflicts.length > 0,
      textConflictPaths: [],
      binaryConflictPaths: [],
      nativeConflictPaths: result.conflicts
    };
  }
  if (plan.strategy === 'merge') return { ...await applyFileMerge(plan, scratch), nativeConflictPaths: [] };
  return { affected: await applyReplace(plan, scratch, beforeReplace), conflicts: false, textConflictPaths: [], binaryConflictPaths: [], nativeConflictPaths: [] };
}

async function applyIncomingStagePolicy(plan: WorkspaceApplyPlan, result: FileMergeExecution & { nativeConflictPaths: string[] }): Promise<boolean> {
  if (!result.affected || result.conflicts || plan.stagePolicy === 'no') return false;
  return stageLandingChanges(plan.local.root, plan.preOperationIgnoredPaths);
}

function planSummary(plans: WorkspaceApplyPlan[]): string {
  return plans.map((plan) => {
    const strategy = plan.strategy === 'merge' ? '↔ Merge' : '⇄ Replace';
    const mode = plan.strategy === 'merge' ? (plan.mergeMode === 'git-native' ? 'Git-native' : 'file-safe') : 'snapshot';
    const pre = plan.dirtyResolution === 'none' ? '' : ` · ${plan.dirtyResolution}`;
    const branch = plan.switchBranch ? ` · branch → ${plan.incomingRef}` : '';
    const delta = ` · ${sourceComparisonLabel(plan.comparison)}`;
    return `${strategy}  ${plan.label}  (${mode}${pre}${branch}${delta})`;
  }).join('\n');
}

/** The direct source is a qualified Workspace representation, not a carrier.
 * It must enter the same target matching, plan, Git and mutation boundary. */
export interface DirectIncomingWorkspace { choice: PackageWorkspaceChoice; verifySource?: () => Promise<void> }
export async function applyIncomingWorkspaces(extensionPath: string, index: IndexedCarrierPackage | null, workspaceIds: string[], forcedStrategy?: IncomingApplyStrategy, direct?: DirectIncomingWorkspace): Promise<IncomingApplyResult | null> {
  const requested = [...new Set(workspaceIds.map((item) => String(item || '').trim()).filter(Boolean))];
  if (!requested.length) return { affectedWorkspaceIds: [], conflictWorkspaceIds: [] };
  if ((!index && !direct) || (index && direct) || (direct && (requested.length !== 1 || requested[0] !== direct.choice.workspaceId))) throw new Error('tiinex.incoming-apply.source-selection-invalid');
  return withIncomingApplyMutex(async () => vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: 'Tiinex applying Incoming', cancellable: false },
    async (progress) => {
      progress.report({ message: 'Preparing runtime...' });
      const started = Date.now();
      const scratch = await mkdtemp(path.join(os.tmpdir(), 'ti-'));
      let runtime: Awaited<ReturnType<typeof prepareBundledRuntime>> | undefined;
      try {
        runtime = await prepareHostCoreRuntime(extensionPath, (vscode.workspace.workspaceFolders || []).map((item: vscode.WorkspaceFolder) => item.uri.fsPath), nodeExecutable());
        console.info(`Tiinex Incoming runtime prepared in ${Date.now()-started} ms`);
        progress.report({ message: 'Loading local workspaces...' });
        // Requalify all current open roots independently; reuse the current
        // runtime, not an earlier mapping as mutation authority.
        const locals = await loadIncomingLocalWorkspaceChoices(extensionPath, runtime);
          const localById = new Map(locals.map((item) => [item.workspaceId, item]));
          const plans: WorkspaceApplyPlan[] = [];
          const exactWorkspaceIds: string[] = [];
          const operationStagePolicy = landingStagePolicy();
          let ordinal = 0;
          let carrierSnapshot: string | undefined;
          let directIdentity = '';
          for (const workspaceId of requested) {
            const workspace = index?.workspaces.find((item) => item.workspaceId === workspaceId) || (direct ? {
              workspaceId, label: direct.choice.title || workspaceId, descriptorPath: direct.choice.workspaceTargetPath,
              archivePath: '', repository: direct.choice.repository, ref: direct.choice.ref, descriptorMarkdown: '', artifacts: [], files: []
            } : undefined);
            if (!workspace) throw new Error(`tiinex.incoming-apply.workspace-missing:${workspaceId}`);
            const local = localById.get(workspaceId);
            if (!local) {
              const choice = await vscode.window.showWarningMessage(`${workspace.label || workspaceId}: no qualified local VS Code Workspace with the same identity is open.`, { modal: true }, 'Skip Workspace', 'Cancel');
              if (choice === 'Skip Workspace') continue;
              return null;
            }

            progress.report({ message: `Comparing ${workspace.label || workspaceId}...` });
            const compareStarted = Date.now();
            let comparisonResult: SourceFrontierComparisonResult;
            try {
              if (direct) {
                await direct.verifySource?.();
                const sourceRoot = await realpath(direct.choice.root), targetRoot = await realpath(local.root);
                if (repositoryContainsPath(sourceRoot,targetRoot) || repositoryContainsPath(targetRoot,sourceRoot)) throw new Error('tiinex.incoming-apply.overlapping-source-and-target');
                const sourceCandidate = await qualifyWorkspaceRoot(runtime,sourceRoot,workspaceId);
                if (sourceCandidate.workspaceTargetPath !== direct.choice.workspaceTargetPath) throw new Error('tiinex.incoming-apply.direct-identity-changed');
                // Direct directory payloads have the same ordinary-file boundary
                // as an incoming archive; never copy nested Git or links.
                directIdentity = await workspaceImportMaterialIdentity(sourceRoot);
                comparisonResult = await runTiinexJson<SourceFrontierComparisonResult>(runtime,['compare-source-frontiers','--left-kind','local-workspace','--left',local.root,'--left-id',workspaceId,'--right-kind','local-workspace','--right',sourceRoot,'--right-id',workspaceId]);
                if (comparisonResult.status !== 'ready') throw new Error('tiinex.source-frontier.compare-blocked:direct');
                // The direct snapshot must not include files the shared Core
                // source comparison excluded. A material set with generated or
                // ignored paths is not silently promoted to replacement input.
                const files = (JSON.parse(directIdentity) as Array<{ directory: boolean; bytes?: number }>).filter(item => !item.directory);
                const observed = comparisonResult.inputs?.right?.workspaces?.find(item => item.workspaceId === workspaceId)?.snapshot;
                if (observed?.entryCount !== files.length || observed?.totalBytes !== files.reduce((total,file) => total + (file.bytes || 0),0)) throw new Error('tiinex.incoming-apply.direct-material-not-exact-qualified-payload');
              } else {
                comparisonResult = await compareIncomingWorkspaceToLocal(runtime, index!.packagePath, local.root, workspaceId);
              }
            } catch (error) {
              const detail = shortError(error);
              if (detail.startsWith('tiinex.source-frontier.compare-blocked:')) {
                throw new Error(`tiinex.incoming-apply.shared-compare-blocked:${detail.slice('tiinex.source-frontier.compare-blocked:'.length)}`);
              }
              throw new Error(`tiinex.incoming-apply.shared-compare-unavailable:${detail}`);
            }
            console.info(`Tiinex Incoming ${workspaceId} comparison: ${Date.now()-compareStarted} ms`);
            const comparison = sourceComparisonSummary(comparisonResult, workspaceId);
            if (comparison.state === 'exact') {
              exactWorkspaceIds.push(workspaceId);
              continue;
            }
            if (comparison.state !== 'changed') {
              const choice = await vscode.window.showWarningMessage(
                `${workspace.label || workspaceId}: shared source comparison is ${comparison.state || 'unavailable'}. Tiinex will not choose a merge winner without qualified byte-source evidence.`,
                { modal: true },
                'Skip Workspace',
                'Cancel'
              );
              if (choice === 'Skip Workspace') continue;
              return null;
            }

            const strategy = forcedStrategy || await chooseStrategy(workspace.label || workspaceId, comparison);
            if (!strategy) return null;
            if (strategy === 'skip') continue;
            progress.report({ message: `Preparing ${strategy === 'merge' ? 'merge' : 'replace'} plan for ${workspace.label || workspaceId}...` });
            const snapshotStarted = Date.now();
            // Read exact indexed bytes once for all materialized snapshots in
            // this operation; never use preview cache as mutation authority.
            let snapshot: SnapshotMaterial;
            if (direct) {
              const root = await copyWorkspaceIntoNewChild(direct.choice.root,scratch,`direct-${ordinal++}`);
              if (await workspaceImportMaterialIdentity(root) !== directIdentity) throw new Error('tiinex.incoming-apply.direct-source-changed');
              const candidate = await qualifyWorkspaceRoot(runtime,root,workspaceId);
              snapshot = {workspace,root,files:(await walkTree(root)).files,candidate};
            } else {
              carrierSnapshot ??= await copyQualifiedIncomingSnapshot(index!, path.join(scratch, 'qualified-carrier.zip'));
              snapshot = await materializeSnapshot(runtime, carrierSnapshot, workspace, scratch, ordinal++);
            }
            console.info(`Tiinex Incoming ${workspaceId} snapshot materialization and qualification: ${Date.now()-snapshotStarted} ms`);
            try {
              const planStarted = Date.now();
              const plan = await preparePlan(runtime, local, snapshot, comparison, strategy, scratch, operationStagePolicy, message => progress.report({ message }));
              console.info(`Tiinex Incoming ${workspaceId} plan (including any operator decisions): ${Date.now()-planStarted} ms`);
              if (plan) plans.push(plan);
            } catch (error) {
              if (shortError(error).includes('tiinex.incoming-apply.cancelled')) return null;
              throw error;
            }
          }
          if (carrierSnapshot) await rm(carrierSnapshot, { force: true });
          carrierSnapshot = undefined;
          if (!plans.length) {
            if (exactWorkspaceIds.length) await vscode.window.showInformationMessage(`Tiinex comparison: ${exactWorkspaceIds.join(', ')} already match Incoming exactly.`);
            return { affectedWorkspaceIds: [], conflictWorkspaceIds: [] };
          }
          const mutationScope = plans.map((plan) => `• ${plan.label}: ${plan.local.root}`).join('\n');
          const requiresFinalConfirm = plans.some((plan) => plan.strategy === 'merge') || Boolean(direct);
          if (requiresFinalConfirm) {
            const confirmed = await vscode.window.showWarningMessage(
              `Execute Incoming plan?\n\n${planSummary(plans)}\n\nMutation scope:\n${mutationScope}\n\nSafety: only these Workspace roots can change. .git is never replaced; ignored paths and symlinks are protected. Local Git state is re-checked after confirmation before mutation. Dirty work follows the explicitly selected disposition in this plan. Replace removes non-ignored local-only files. Nothing above has mutated local source.${plans.length > 1 ? '\n\nMulti-repo note: execution is guarded per repository but is not a cross-repository atomic transaction.' : ''}`,
              { modal: true },
              'Execute Plan',
              'Cancel'
            );
            if (confirmed !== 'Execute Plan') return null;
          }
          progress.report({ message: 'Re-checking mutation preconditions...' });
          await assertMutationPreconditions(plans);
          // A Review Plan can remain open while the Discovery file is copied,
          // touched or replaced. Recheck its qualified SHA-256 immediately
          // before any local workspace mutation, independent of mtime alone.
          if (direct) {
            await direct.verifySource?.();
            if (await workspaceImportMaterialIdentity(direct.choice.root) !== directIdentity) throw new Error('tiinex.incoming-apply.direct-source-changed-after-review');
          } else {
            const carrierSource = await incomingSourceStatus(index!, { verifyBytes: true });
            if (carrierSource !== 'current') throw new Error(`tiinex.incoming-apply.source-${carrierSource}:${incomingSourceUnavailableMessage(carrierSource)}`);
          }
          const affectedWorkspaceIds: string[] = [];
          const conflictWorkspaceIds: string[] = [];
          const conflictDetails: string[] = [];
          const operationRoots = [...new Set(plans.map((plan) => plan.local.root))];
          let postStageBatchId: string | undefined;
          const stagedRoots: string[] = [];
          if (operationStagePolicy === 'yes') {
            postStageBatchId = await vscode.commands.executeCommand<string>('tiinex.git.beginPostStageBatch', operationRoots);
          }
          const swapTab = vscode.workspace.getConfiguration('tiinex').get<boolean>('incoming.swapTabDuringReplace', true);
          let swapped = false;
          try {
            for (const plan of plans) {
              progress.report({ message: `${plan.strategy === 'merge' ? 'Merging' : 'Replacing'} ${plan.label}...` });
              const executeStarted = Date.now();
              const result = await executePlan(plan, scratch, async () => {
                if (!swapTab || swapped) return;
                try {
                  await vscode.commands.executeCommand('workbench.view.explorer');
                  swapped = true;
                  await vscode.commands.executeCommand('revealInExplorer', vscode.Uri.file(plan.local.root));
                } catch { /* View navigation must not block a qualified Replace. */ }
              });
              console.info(`Tiinex Incoming ${plan.workspaceId} apply: ${Date.now()-executeStarted} ms`);
              const stageStarted = Date.now();
              if (await applyIncomingStagePolicy(plan, result)) stagedRoots.push(plan.local.root);
              console.info(`Tiinex Incoming ${plan.workspaceId} stage: ${Date.now()-stageStarted} ms`);
              // An unresolved Workspace must remain actionable in Incoming rather than
              // being marked as session-applied merely because some safe union bytes landed.
              if (result.affected && !result.conflicts) affectedWorkspaceIds.push(plan.workspaceId);
              if (result.conflicts) {
                conflictWorkspaceIds.push(plan.workspaceId);
                if (result.nativeConflictPaths.length) conflictDetails.push(`${plan.label}: native Git conflict · ${result.nativeConflictPaths.join(', ')}`);
                if (result.textConflictPaths.length) conflictDetails.push(`${plan.label}: text conflict markers + Git unmerged stages · ${result.textConflictPaths.join(', ')}`);
                if (result.binaryConflictPaths.length) conflictDetails.push(`${plan.label}: binary/non-text conflict; local working bytes retained, Incoming side retained as Git stage 3 and in ${path.basename(index?.packagePath || direct!.choice.root)} · ${result.binaryConflictPaths.join(', ')}`);
                await vscode.commands.executeCommand('workbench.view.scm');
              }
            }
            if (postStageBatchId) {
              await vscode.commands.executeCommand('tiinex.git.completePostStageBatch', postStageBatchId, [...new Set(stagedRoots)]);
              postStageBatchId = undefined;
            }
          } finally {
            try {
              if (postStageBatchId) await vscode.commands.executeCommand('tiinex.git.cancelPostStageBatch', postStageBatchId);
            } finally {
              if (swapped && !conflictWorkspaceIds.length) {
                // Let the workbench catch up before restoring the Tiinex view.
                await new Promise<void>(resolve => setTimeout(resolve, 2000));
                try { await vscode.commands.executeCommand('workbench.view.extension.tiinex'); }
                catch { /* View navigation is best effort. */ }
              }
            }
          }
          if (conflictWorkspaceIds.length) {
            await vscode.window.showWarningMessage(
              `Tiinex left unresolved Merge conflicts in ${conflictWorkspaceIds.join(', ')}. No conflict Workspace was marked applied and automatic Git commit remains blocked while the unmerged index exists. Resolve with VS Code Source Control / Merge Editor, then commit when ready.${conflictDetails.length ? `\n\n${conflictDetails.join('\n')}` : ''}`
            );
          }
          return { affectedWorkspaceIds, conflictWorkspaceIds };
      } finally {
        await runtime?.dispose();
        await rm(scratch, { recursive: true, force: true });
      }
    }
  ));
}
