'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const {packageDisplayName}=require('../dist/core/carrierFilename');
const {comparePackageRecency}=require('../dist/core/outgoingUx');
const {incomingReviewPresentation}=require('../dist/core/incomingReview');
const ast=ts.createSourceFile('operatorTrees.ts',fs.readFileSync(path.join(__dirname,'../src/operatorTrees.ts'),'utf8'),ts.ScriptTarget.Latest,true);
const methods=[];function visit(n){if(ts.isMethodDeclaration(n)&&['incomingChildren','latestIncomingRootNode'].includes(n.name.getText(ast)))methods.push(n.getText(ast));ts.forEachChild(n,visit);}visit(ast);assert.equal(methods.length,2);
class OperatorNode{constructor(data){this.data=data;this.label=data.label;this.id=data.id;this.tooltip=data.tooltip;}}
const ctx={module:{exports:{}},path,packageDisplayName,comparePackageRecency,incomingReviewPresentation,OperatorNode,timestamp:String,vscode:{TreeItemCollapsibleState:{Expanded:2,Collapsed:1},ThemeIcon:class{constructor(id){this.id=id;}}}};
vm.runInNewContext(ts.transpileModule(`class Harness{${methods.join('\n')}} module.exports=Harness`,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText,ctx);
(async()=>{const h=new ctx.module.exports();h.incoming=[];h.incomingPending=new Map();h.standaloneIncoming=new Map();h.incomingReviewActions=new Set();h.modeLabel=()=> 'Logical · Lineage';
 const filename='tiinex-core-001.handoff-package.zip';
 for(const name of [filename,'tiinex-core-001.handoff-package (1).zip','tiinex-core-001.handoff-package (2).zip']){
  const packagePath=path.resolve('downloads',name),index={packagePath,filename:name,mtimeMs:123,bytes:456};
  for(const phase of ['loading','blocked']){
   h.incoming=[];h.incomingPending=new Map([[packagePath,{...index,phase,blockedSummary:'test failure'}]]);
   const rows=await h.incomingChildren();assert.equal(rows.length,1);const row=rows[0];assert.equal(row.label,filename);assert.equal(row.data.packagePath,packagePath);assert.equal(row.id,`incoming:package:${packagePath}`);assert.ok(row.tooltip.startsWith(packagePath));
  }
  h.incomingPending.clear();h.incoming=[{index,reviewReady:true,reviewDecision:''}];
  for(const row of [...await h.incomingChildren(),h.latestIncomingRootNode()]){assert.equal(row.label,filename);assert.equal(row.data.packagePath,packagePath);assert.equal(row.id,`incoming:package:${packagePath}`);assert.equal(row.tooltip,packagePath);}
  assert.equal(h.incoming[0].index.filename,name);
 }
 console.log('PASS Incoming canonical display for original, (1), (2): loading, blocked, qualified and reveal; physical path, index filename and node identity unchanged');
})().catch(e=>{console.error(e);process.exitCode=1;});
