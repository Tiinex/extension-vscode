'use strict';
const assert = require('node:assert/strict');
const Module = require('node:module');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const ts = require('typescript');
const vm = require('node:vm');
const state = {None:0, Collapsed:1, Expanded:2};
class TreeItem { constructor(label,collapsibleState=0){this.label=label;this.collapsibleState=collapsibleState;} }
const vscode={TreeItem,TreeItemCollapsibleState:state,ThemeIcon:class{constructor(id){this.id=id;}},EventEmitter:class{fire(){} dispose(){}}};
const load=Module._load;Module._load=function(id,...args){return id==='vscode'?vscode:load.call(this,id,...args);};
const {WorkspaceDiscoveryTree,WorkspaceDiscoveryMessage}=require('../dist/vscode/workspaceDiscoveryTree');
const {indexLocalWorkspace,indexLocalWorkspaceFiles}=require('../dist/carrierIndex');
const {withStandaloneWorkspaceRoots}=require('../dist/host/workspaceDiscovery');
const artifactHelpers=require('../dist/core/artifactTree');
const {sha256File}=require('../dist/host/zip');
(async()=>{
 const {createDeterministicStoredZip}=await import('../node_modules/@tiinex/core/src/tooling/portable/output/deterministic.zip.js');
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'tiinex-expand-workspace-'));
 try {
  const directory=path.join(temp,'tiinex-test-001'), archive=path.join(temp,'tiinex-test-002.workspace.zip');
  const markdown='# Continuity Context\n\n- Current\n  - Current Schema: tiinex.workspace.v1\n\n---\n\n# Workspace\n';
  const entries=[{name:'.topics/.workspaces/111.workspace.md',data:markdown},{name:'docs/readme.md',data:'# hello'},{name:'docs/raw.bin',data:Buffer.from([0,255,1])}];
  for(const item of entries){const file=path.join(directory,item.name);await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,item.data);}
  await fs.writeFile(archive,createDeterministicStoredZip(entries.map(e=>({...e,name:'111/'+e.name}))));
  const before=await sha256File(archive), candidates=[{source:directory,name:'tiinex-test-001',kind:'directory'},{source:archive,name:'tiinex-test-002.workspace.zip',kind:'archive'}];
  const controller=await fs.readFile(path.join(__dirname,'../src/operatorTrees.ts'),'utf8');
  const ast=ts.createSourceFile('operatorTrees.ts',controller,ts.ScriptTarget.Latest,true);let method;
  const names=new Set(['logicalWorkspaceGroupNode','parseLogicalWorkspaceGroup','workspaceFileTreeChildren','logicalLineageChildren','feedArtifactNode','fileArtifactNode','formatArtifactFeedTime','artifactIcon','treeFolderIcon','formatBytes','timestamp']);
  const helpers=[];
  function visit(n){if(ts.isMethodDeclaration(n)&&n.name.getText(ast)==='projectDiscoveredWorkspace')method=n.getText(ast);if(ts.isFunctionDeclaration(n)&&n.name&&names.has(n.name.getText(ast)))helpers.push(n.getText(ast));ts.forEachChild(n,visit);}visit(ast);assert.ok(method);assert.equal(helpers.length,names.size);
  class OperatorNode extends TreeItem{constructor(data){super(data.label,data.collapsible??0);this.data=data;this.id=data.id;this.command={command:'old-carrier-command'};}}
  const ctx={module:{exports:{}},vscode,OperatorNode,path,...artifactHelpers};
  const compiled=ts.transpileModule(`${helpers.join('\n')}\nclass Harness{${method}} module.exports=Harness`,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;vm.runInNewContext(compiled,ctx);
  const harness=new ctx.module.exports();let loads=0;
  let options={latestOnly:false,hideSuffix:false};
  const tree=new WorkspaceDiscoveryTree(()=>temp,async()=>candidates,()=>options,candidate=>withStandaloneWorkspaceRoots([candidate],async([source])=>{loads++;return {workspaceId:'111',artifacts:(await indexLocalWorkspace(source.root,'111')).artifacts,files:await indexLocalWorkspaceFiles(source.root)};}),(c,i,p)=>harness.projectDiscoveredWorkspace(c,i,p));
  const roots=await tree.getChildren();assert.equal(loads,0);assert.equal(roots.length,2);
  for(const root of roots){
   assert.equal(root.collapsibleState,state.Collapsed);assert.equal(root.contextValue,'tiinex.discoveryWorkspace');
   const groups=await tree.getChildren(root);assert.deepEqual(Array.from(groups,r=>r.label),['Feed','Files','Lineage']);assert.ok(groups.every(r=>r.contextValue==='tiinex.discoveryWorkspaceContent'));
   const files=await tree.getChildren(groups[1]);const docs=await tree.getChildren(files.find(r=>r.label==='docs'));const readme=docs.find(r=>r.label==='readme.md');assert.ok(docs.some(r=>r.label==='raw.bin'));assert.equal(readme.command.command,'tiinex.discoveryWorkspaces.preview');assert.equal(readme.command.arguments[0].source,root.candidate.source);assert.deepEqual(await tree.getChildren(readme),[]);
   const feed=await tree.getChildren(groups[0]);assert.equal(feed[0].command.command,'tiinex.discoveryWorkspaces.preview');assert.equal(feed[0].collapsibleState,0);
   const lineage=await tree.getChildren(groups[2]);const topics=await tree.getChildren(lineage.find(r=>r.label==='.topics'));const descriptors=await tree.getChildren(topics.find(r=>r.label==='.workspaces'));assert.equal(descriptors[0].label,'111.workspace.md');assert.equal(descriptors[0].collapsibleState,0);
  }
  assert.equal(loads,2);tree.refresh();await tree.getChildren(roots[0]);assert.equal(loads,3);
  options={latestOnly:true,hideSuffix:true};tree.refresh();const latest=await tree.getChildren();assert.deepEqual(latest.map(x=>x.label),['tiinex-test-002']);
  await tree.close((await tree.getChildren(latest[0]))[0]);assert.equal((await tree.getChildren()).length,1); // child close cannot dismiss the root
  await tree.clear();const empty=await tree.getChildren();assert.equal(empty.length,1);assert.ok(empty[0] instanceof WorkspaceDiscoveryMessage);assert.equal(empty[0].label,'No Workspaces found');assert.equal(empty[0].iconPath.id,'info');assert.equal(empty[0].contextValue,undefined);assert.deepEqual(await tree.getChildren(empty[0]),[]);assert.deepEqual(await tree.visibleRoots(),[]);
  options={latestOnly:false,hideSuffix:false};tree.refresh();assert.deepEqual(await tree.visibleRoots(),[]);assert.equal((await tree.getChildren())[0].label,"No Workspaces found"); // hidden older source cleared too
  const file=path.join(directory,'docs/raw.bin');await fs.writeFile(file,Buffer.from([1,2,3,4]));tree.refresh();assert.deepEqual((await tree.getChildren()).map(x=>x.label),['tiinex-test-001']);
  await fs.writeFile(file,entries.find(x=>x.name==='docs/raw.bin').data);tree.dispose();
  const noFolder=new WorkspaceDiscoveryTree(()=>"",async()=>{throw Error("should not qualify")});assert.equal((await noFolder.getChildren())[0].label,"You need to select a discovery folder");assert.deepEqual(await noFolder.visibleRoots(),[]);noFolder.dispose();
  assert.equal(await sha256File(archive),before);for(const item of entries)assert.deepEqual(await fs.readFile(path.join(directory,item.name)),Buffer.from(item.data));
  console.log('PASS Workspace Discovery expansion: directory + ZIP, shared Feed/Files/Lineage, nested preview routing, cached until refresh, root-only actions, latest/hide options, clear includes filtered rows, sources unchanged');
 }finally{await fs.rm(temp,{recursive:true,force:true});}
})().catch(error=>{console.error(error);process.exitCode=1;});
