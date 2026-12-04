import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { qualifyVsixReleaseCoreBinding } from '../scripts/vsix-release-policy.mjs';
import { qualifyReleaseComposition, qualifyReleaseContentLock } from '../scripts/vsix-release-content.mjs';
import { qualifyMarketplaceContents } from '../scripts/vsix-marketplace-contents.mjs';
import { qualifyCoreAgentAbi } from '../scripts/vsix-core-abi.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const eligible={bindingMode:'installed-package',version:'0.45.0',lockedVersion:'0.45.0',declaredRange:'0.45.0'};
assert.deepEqual(qualifyVsixReleaseCoreBinding(eligible,{release:true}),{status:'ready',releaseQualified:true,coreVersion:'0.45.0'});
assert.equal(qualifyVsixReleaseCoreBinding({bindingMode:'sibling-source',version:'999.0.0'},{}).status,'development-only');
for (const [binding, reason] of [
 [{...eligible,bindingMode:'sibling-source'},/sibling-core-not-published/],
 [{...eligible,version:'999.0.0',lockedVersion:'999.0.0',declaredRange:'999.0.0'},/placeholder-core-version/],
 [{...eligible,declaredRange:'^0.45.0'},/dependency-tuple-not-exact/],
 [{...eligible,lockedVersion:'0.45.1'},/dependency-tuple-not-exact/],
 [{...eligible,version:'0.45.0-rc.1'},/placeholder-core-version/],
 [{...eligible,version:''},/placeholder-core-version/]
]) assert.throws(()=>qualifyVsixReleaseCoreBinding(binding,{release:true}),reason);
const safe={status:'ready',operation:'inspect-agent-capabilities',operations:['inspect-agent-capabilities','project-agent-role-sync'].map(id=>({id,safety:'read-only',hostExecution:'not-qualified',roleAuthorization:'not-established'}))};
assert.deepEqual(qualifyCoreAgentAbi(safe),{status:'ready',operations:['inspect-agent-capabilities','project-agent-role-sync']});
assert.throws(()=>qualifyCoreAgentAbi({...safe,operations:safe.operations.slice(0,1)}),/operation-missing:project-agent-role-sync/);
assert.throws(()=>qualifyCoreAgentAbi({...safe,operations:[{...safe.operations[0],hostExecution:'qualified'},safe.operations[1]]}),/authority-drift/);
assert.throws(()=>qualifyCoreAgentAbi({...safe,status:'unavailable'}),/discovery-unavailable/);
const packager=await readFile(path.join(root,'scripts/package-vsix.mjs'),'utf8');
assert.ok(packager.includes("qualifyVsixReleaseCoreBinding(binding, { release: process.env.TIINEX_VSIX_RELEASE === '1' })"));
assert.match(packager,/await rm\(OUT, \{ force: true \}\)/);
assert.ok(packager.includes("qualifyCoreAgentAbi(JSON.parse(coreProbe.stdout))"));
const script=await readFile(path.join(root,'scripts/package-vsix-release.mjs'),'utf8');
assert.match(script,/TIINEX_VSIX_RELEASE: '1'/);
const pkg=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
assert.ok(pkg.scripts['vsix:release'].includes('package-vsix-release.mjs'));
assert.doesNotThrow(() => qualifyReleaseComposition(pkg));
const missingTarget = structuredClone(pkg);
delete missingTarget.dependencies['@tiinex/interop-openai'];
assert.throws(() => qualifyReleaseComposition(missingTarget), /required-dependency-missing:@tiinex\/interop-openai/);
console.log('PASS Marketplace VSIX release guard rejects local/placeholder/mismatched Core and preserves development-smoke distinction');

// Regression: official vsce's default ignores package-lock.json. The runtime
// depends on this file; an internal ZIP alone does not catch that failure.
const ignore = await readFile(path.join(root,'.vscodeignore'),'utf8');
assert.ok(ignore.split(/\r?\n/).includes('!package-lock.json'));
const name='@tiinex/native';
const nativeManifest={dependencies:{[name]:'0.1.0'}};
const nativeRecord={version:'0.1.0',resolved:'https://registry.npmjs.org/@tiinex/native/-/native-0.1.0.tgz',integrity:'sha512-'+createHash('sha512').update('test-only registry integrity fixture').digest('base64')};
const nativeLock={packages:{'':{dependencies:{[name]:'0.1.0'}},[`node_modules/${name}`]:nativeRecord}};
assert.equal(qualifyReleaseContentLock(nativeManifest,nativeLock,name),'0.1.0');
for(const bad of [{...nativeRecord,integrity:''},{...nativeRecord,integrity:'sha512-Zml4dHVyZQ=='},{...nativeRecord,link:true},{...nativeRecord,version:'0.1.1'},{...nativeRecord,resolved:'file:../native'}]) {
  assert.throws(()=>qualifyReleaseContentLock(nativeManifest,{packages:{...nativeLock.packages,[`node_modules/${name}`]:bad}},name),/content.lock-mismatch/);
}
assert.throws(()=>qualifyReleaseContentLock({dependencies:{[name]:'^0.1.0'}},nativeLock,name),/exact-version-required/);
const expected=new Map([
  ['extension/package.json',Buffer.from(JSON.stringify(pkg))],
  ['extension/package-lock.json',Buffer.from('fixture lock')],
  ['extension/dist/extension.js',Buffer.from('fixture runtime')],
  ['extension/node_modules/@tiinex/core/tools/tiinex-portable.mjs',Buffer.from('core bytes')],
  ['extension/node_modules/@tiinex/native/.topics/.schemas/example.md',Buffer.from('native bytes')],
  ['extension/node_modules/@tiinex/interop-openai/.topics/.entries/where/chatgpt-web/example.trace.md',Buffer.from('target bytes')],
  ['extension/skills/tiinex-discovery/SKILL.md',Buffer.from('skill bytes')],
  ['extension/media/tiinex-marketplace.png',Buffer.from('media bytes')],
  ['extension/README.md',Buffer.from('source README')],
  ['extension/CHANGELOG.md',Buffer.from('source changelog')],
  ['extension.vsixmanifest',Buffer.from('fixture vsix manifest')],
  ['[Content_Types].xml',Buffer.from('fixture content types')]
]);
const actual=new Map(expected); actual.delete('extension/README.md'); actual.delete('extension/CHANGELOG.md'); actual.set('extension/readme.md',Buffer.from('vsce-rewritten README')); actual.set('extension/changelog.md',Buffer.from('vsce-rewritten changelog'));
assert.equal(qualifyMarketplaceContents(expected,actual).status,'ready');
for(const key of ['extension/package-lock.json','extension/readme.md','extension/node_modules/@tiinex/native/.topics/.schemas/example.md','extension/node_modules/@tiinex/interop-openai/.topics/.entries/where/chatgpt-web/example.trace.md','extension/skills/tiinex-discovery/SKILL.md']) {
  const missing=new Map(actual);missing.delete(key);assert.throws(()=>qualifyMarketplaceContents(expected,missing),/required-file-missing|runtime-file-mismatch/);
}
const changed=new Map(actual);changed.set('extension/dist/extension.js',Buffer.from('other build'));assert.throws(()=>qualifyMarketplaceContents(expected,changed),/runtime-file-mismatch/);
for(const key of ['extension/node_modules/unreviewed/package.json','extension/.topics/private.trace.md','extension/dist/stale.vsix']) {
  const extra=new Map(actual);extra.set(key,Buffer.from('extra'));assert.throws(()=>qualifyMarketplaceContents(expected,extra),/unexpected-runtime-file|development-file/);
}
const drift=new Map(actual);drift.set('extension/package.json',Buffer.from(JSON.stringify({...pkg,version:'0.0.0'})));assert.throws(()=>qualifyMarketplaceContents(expected,drift),/manifest-mismatch:version/);
assert.ok(packager.includes('await verifyVsixFirstUse(bytes)'));
console.log('PASS Marketplace payload regression rejects missing lock/content/skills, wrong runtime, extra files and changed manifest identity; release content lock is exact and registry-bound');


// Regression: Windows Node installations and npm package paths can contain spaces.
const { npmInvocation } = await import('../scripts/npm-invocation.mjs');
const { mkdtemp, writeFile, rm } = await import('node:fs/promises');
const { tmpdir } = await import('node:os');
const { spawnSync } = await import('node:child_process');
const launchScratch = await mkdtemp(path.join(tmpdir(), 'tiinex npm with spaces '));
try {
  const cli = path.join(launchScratch, 'npm-cli.js');
  await writeFile(cli, 'console.log(JSON.stringify(process.argv.slice(2)))');
  const args = ['pack', path.join(launchScratch, 'package folder'), '--silent'];
  const invocation = npmInvocation(args, { npm_execpath: cli });
  assert.equal(invocation.command, process.execPath);
  assert.deepEqual(invocation.args, [cli, ...args]);
  const launched = spawnSync(invocation.command, invocation.args, { shell: false, encoding: 'utf8' });
  assert.equal(launched.status, 0, launched.stderr || String(launched.error || ''));
  assert.deepEqual(JSON.parse(launched.stdout), args);
  const fixture = await readFile(path.join(root, 'scripts/test-installed-core-fixture.mjs'), 'utf8');
  assert.match(fixture, /await run\(process\.execPath,/);
  assert.match(fixture, /spawn\(invocation\.command, invocation\.args, \{ cwd, stdio, shell: false \}\)/);
  assert.match(fixture, /npmInvocation\(\['pack', stage,/);
  assert.doesNotMatch(fixture, /shell: process\.platform/);
  assert.match(packager, /npmInvocation\(\['pack', '--dry-run'/);
  assert.doesNotMatch(packager, /useWindowsShell/);
} finally { await rm(launchScratch, { recursive: true, force: true }); }
console.log('PASS shell-free Node/npm launch preserves arguments containing spaces');

// Regression: Node --import consumes an ESM module specifier, not an OS path.
// A drive letter is a URL scheme; percent/hash/space need encoding too.
const rawWindowsPath = 'C:\\Program Files\\Tiinex\\runtime #100%.mjs';
const invalid = spawnSync(process.execPath, ['--import', rawWindowsPath, '-e', ''], { encoding: 'utf8', shell: false });
assert.notEqual(invalid.status, 0);
assert.match(invalid.stderr, /ERR_UNSUPPORTED_ESM_URL_SCHEME/);
assert.equal(pathToFileURL(rawWindowsPath, { windows: true }).href, 'file:///C:/Program%20Files/Tiinex/runtime%20%23100%25.mjs');
const esmScratch = await mkdtemp(path.join(tmpdir(), 'tiinex esm with spaces '));
try {
  const preload = path.join(esmScratch, 'runtime #100%.mjs');
  await writeFile(preload, 'globalThis.tiinexPreloadProbe = 42; export const marker = 42;');
  const url = pathToFileURL(preload).href;
  const child = spawnSync(process.execPath, ['--import', url, '-e', 'console.log(globalThis.tiinexPreloadProbe)'], { encoding: 'utf8', shell: false });
  assert.equal(child.status, 0, child.stderr);
  assert.equal(child.stdout.trim(), '42');
  assert.equal((await import(url)).marker, 42);
  const fixture = await readFile(path.join(root, 'scripts/test-installed-core-fixture.mjs'), 'utf8');
  const host = await readFile(path.join(root, 'scripts/run-host-boundaries.mjs'), 'utf8');
  const deferred = await readFile(path.join(root, 'test/deferredFormTransaction.integration.cjs'), 'utf8');
  assert.match(fixture, /\['--import', pathToFileURL\(bootstrapPath\)\.href,/);
  assert.match(host, /\['--import', pathToFileURL\(testBootstrap\)\.href,/);
  assert.match(host, /TIINEX_TEST_NATIVE_ROOT: nativeRoot/);
  assert.match(deferred, /import\(pathToFileURL\(path\.resolve\(/);
} finally { await rm(esmScratch, { recursive: true, force: true }); }
console.log('PASS ESM preload and dynamic import use encoded file URLs, including Windows drive paths');

// Release dependency refresh is source-bound and registry-backed. Both pins are
// selected before npm may write a new lock; a stale/latest placeholder is not a
// candidate and a local integrity fixture cannot be substituted in the lock.
const { qualifyReleaseDependencyMetadata, qualifyResolvedReleaseLock } = await import('../scripts/release-dependencies.mjs');
const sourceCommit='a'.repeat(40), recoveryVersion='0.58.0', coreName='@tiinex/core';
const registryCore={name:coreName,version:recoveryVersion,gitHead:sourceCommit,tiinexRelease:{sourceCommit},dist:{integrity:nativeRecord.integrity,tarball:`https://registry.npmjs.org/@tiinex/core/-/core-${recoveryVersion}.tgz`}};
const qualifiedCore=qualifyReleaseDependencyMetadata(coreName,registryCore,sourceCommit);
assert.equal(qualifiedCore.version,recoveryVersion);
for(const bad of [{...registryCore,version:'999.0.0'},{...registryCore,version:'0.58.0-rc.1'},{...registryCore,gitHead:'b'.repeat(40)},{...registryCore,tiinexRelease:{sourceCommit:'b'.repeat(40)}},{...registryCore,dist:{...registryCore.dist,integrity:'sha512-Zml4dHVyZQ=='}},{...registryCore,dist:{...registryCore.dist,tarball:'file:../core'}}])assert.throws(()=>qualifyReleaseDependencyMetadata(coreName,bad,sourceCommit),/tiinex.release.dependencies/);
const coreManifest={dependencies:{[coreName]:recoveryVersion}};
const coreRecord={version:recoveryVersion,resolved:qualifiedCore.tarball,integrity:qualifiedCore.integrity};
const coreLock={packages:{'':{dependencies:{[coreName]:recoveryVersion}},[`node_modules/${coreName}`]:coreRecord}};
assert.doesNotThrow(()=>qualifyResolvedReleaseLock(coreManifest,coreLock,[qualifiedCore]));
assert.throws(()=>qualifyResolvedReleaseLock(coreManifest,{packages:{...coreLock.packages,[`node_modules/${coreName}`]:{...coreRecord,integrity:'sha512-'+Buffer.alloc(64,2).toString('base64')}}},[qualifiedCore]),/resolved-lock-drift/);
const releaseValidation=await readFile(path.join(root,'scripts/release-validation.mjs'),'utf8');
assert.match(releaseValidation,/development-mode-active/);
assert.match(releaseValidation,/npm\(\['ci','--ignore-scripts'/);
assert.match(releaseValidation,/env\.TIINEX_RELEASE_CHECK='1'/);
const fixtureRunner=await readFile(path.join(root,'scripts/test-installed-core-fixture.mjs'),'utf8');
assert.match(fixtureRunner,/if \(process\.env\.TIINEX_RELEASE_CHECK === '1'\)/);
assert.match(pkg.scripts['release:check'],/release-validation\.mjs/);
assert.equal(pkg.scripts['release:dependencies'],'node scripts/release-dependencies.mjs');
console.log('PASS release dependency selection rejects stale or placeholder registry sources and preserves exact resolved integrity');
