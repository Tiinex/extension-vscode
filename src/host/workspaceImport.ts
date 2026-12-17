import path from 'node:path';
import { constants } from 'node:fs';
import { copyFile, lstat, mkdir, readdir, realpath } from 'node:fs/promises';
import { sha256File } from './zip';

/** A new Workspace has a new directory. Neither a matching name nor a selected
 * parent is authority to overwrite anything. Failed copies are left visible;
 * no recursive cleanup of an operator-owned destination is attempted. */
export function workspaceImportChildName(id: string): string {
  if (!id || id === '.' || id === '..' || /[<>:"/\\|?*\x00-\x1f]/.test(id) || /[. ]$/.test(id) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(id)) throw new Error('tiinex.workspace-import.identity-not-directory-name');
  return id;
}

type Entry = { relative: string; directory: boolean; bytes?: number; sha256?: string };
async function inventory(root: string, prefix = ''): Promise<Entry[]> {
  const entries: Entry[] = [];
  for (const item of (await readdir(path.join(root,prefix), {withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))) {
    const relative = path.join(prefix,item.name);
    const file = path.join(root,relative);
    const info = await lstat(file);
    if (item.name.toLowerCase() === '.git' || info.isSymbolicLink() || (!info.isFile() && !info.isDirectory())) throw new Error(`tiinex.workspace-import.unsupported-local-material:${relative}`);
    if (info.isDirectory()) { entries.push({relative,directory:true}); entries.push(...await inventory(root,relative)); }
    else entries.push({relative,directory:false,bytes:info.size,sha256:await sha256File(file)});
  }
  return entries;
}

export async function workspaceImportMaterialIdentity(root: string): Promise<string> {
  return JSON.stringify(await inventory(await realpath(root)));
}

export async function copyWorkspaceIntoNewChild(source: string, parent: string, id: string): Promise<string> {
  const name = workspaceImportChildName(id);
  const src = await realpath(source), destParent = await realpath(parent);
  const target = path.join(destParent,name);
  const relative = path.relative(src,target);
  if (!relative || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith(`..${path.sep}`))) throw new Error('tiinex.workspace-import.destination-inside-source');
  const expected = await inventory(src);
  // Atomic reservation: EEXIST is a conflict, including an empty directory.
  await mkdir(target);
  try {
    for (const item of expected) {
      const output = path.join(target,item.relative);
      if (item.directory) await mkdir(output);
      else {
        const input = path.join(src,item.relative);
        if (!(await lstat(input)).isFile()) throw new Error(`source changed: ${item.relative}`);
        await copyFile(input,output,constants.COPYFILE_EXCL);
      }
    }
    if (JSON.stringify(await inventory(target)) !== JSON.stringify(expected) || JSON.stringify(await inventory(src)) !== JSON.stringify(expected)) throw new Error('tiinex.workspace-import.material-changed');
    return target;
  } catch (error) { throw new Error(`Workspace import incomplete at ${target}; no existing destination was replaced. Inspect the new directory. ${String(error)}`); }
}

/** An import into an existing, separately qualified matching Workspace is an
 * additive merge only. A different byte or file kind is a conflict, not a
 * decision to replace it. Unrelated destination material is never enumerated
 * or removed. The host must qualify the two Workspace identities first. */
export interface WorkspaceImportMergePlan {
  source: string;
  target: string;
  entries: Entry[];
  existing: string[];
  additions: string[];
  conflicts: string[];
}

async function existingEntry(file: string) {
  try { return await lstat(file); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null; throw error; }
}

function sameOrDescendant(root: string, child: string): boolean {
  const relative = path.relative(root,child);
  return !relative || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith(`..${path.sep}`));
}

export async function planWorkspaceImportMerge(source: string, target: string): Promise<WorkspaceImportMergePlan> {
  const src = await realpath(source), dest = await realpath(target);
  const destInfo = await lstat(target);
  if (!destInfo.isDirectory() || destInfo.isSymbolicLink() || sameOrDescendant(src,dest) || sameOrDescendant(dest,src)) throw new Error('tiinex.workspace-import.overlapping-or-aliased-destination');
  const entries = await inventory(src);
  const existing: string[] = [], additions: string[] = [], conflicts: string[] = [];
  const blocked = new Set<string>();
  for (const entry of entries) {
    const relative = entry.relative;
    if ([...blocked].some(parent => sameOrDescendant(parent,relative))) { conflicts.push(relative); continue; }
    const file = path.join(dest,relative);
    const info = await existingEntry(file);
    if (!info) { additions.push(relative); continue; }
    const equal = !info.isSymbolicLink() && (entry.directory ? info.isDirectory() : info.isFile() && info.size === entry.bytes && await sha256File(file) === entry.sha256);
    if (!equal) { conflicts.push(relative); if (entry.directory) blocked.add(relative); }
    else existing.push(relative);
  }
  return {source:src,target:dest,entries,existing,additions,conflicts};
}

export async function applyWorkspaceImportMerge(plan: WorkspaceImportMergePlan): Promise<string> {
  if (plan.conflicts.length) throw new Error(`tiinex.workspace-import.merge-conflict:${plan.conflicts.join(', ')}`);
  const fresh = await planWorkspaceImportMerge(plan.source,plan.target);
  if (JSON.stringify(fresh) !== JSON.stringify(plan)) throw new Error('tiinex.workspace-import.merge-plan-changed');
  const newPaths = new Set(plan.additions);
  try {
    for (const entry of plan.entries) {
      if (!newPaths.has(entry.relative)) continue;
      const output = path.join(plan.target,entry.relative);
      // Do not traverse a changed/symlinked ancestor. COPYFILE_EXCL and mkdir
      // reserve only new names; a concurrent occupied name is never replaced.
      const parent = path.dirname(output);
      if (await realpath(parent) !== parent || await realpath(plan.target) !== plan.target) throw new Error('tiinex.workspace-import.merge-destination-changed');
      if (entry.directory) await mkdir(output);
      else {
        const input = path.join(plan.source,entry.relative);
        if (!(await lstat(input)).isFile() || await realpath(input) !== input || await sha256File(input) !== entry.sha256) throw new Error('tiinex.workspace-import.merge-source-changed');
        await copyFile(input,output,constants.COPYFILE_EXCL);
      }
    }
    const completed = await planWorkspaceImportMerge(plan.source,plan.target);
    if (completed.additions.length || completed.conflicts.length || JSON.stringify(completed.entries) !== JSON.stringify(plan.entries)) throw new Error('tiinex.workspace-import.merge-material-changed');
    return plan.target;
  } catch (error) {
    throw new Error(`Workspace import incomplete at ${plan.target}; only new paths were attempted. Inspect the additions before retrying. ${String(error)}`);
  }
}
