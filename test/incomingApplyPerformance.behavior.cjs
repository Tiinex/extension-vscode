'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { createRequire } = require('node:module');
const { execFileSync } = require('node:child_process');

// Exercise the actual compiled host planner and filesystem operations with
// real Git repositories. Only the VS Code UI and already-qualified Core
// candidate receipt are stubbed. No remote or real operator tree is touched.
async function loadPlanner(extensionRoot, select, warnings = []) {
  const filename = path.join(extensionRoot, 'dist/incomingApply.js');
  const requireFrom = createRequire(filename);
  const code = await fs.readFile(filename, 'utf8');
  const module = {exports:{}};
  const vscode = {window:{showQuickPick: async (options) => select(options), showWarningMessage: async (message) => { warnings.push(message); }}};
  const qualified = {workspaceId:'fixture',repositoryIdentity:'',ref:'main'};
  new Function('require','module','exports',code+'\nObject.assign(module.exports,{preparePlan,executePlan,walkTree,analyzeFileMerge,assertMutationPreconditions});')((id) => {
    if (id === 'vscode') return vscode;
    if (id === './packageBuilder' || id === './vscode/landingStagePolicy') return {};
    if (id === './tiinex/bootstrap') return { projectWorkspacePackageSources:async () => ({status:'ready',candidates:[qualified]}) };
    return requireFrom(id);
  },module,module.exports);
  return { ...module.exports, qualified };
}
function git(root,...args) {return execFileSync('git',args,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']});}
async function run(){
  const root = await fs.mkdtemp(path.join(os.tmpdir(),'tiinex-lazy-merge-'));
  const extensionRoot=path.resolve(__dirname,'..');
  try {
    const local=path.join(root,'local'), incoming=path.join(root,'incoming');
    await fs.mkdir(local); await fs.mkdir(incoming);
    git(local,'init','--initial-branch=main');git(local,'config','user.name','Fixture');git(local,'config','user.email','fixture@example.invalid');
    for (const dir of [local,incoming]) {
      await fs.writeFile(path.join(dir,'.gitignore'),'ignored/\n');
      await fs.writeFile(path.join(dir,'same.md'),'same\n');
      await fs.writeFile(path.join(dir,'large.bin'),Buffer.alloc(2*1024*1024,73));
    }
    await fs.mkdir(path.join(local,'ignored')); await fs.writeFile(path.join(local,'ignored','keep.txt'),'keep');
    git(local,'add','-A');git(local,'commit','-m','Initial');
    await fs.writeFile(path.join(local,'local-notes.md'),'dirty but unrelated');
    await fs.writeFile(path.join(incoming,'new.md'),'new');
    const phases=[], warnings=[], choices=[];
    let action='stash';
    const planner=await loadPlanner(extensionRoot, options => {
      choices.push(options.map(x=>x.label));
      return options.find(x=>x.resolution===action);
    },warnings);
    const snapshot={workspace:{workspaceId:'fixture',label:'Fixture'},root:incoming,files:['.gitignore','same.md','large.bin','new.md'],candidate:planner.qualified};
    const prepare=(strategy='replace',stage='no')=>planner.preparePlan({}, {workspaceId:'fixture',root:local}, snapshot,{state:'changed',added:1,modified:0,removed:1,total:2},strategy,root,stage, message=>phases.push(message));
    const before=git(local,'status','--porcelain');
    const plan=await prepare();
    assert.equal(plan.strategy,'replace');assert.equal(plan.dirtyResolution,'stash');assert.equal(plan.safePreserveMerge,false);
    assert.ok(choices.at(-1).some(x=>x.includes('Check Preserve + Merge')));
    assert.ok(!phases.some(x=>x.includes('Analyzing merge eligibility')));
    assert.equal(git(local,'status','--porcelain'),before);
    action='discard'; phases.length=0;
    const staged=await prepare('replace','yes');assert.equal(staged.strategy,'replace');assert.ok(!choices.at(-1).some(x=>x.includes('Preserve + Merge')));assert.ok(!phases.some(x=>x.includes('Analyzing merge eligibility')));
    action='preserve'; phases.length=0;
    const preserve=await prepare();assert.equal(preserve.strategy,'merge');assert.equal(preserve.dirtyResolution,'preserve');assert.ok(preserve.safePreserveMerge);assert.ok(phases.some(x=>x.includes('Analyzing merge eligibility')));
    assert.equal(git(local,'status','--porcelain'),before);
    await planner.assertMutationPreconditions([preserve]);
    const applied=await planner.executePlan(preserve,root);assert.equal(applied.conflicts,false);assert.equal(await fs.readFile(path.join(local,'local-notes.md'),'utf8'),'dirty but unrelated');assert.equal(await fs.readFile(path.join(local,'new.md'),'utf8'),'new');assert.equal(await fs.readFile(path.join(local,'ignored','keep.txt'),'utf8'),'keep');
    await fs.writeFile(path.join(incoming,'same.md'),'divergent');phases.length=0;
    // Unsafe option is never permission to merge; the second picker does not
    // contain preserve and returning undefined cancels the entire operation.
    await assert.rejects(prepare(),/cancelled/);assert.ok(warnings.at(-1).includes('could not be proven safe'));assert.ok(!choices.at(-1).some(x=>x.includes('Preserve + Merge')));assert.equal(await fs.readFile(path.join(local,'same.md'),'utf8'),'same\n');
    action='stash'; phases.length=0;
    const merge=await prepare('merge');assert.equal(merge.strategy,'merge');assert.ok(phases.some(x=>x.includes('Analyzing merge eligibility')));
    await fs.writeFile(path.join(local,'local-notes.md'),'changed after review');
    await assert.rejects(planner.assertMutationPreconditions([merge]),/local-state-changed-after-review/);
    // A real Replace still performs its own fresh inventory and protection.
    // Use a directory junction on Windows to avoid requiring symlink privilege.
    const outside=path.join(root,'outside');await fs.mkdir(outside);await fs.writeFile(path.join(outside,'untouched.txt'),'outside');
    await fs.symlink(outside,path.join(local,'ignored','link'),process.platform==='win32'?'junction':'dir');
    const inventory=await planner.walkTree(local);
    assert.ok(inventory.symlinks.includes('ignored/link'));
    assert.ok(!inventory.files.includes('ignored/link/untouched.txt'));
    assert.ok(!inventory.files.some(x=>x.startsWith('.git/')));
    action='stash';phases.length=0;
    const replace=await prepare();
    await planner.assertMutationPreconditions([replace]);
    const replaced=await planner.executePlan(replace,root);
    assert.equal(replaced.affected,true);assert.equal(replaced.conflicts,false);
    assert.ok(!phases.some(x=>x.includes('Analyzing merge eligibility')));
    assert.equal(await fs.readFile(path.join(local,'same.md'),'utf8'),'divergent');
    assert.equal(await fs.readFile(path.join(local,'ignored','keep.txt'),'utf8'),'keep');
    assert.equal(await fs.readFile(path.join(outside,'untouched.txt'),'utf8'),'outside');
    assert.ok((await fs.lstat(path.join(local,'ignored','link'))).isSymbolicLink());
    await assert.rejects(fs.access(path.join(local,'local-notes.md')));
    assert.match(git(local,'stash','list'),/stash@\{0\}/);
    assert.equal(git(local,'rev-parse','--is-inside-work-tree').trim(),'true');
    const local2=path.join(root,'local2'),incoming2=path.join(root,'incoming2');
    await fs.mkdir(local2);await fs.mkdir(incoming2);
    git(local2,'init','--initial-branch=main');git(local2,'config','user.name','Fixture');git(local2,'config','user.email','fixture@example.invalid');
    // Use the same incoming file count as the first Replace but a different
    // backup shape. The first backup has same.md as a regular file.
    await fs.mkdir(path.join(local2,'same.md'));await fs.writeFile(path.join(local2,'same.md','nested.txt'),'second local');
    git(local2,'add','-A');git(local2,'commit','-m','Initial second');
    for (const file of snapshot.files) await fs.writeFile(path.join(incoming2,file),'second incoming '+file);
    const snapshot2={...snapshot,root:incoming2};
    const plan2=await planner.preparePlan({}, {workspaceId:'fixture',root:local2}, snapshot2,{state:'changed',added:4,modified:0,removed:1,total:5},'replace',root,'no');
    await planner.assertMutationPreconditions([plan2]);
    const replaced2=await planner.executePlan(plan2,root);assert.equal(replaced2.affected,true);
    assert.equal(await fs.readFile(path.join(local2,'same.md'),'utf8'),'second incoming same.md');
    assert.equal(await fs.readFile(path.join(local,'same.md'),'utf8'),'divergent');
    const backupDirs=(await fs.readdir(root)).filter(name=>name.startsWith('b-'));
    assert.equal(backupDirs.length,2,'each Replace requires an independent rollback root');

  } finally {await fs.rm(root,{recursive:true,force:true});}
}
module.exports={loadPlanner,run};
if(require.main===module)run().then(()=>console.log('Incoming lazy Merge and mutation protection regression passed')).catch(error=>{console.error(error);process.exitCode=1;});
