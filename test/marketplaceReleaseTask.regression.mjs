import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises';
import { execFileSync, spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { once } from 'node:events';
import { prepareMarketplaceRelease, marketplaceChangelogPreparation, nextMarketplaceVersion, acquireMarketplaceLock } from '../scripts/prepare-marketplace-release.mjs';

const version='2.3.4', next='2.3.5';
const metadata=['CHANGELOG.md','package-lock.json','package.json'];
const json=async(file,value)=>writeFile(file,JSON.stringify(value,null,2)+'\n');
async function fixture(t, options={}) {
  const parent=await mkdtemp(path.join(os.tmpdir(),'tiinex marketplace task '));
  t.after(()=>rm(parent,{recursive:true,force:true}));
  const root=path.join(parent,'extension-vscode'), remote=path.join(parent,'origin.git');
  await mkdir(root);
  const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  git('init','--initial-branch=master');git('config','user.name','Fixture');git('config','user.email','fixture@example.invalid');git('config','core.autocrlf','false');git('config','commit.gpgsign','false');git('config','push.gpgsign','false');git('config','core.hooksPath',path.join(root,'.git','hooks'));
  git('init','--bare',remote);git('remote','add','origin',remote);
  const manifest={name:'fixture',version,dependencies:{'@tiinex/core':'1.0.0'}};
  const lock={name:'fixture',version:options.lockVersion||version,packages:{'':{version,dependencies:manifest.dependencies},'node_modules/@tiinex/core':{version:'1.0.0'}}};
  const manifestPath=path.join(root,'package.json'),lockPath=path.join(root,'package-lock.json'),changelogPath=path.join(root,'CHANGELOG.md');
  await json(manifestPath,manifest);await json(lockPath,lock);
  await writeFile(changelogPath,options.changelog??`# Changelog\n\n## Unreleased\n\n- Fix a real issue.\n\n## ${version}\n\n- Prior release.\n`);
  await writeFile(path.join(root,'source.js'),'reviewed source\n');git('add','--all');git('commit','-m','Reviewed source');git('push','origin','master');
  const base=git('rev-parse','HEAD');const remoteHead=()=>git('ls-remote','origin','refs/heads/master').split(/\s/)[0];
  const calls=[];let fail=options.fail;let staged;
  const run=async args=>{
    calls.push(args);
    if(args[1]===fail) throw Error(`injected ${fail}`);
    if(args[1]==='release:dependencies') {
      if(options.changePins){const m=JSON.parse(await readFile(manifestPath,'utf8')), l=JSON.parse(await readFile(lockPath,'utf8'));m.dependencies['@tiinex/core']='1.1.0';l.packages[''].dependencies=m.dependencies;l.packages['node_modules/@tiinex/core'].version='1.1.0';await json(manifestPath,m);await json(lockPath,l);}
      if(options.unrelated)await writeFile(path.join(root,'source.js'),'unexpected edit');
    }
    if(args[0]==='exec') {
      staged=args.at(-1);assert.equal(path.dirname(path.dirname(staged)),parent);
      assert.deepEqual(args.slice(0,-1),['exec','--yes','--package=@vscode/vsce','--','vsce','package','--githubBranch','master','--out']);
      await writeFile(staged,'verified candidate');if(options.failPack)throw Error('injected package failure');
    }
    if(args[1]==='marketplace:verify') {
      assert.equal(args.at(-1),staged);assert.equal(await readFile(staged,'utf8'),'verified candidate');
      assert.equal(remoteHead(),git('rev-parse','HEAD^'),'must not push before verification');
      if(options.drift)await writeFile(path.join(root,'source.js'),'late edit');
      if(options.race)await writeFile(path.join(parent,path.basename(staged)),'concurrent output');
      if(options.remoteDrift){git('update-ref','refs/heads/other',base);git('checkout','other');await writeFile(path.join(root,'source.js'),'remote update');git('commit','-am','Concurrent remote update');git('push','origin','other:master');git('checkout','master');}
    }
  };
  const invoke=()=>prepareMarketplaceRelease({root,run,report:()=>{}});
  const output=path.join(parent,`tiinex-marketplace-${next}.vsix`);
  const assertNoStage=async()=>{assert.equal((await readdir(parent)).filter(n=>n.startsWith('.tiinex-marketplace-stage-')).length,0);assert.ok(!(await readdir(path.join(root,'.git'))).includes('tiinex-marketplace-prepare.lock'));};
  return {root,parent,remote,git,base,remoteHead,calls,invoke,output,manifestPath,lockPath,changelogPath,assertNoStage,clearFailure:()=>{fail=undefined;}};
}
const gates=['release:dependencies','release:check','test:transition-roundtrip','vsce package','marketplace:verify'];
const gateNames=f=>f.calls.map(a=>a[0]==='exec'?'vsce package':a[1]);
const missing=file=>assert.rejects(readFile(file),{code:'ENOENT'});

test('one invocation bumps both manifests, selects pins, promotes notes, commits only metadata, pushes and promotes verified VSIX',async t=>{
  const f=await fixture(t,{changePins:true});const previous=path.join(f.parent,`tiinex-marketplace-${version}.vsix`);await writeFile(previous,'old output');
  const result=await f.invoke();assert.equal(result.status,'ready-for-manual-upload');assert.equal(result.version,next);assert.equal(result.pushed,true);assert.equal(result.resumed,false);assert.equal(result.sourceCommit,f.remoteHead());assert.equal(result.sourceCommit,f.git('rev-parse','HEAD'));assert.equal(f.git('rev-parse','HEAD^'),f.base);assert.equal(f.git('log','-1','--format=%s'),`chore(release): prepare Marketplace v${next}`);assert.deepEqual(f.git('diff','--name-only',f.base,'HEAD').split('\n'),metadata);assert.equal(f.git('status','--porcelain'),'');
  const m=JSON.parse(await readFile(f.manifestPath)),l=JSON.parse(await readFile(f.lockPath));assert.equal(m.version,next);assert.equal(l.version,next);assert.equal(l.packages[''].version,next);assert.equal(m.dependencies['@tiinex/core'],'1.1.0');assert.equal(l.packages[''].dependencies['@tiinex/core'],'1.1.0');
  const notes=await readFile(f.changelogPath,'utf8');assert.match(notes,/## Unreleased\n\n## 2\.3\.5/);assert.match(notes,/Fix a real issue/);assert.match(notes,/Update @tiinex\/core to 1\.1\.0/);assert.ok(notes.endsWith(`## ${version}\n\n- Prior release.\n`));assert.equal(await readFile(previous,'utf8'),'old output');assert.equal(await readFile(f.output,'utf8'),'verified candidate');assert.match(result.sha256,/^[a-f0-9]{64}$/);assert.deepEqual(gateNames(f),gates);await f.assertNoStage();
});
test('empty Unreleased becomes factual dependency or build notes without historical rewrite',async t=>{const f=await fixture(t,{changelog:`# Changelog\n\n## Unreleased\n\n## ${version}\n\n- Prior release.\n`});await f.invoke();assert.match(await readFile(f.changelogPath,'utf8'),/Prepare a new Marketplace build/);});
for(const [label,opts,error,count] of [
 ['version mismatch',{lockVersion:'1.0.0'},/version-mismatch/,0],
 ['dependency failure',{fail:'release:dependencies'},/injected/,1],
 ['unexpected changes during selection',{unrelated:true},/review-required/,1],
 ['release check failure',{fail:'release:check'},/injected/,2],
 ['roundtrip failure',{fail:'test:transition-roundtrip'},/injected/,3],
 ['official packaging failure',{failPack:true},/injected/,4],
 ['official verification failure',{fail:'marketplace:verify'},/injected/,5],
 ['worktree drift after verification',{drift:true},/review-required/,5],
 ['future version already documented',{changelog:`# Changelog\n\n## Unreleased\n\n## ${next}\n\n- Existing.\n`},/version-already-documented/,0]
])test(`fails closed: ${label}`,async t=>{const f=await fixture(t,opts);await assert.rejects(f.invoke(),error);assert.equal(f.calls.length,count);assert.equal(f.remoteHead(),f.base);await missing(f.output);await f.assertNoStage();});
for(const type of ['unstaged','staged','untracked','unpublished commit'])test(`refuses operator ${type} before changing metadata`,async t=>{const f=await fixture(t);const original=await readFile(f.manifestPath);if(type==='untracked')await writeFile(path.join(f.root,'user.txt'),'user');else{await writeFile(path.join(f.root,'source.js'),'user');if(type==='staged'||type==='unpublished commit')f.git('add','source.js');if(type==='unpublished commit')f.git('commit','-m','User work');}await assert.rejects(f.invoke(),/review-required|source-not-pushed/);assert.deepEqual(await readFile(f.manifestPath),original);assert.equal(f.calls.length,0);assert.equal(f.remoteHead(),f.base);});
test('retry after failed checks uses the same local release commit and version',async t=>{const f=await fixture(t,{fail:'release:check',changePins:true});await assert.rejects(f.invoke(),/injected/);const local=f.git('rev-parse','HEAD');assert.notEqual(local,f.base);assert.equal(f.remoteHead(),f.base);f.clearFailure();const result=await f.invoke();assert.equal(result.resumed,true);assert.equal(result.version,next);assert.equal(result.sourceCommit,local);assert.equal(f.remoteHead(),local);assert.equal(f.git('rev-list','--count',`${f.base}..HEAD`),'1');});
test('failed push leaves qualified local commit retryable, but no promoted VSIX',async t=>{const f=await fixture(t);f.git('--git-dir',f.remote,'config','receive.denyCurrentBranch','refuse');const hook=path.join(f.remote,'hooks','pre-receive');await writeFile(hook,'#!/bin/sh\nexit 1\n',{mode:0o755});await assert.rejects(f.invoke(),/git push/);await missing(f.output);assert.equal(f.remoteHead(),f.base);const local=f.git('rev-parse','HEAD');await rm(hook);const r=await f.invoke();assert.equal(r.resumed,true);assert.equal(r.sourceCommit,local);});
test('remote drift never gets overwritten or pushed over',async t=>{const f=await fixture(t,{remoteDrift:true});await assert.rejects(f.invoke(),/remote-drift/);assert.notEqual(f.remoteHead(),f.base);assert.notEqual(f.remoteHead(),f.git('rev-parse','HEAD'));await missing(f.output);});
test('existing next-version output is not overwritten or committed',async t=>{const f=await fixture(t);await writeFile(f.output,'existing');await assert.rejects(f.invoke(),/output-exists/);assert.equal(await readFile(f.output,'utf8'),'existing');assert.equal(f.git('rev-parse','HEAD'),f.base);assert.equal(f.calls.length,0);});
test('concurrent output is preserved at promotion',async t=>{const f=await fixture(t,{race:true});await assert.rejects(f.invoke(),/output-exists/);assert.equal(await readFile(f.output,'utf8'),'concurrent output');assert.equal(f.remoteHead(),f.base);await f.assertNoStage();});
const mutexFor=f=>path.join(f.root,'.git','tiinex-marketplace-prepare.lock');
async function worker(t, code) {
  const child=spawn(process.execPath,['--input-type=module','-e',code],{stdio:['ignore','ignore','inherit','ipc'],windowsHide:true});
  const exit=once(child,'exit');
  t.after(async()=>{if(child.exitCode===null && child.signalCode===null)child.kill('SIGKILL');await exit;});
  await Promise.race([once(child,'message'),exit.then(()=>{throw Error('lock worker exited before ready');})]);
  return {child,exit};
}
test('legacy empty lock is recovered and the ordinary release completes',async t=>{
  const f=await fixture(t);await mkdir(mutexFor(f));const r=await f.invoke();assert.equal(r.status,'ready-for-manual-upload');assert.equal(r.version,next);await f.assertNoStage();
});
test('legacy empty lock is not reclaimed while another release worker is present',{timeout:30000},async t=>{
  const f=await fixture(t);await mkdir(mutexFor(f));
  await worker(t,`process.send('ready');setInterval(()=>{},1000); /* prepare-marketplace-release.mjs */`);
  await assert.rejects(f.invoke(),/already-running/);assert.deepEqual(await readdir(mutexFor(f)),[]);assert.equal(f.calls.length,0);assert.equal(f.remoteHead(),f.base);
});
test('live process owner blocks, killed process owner is automatically reclaimed',{timeout:30000},async t=>{
  const f=await fixture(t);const mutex=mutexFor(f);const url=new URL('../scripts/prepare-marketplace-release.mjs',import.meta.url).href;
  const {child,exit}=await worker(t,`import {acquireMarketplaceLock} from ${JSON.stringify(url)}; await acquireMarketplaceLock(${JSON.stringify(mutex)},()=>{});process.send('ready');setInterval(()=>{},1000);`);
  const prior=await readdir(mutex);assert.equal(prior.length,1);assert.match(prior[0],new RegExp(`^owner-${child.pid}-`));
  await assert.rejects(f.invoke(),/already-running/);assert.deepEqual(await readdir(mutex),prior);assert.equal(f.calls.length,0);
  child.kill('SIGKILL');await exit;
  const r=await f.invoke();assert.equal(r.status,'ready-for-manual-upload');assert.equal(r.version,next);await f.assertNoStage();
});
test('concurrent acquisition publishes exactly one populated owner',async t=>{
  const f=await fixture(t);const mutex=mutexFor(f);
  const attempts=await Promise.allSettled(Array.from({length:5},()=>acquireMarketplaceLock(mutex,()=>{})));
  const winners=attempts.filter(r=>r.status==='fulfilled');assert.equal(winners.length,1);
  for(const r of attempts.filter(r=>r.status==='rejected'))assert.match(r.reason.message,/already-running/);
  assert.equal((await readdir(mutex)).length,1);await winners[0].value();await f.assertNoStage();
});
test('concurrent retries of a stale empty lock cannot both acquire it',async t=>{
  const f=await fixture(t);const mutex=mutexFor(f);await mkdir(mutex);
  const attempts=await Promise.allSettled(Array.from({length:5},()=>acquireMarketplaceLock(mutex,()=>{})));
  const winners=attempts.filter(r=>r.status==='fulfilled');assert.equal(winners.length,1);
  for(const r of attempts.filter(r=>r.status==='rejected'))assert.match(r.reason.message,/already-running/);
  await winners[0].value();await f.assertNoStage();
});
test('unknown lock contents are preserved and do not authorize a release',async t=>{
  const f=await fixture(t);const mutex=mutexFor(f);await mkdir(mutex);const item=path.join(mutex,'unrecognized');await writeFile(item,'preserve me');
  await assert.rejects(f.invoke(),/lock-recovery-unverified/);assert.equal(await readFile(item,'utf8'),'preserve me');assert.equal(f.calls.length,0);assert.equal(f.remoteHead(),f.base);
});
test('a later successful release bumps again without overwriting the first output',async t=>{const f=await fixture(t);const first=await f.invoke();const second=await f.invoke();assert.equal(second.version,'2.3.6');assert.equal(f.git('rev-parse','HEAD^'),first.sourceCommit);assert.equal(f.remoteHead(),second.sourceCommit);assert.equal(await readFile(first.output,'utf8'),'verified candidate');assert.equal(await readFile(second.output,'utf8'),'verified candidate');});
test('non-master branch cannot start a release',async t=>{const f=await fixture(t);f.git('checkout','-b','feature');await assert.rejects(f.invoke(),/branch-required/);assert.equal(f.calls.length,0);assert.equal(f.remoteHead(),f.base);});
test('Git commit hook rejection never pushes or qualifies an output',async t=>{const f=await fixture(t);await writeFile(path.join(f.root,'.git','hooks','pre-commit'),'#!/bin/sh\nexit 1\n',{mode:0o755});await assert.rejects(f.invoke(),/git commit/);assert.equal(f.remoteHead(),f.base);assert.equal(f.git('rev-parse','HEAD'),f.base);assert.equal(f.git('diff','--cached','--name-only'),'','failed partial commit does not leave a staged release');await missing(f.output);await f.assertNoStage();});
test('a similarly named manual commit is not an owned release retry',async t=>{const f=await fixture(t);const m=JSON.parse(await readFile(f.manifestPath)),l=JSON.parse(await readFile(f.lockPath));m.version=next;l.version=next;l.packages[''].version=next;await json(f.manifestPath,m);await json(f.lockPath,l);await writeFile(f.changelogPath,`# Changelog\n\n## Unreleased\n\n## ${next}\n- Manually edited.\n`);f.git('add','--all');f.git('commit','-m',`chore(release): prepare Marketplace v${next}`);await assert.rejects(f.invoke(),/source-not-pushed/);assert.equal(f.remoteHead(),f.base);assert.equal(f.calls.length,0);});
test('multiple configured push destinations block before any mutation',async t=>{const f=await fixture(t);f.git('remote','set-url','--add','--push','origin',f.remote);f.git('remote','set-url','--add','--push','origin',path.join(f.parent,'other.git'));await assert.rejects(f.invoke(),/remote-push-target-ambiguous/);assert.equal(f.calls.length,0);assert.equal(f.git('rev-parse','HEAD'),f.base);});
test('version selection and CRLF note promotion preserve existing historical sections',()=>{assert.equal(nextMarketplaceVersion('0.1.14'),'0.1.15');assert.throws(()=>nextMarketplaceVersion('1.0.0-beta'),/invalid-version/);const original='# Changelog\r\n\r\n## Unreleased\r\n\r\n- Fix.\r\n\r\n## 2.3.4\r\n\r\n- Previous.\r\n';const moved=marketplaceChangelogPreparation(original,next);assert.equal(moved,original.replace('## Unreleased\r\n\r\n',`## Unreleased\r\n\r\n## ${next}\r\n\r\n`));assert.equal(marketplaceChangelogPreparation(moved,next),null);});
test('VS Code task delegates to repository script without hardcoded version or publish',async()=>{const root=new URL('../',import.meta.url);const config=JSON.parse(await readFile(new URL('.vscode/tasks.json',root),'utf8'));const manifest=JSON.parse(await readFile(new URL('package.json',root),'utf8'));const task=config.tasks.find(t=>t.label==='Tiinex: Build Marketplace VSIX (manual upload)');assert.equal(task.type,'npm');assert.equal(task.script,'marketplace:prepare');assert.equal(manifest.scripts[task.script],'node scripts/prepare-marketplace-release.mjs');});
