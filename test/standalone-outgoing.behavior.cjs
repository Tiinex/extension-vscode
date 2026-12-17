'use strict';
// Exercise actual controller methods with an isolated UI substitute. Core
// qualification and filesystem fidelity are independently covered by fixtures.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const {resolveExclusiveWorkspaceSourceSelection}=require('../dist/core/sourceSelection.js');
const {conversationLeaves}=require('../dist/core/conversationContinuation.js');
const {createHash}=require('node:crypto');
const exactHandoffSha256=s=>createHash('sha256').update(s).digest('hex');
const {leafArtifactPathSet}=require('../dist/core/artifactTree.js');
const {sameRepositoryRoot}=require('../dist/core/repositoryPath.js');
const text=fs.readFileSync(path.join(__dirname,'../src/operatorTrees.ts'),'utf8');
const source=ts.createSourceFile('operatorTrees.ts',text,ts.ScriptTarget.Latest,true);
const names=['selectOutgoingWorkspaces','requalifyOutgoingWorkspaceSources','qualifiedOutgoingWorkspaceSources','effectiveOutgoingWorkspaceRoot','workspaceFromLocalChoice','localOutgoingWorkspaceForChoice','newOutgoingHandoffFromArtifact','newHandoffFromWorkspaceLeaf','newOutgoingHandoff'];
const methods=new Map();function visit(node){if(ts.isMethodDeclaration(node)&&names.includes(node.name.getText(source)))methods.set(node.name.getText(source),node.getText(source));ts.forEachChild(node,visit);}visit(source);assert.equal(methods.size,names.length);
const compiled=ts.transpileModule(`class Harness { ${[...methods.values()].join('\n')} } module.exports=Harness;`,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
const normalizePath=s=>String(s||'').replace(/\\/g,'/');const key=(id,root,target)=>`local:${id}:${path.resolve(root)}:${normalizePath(target)}`;
const choice=(workspaceId,root)=>({workspaceId,root:path.resolve(root),title:workspaceId,workspaceTargetPath:`.topics/.workspaces/${workspaceId}.workspace.md`});
const core=choice('core','/test/core'),direct=choice('111','/test/111'),zip=choice('111','/test/snapshot');
const choices=[direct,zip];const leaf={workspaceId:'111',path:'.topics/conversations/001-chat/001-1-1-output.trace.md',markdown:'# Exact output',schemaId:'tiinex.preservation.v1'};
const unrelated={workspaceId:'111',path:'.topics/work/capture/002-observation.trace.md',markdown:'# Collection observation',schemaId:'tiinex.evidence.v1'};
let raw=[leaf,unrelated], unqualified=new Set();
const calls=[],warnings=[];let picked=direct;let seen=[];let disposed=0;
const ctx={module:{exports:{}},exports:{},path,normalizePath,localOutgoingSourceKey:key,resolveExclusiveWorkspaceSourceSelection,sameRepositoryRoot,leafArtifactPathSet,conversationLeaves,exactHandoffSha256,
 loadQualifiedLocalWorkspaceChoices:async()=>[core],shortMessage:String,recordExtensionHostAcceptanceEvent(){},
 extensionHostAcceptanceOutgoingSourceKeys:rows=>{seen=rows;return [key(core.workspaceId,core.root,core.workspaceTargetPath),key(picked.workspaceId,picked.root,picked.workspaceTargetPath)];},
 prepareHostCoreRuntime:async(_ext,roots)=>{assert.deepEqual([...roots],[]);return {dispose:async()=>{disposed++}}},qualifyStandaloneRoot:async(_r,root)=>choices.find(c=>c.root===root),
 invalidateArtifactAuthoringCatalog(){},loadArtifactAuthoringCatalog:async()=>({parents:raw.filter(a=>!unqualified.has(a.path)).map(a=>({...a,role:'loaded-leaf-candidate'}))}),indexLocalWorkspace:async()=>({artifacts:raw}),
 vscode:{workspace:{workspaceFolders:[]},ProgressLocation:{Notification:1},QuickPickItemKind:{Separator:-1},window:{withProgress:async(_o,fn)=>fn(),showInformationMessage:async msg=>warnings.push(msg),showErrorMessage:async msg=>{throw Error(msg)},showWarningMessage:async msg=>warnings.push(msg),showQuickPick:async()=>{throw Error('unexpected Parent picker')}}}};
vm.runInNewContext(compiled,ctx);
(async()=>{const h=new ctx.module.exports();h.extensionPath='/test/extension';h.outgoing={workspaces:[],drafts:[]};h.incoming=[];h.outgoingRetainedCarriers=new Map();h.standaloneIncoming=new Map([['/input/111',{candidate:{kind:'directory'},choice:direct}],['/input/111.zip',{candidate:{kind:'archive'},choice:zip}]]);h.setOutgoingLoading=()=>{};h.invalidateOutgoingDerivedState=()=>{};h.outgoingProvider={refresh(){}};h.updateUiContexts=async()=>{};h.localWorkspaceChoices=async()=>[core];h.showArtifactAuthoring=async(...args)=>calls.push(args);
assert.equal(await h.selectOutgoingWorkspaces(),true);assert.equal(seen.filter(x=>x.workspaceId==='111').length,2);assert.equal(h.outgoing.workspaces.filter(x=>x.workspaceId==='111').length,1);assert.equal(h.outgoing.workspaces.find(x=>x.workspaceId==='111').standaloneSource,'/input/111');
let sources=await h.qualifiedOutgoingWorkspaceSources();assert.equal(sources.workspaceSourceOverrides.find(x=>x.workspaceId==='111').materialOnly,true);
await h.newOutgoingHandoffFromArtifact({data:{section:'incoming',packagePath:'/input/111',workspaceId:'111',artifact:leaf}});assert.equal(calls.length,1);assert.equal(calls[0][2].path,leaf.path);assert.equal(calls[0][2].markdown,leaf.markdown);assert.equal(calls[0][3].targetDirectory,path.posix.dirname(leaf.path));assert.equal(calls[0][3].attachDefault,true);
await h.newOutgoingHandoffFromArtifact({data:{section:'incoming',packagePath:'/input/111.zip',workspaceId:'111',artifact:leaf}});assert.equal(calls.length,1);assert.match(warnings.at(-1),/Import the ZIP/);
await h.newOutgoingHandoff('111');assert.equal(calls.length,2);assert.equal(calls.at(-1)[2].path,leaf.path);
unqualified.add(leaf.path);await h.newOutgoingHandoff('111');assert.equal(calls.length,2);assert.match(warnings.at(-1),/No Core-qualified current Conversation leaf/);unqualified.clear();
h.outgoing.conversationParent={workspaceId:'111',sourceKey:'old-source-key',path:leaf.path,digest:exactHandoffSha256(leaf.markdown)};
const mounted=h.outgoing.workspaces.find(x=>x.workspaceId==='111');delete mounted.standaloneSource;
await h.newOutgoingHandoff('111');assert.equal(calls.length,3);assert.equal(calls.at(-1)[2].path,leaf.path);
raw=[{...leaf,markdown:'changed'},unrelated];await h.newOutgoingHandoff('111');assert.equal(calls.length,3);assert.match(warnings.at(-1),/selected Conversation Parent/);
raw=[unrelated];await h.newOutgoingHandoff('111');assert.equal(calls.length,3);assert.match(warnings.at(-1),/selected Conversation Parent/);
raw=[leaf,unrelated];picked=zip;assert.equal(await h.selectOutgoingWorkspaces(),true);assert.equal(h.outgoing.workspaces.find(x=>x.workspaceId==='111').standaloneKind,'archive');assert.equal(h.outgoing.workspaces.filter(x=>x.workspaceId==='111').length,1);h.standaloneIncoming.delete('/input/111.zip');assert.equal((await h.requalifyOutgoingWorkspaceSources()).ready,false);assert.ok(disposed>=2);
console.log('PASS standalone Outgoing selection and explicit leaf authoring: exact source, exclusive alternatives, read-only ZIP, closed snapshot blocked, selected Parent retained across representation changes, changed/missing/unqualified Parent never replaced');})().catch(error=>{console.error(error);process.exitCode=1;});
