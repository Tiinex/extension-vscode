import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile, rm, realpath } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { npmInvocation } from './npm-invocation.mjs';
import { qualifyReleaseContentLock } from './vsix-release-content.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REGISTRY = 'https://registry.npmjs.org/';
const EXACT_STABLE = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;
const SOURCE_SHA = /^[a-f0-9]{40}$/;
const json = async file => JSON.parse(await readFile(file, 'utf8'));

// Select a real registry publication of the exact reviewed source revision.
// A moving latest tag is a discovery input, never a lockfile version or proof.
export function qualifyReleaseDependencyMetadata(name, record, sourceCommit) {
  const version = String(record?.version || '');
  if (record?.name !== name || !EXACT_STABLE.test(version) || /^999\./.test(version))
    throw Error(`tiinex.release.dependencies.invalid-published-version:${name}:${version || 'missing'}`);
  const publishedCommit = record.tiinexRelease?.sourceCommit || record.gitHead || '';
  if (!SOURCE_SHA.test(sourceCommit || '') || publishedCommit !== sourceCommit || (record.gitHead && record.gitHead !== sourceCommit))
    throw Error(`tiinex.release.dependencies.source-not-published:${name}: expected ${sourceCommit}; registry ${publishedCommit || 'unknown'} (${version}). Publish the reviewed source through its own npm workflow first.`);
  const integrity = record.dist?.integrity || '';
  const tarball = record.dist?.tarball || '';
  const unscoped = name.split('/').at(-1);
  if (!/^sha512-[A-Za-z0-9+/=]+$/.test(integrity) || Buffer.from(integrity.slice(7), 'base64').length !== 64 || tarball !== `${REGISTRY}${name}/-/${unscoped}-${version}.tgz`)
    throw Error(`tiinex.release.dependencies.registry-identity-unqualified:${name}:${version}`);
  return Object.freeze({ name, version, integrity, tarball, sourceCommit });
}

export function qualifyResolvedReleaseLock(manifest, lock, expected) {
  for (const item of expected) {
    qualifyReleaseContentLock(manifest, lock, item.name);
    const entry = lock.packages[`node_modules/${item.name}`];
    if (entry.version !== item.version || entry.integrity !== item.integrity || entry.resolved !== item.tarball)
      throw Error(`tiinex.release.dependencies.resolved-lock-drift:${item.name}`);
  }
}

function npm(args, cwd, capture = false) {
  const invocation = npmInvocation([...args, '--registry', REGISTRY]);
  return execFileSync(invocation.command, invocation.args, { cwd, encoding: 'utf8', windowsHide: true, shell: false, maxBuffer: 16*1024*1024, stdio: capture ? ['ignore','pipe','pipe'] : 'inherit' });
}
async function qualifySource(name, sourceRoot) {
  const manifest = await json(path.join(sourceRoot, 'package.json'));
  if (manifest.name !== name) throw Error(`tiinex.release.dependencies.source-name-mismatch:${name}`);
  const git = (...args) => execFileSync('git', args, { cwd: sourceRoot, encoding: 'utf8', windowsHide: true, shell: false }).trim();
  const physical = await realpath(sourceRoot);
  const gitRoot = await realpath(git('rev-parse','--show-toplevel'));
  if (path.relative(physical, gitRoot) || git('status','--porcelain','--untracked-files=no'))
    throw Error(`tiinex.release.dependencies.reviewed-source-required:${name}: commit the reviewed source in its own repository first.`);
  return git('rev-parse','HEAD');
}

async function main() {
  const manifestPath = path.join(ROOT,'package.json'), lockPath = path.join(ROOT,'package-lock.json');
  const manifest = await json(manifestPath);
  const expected = [];
  // The actual production composition is declared by the extension. Never scan
  // other sibling content packages into the public release by accident.
  for (const name of Object.keys(manifest.dependencies || {}).sort()) {
    if (!/^@tiinex\/[a-z0-9-]+$/.test(name)) throw Error(`tiinex.release.dependencies.unreviewed-production-dependency:${name}`);
    const sourceCommit = await qualifySource(name, path.join(ROOT,'..',name.split('/')[1]));
    const record = JSON.parse(npm(['view',`${name}@latest`,'--json','--prefer-online'], ROOT, true));
    expected.push(qualifyReleaseDependencyMetadata(name, record, sourceCommit));
  }
  if (!expected.some(item=>item.name==='@tiinex/core') || !expected.some(item=>item.name==='@tiinex/native')) throw Error('tiinex.release.dependencies.required-composition-missing');
  // Resolve both exact versions in an isolated copy before modifying either
  // durable package file. npm, not the assistant, supplies registry integrity.
  const stage = await mkdtemp(path.join(os.tmpdir(),'tiinex-release-lock-'));
  try {
    await writeFile(path.join(stage,'package.json'), await readFile(manifestPath));
    await writeFile(path.join(stage,'package-lock.json'), await readFile(lockPath));
    npm(['install','--package-lock-only','--save-exact','--ignore-scripts','--no-audit','--no-fund',...expected.map(item=>`${item.name}@${item.version}`)], stage);
    const nextManifest = await json(path.join(stage,'package.json')), nextLock = await json(path.join(stage,'package-lock.json'));
    qualifyResolvedReleaseLock(nextManifest, nextLock, expected);
    await writeFile(manifestPath, await readFile(path.join(stage,'package.json')));
    await writeFile(lockPath, await readFile(path.join(stage,'package-lock.json')));
    // Clean install the exact registry-backed lock; no no-save or sibling package
    // substitutions survive this command.
    npm(['ci','--ignore-scripts','--no-audit','--no-fund'], ROOT);
    const modeDir = path.join(ROOT,'.vscode','link');
    await mkdir(modeDir,{recursive:true});
    await writeFile(path.join(modeDir,'dependency-mode.json'),JSON.stringify({schema:'tiinex.vscode.dependency-mode.v2',mode:'published',coreRoot:'../core',packages:[],contentPackages:[]},null,2)+'\n');
    console.log(JSON.stringify({status:'ready',composition:expected,mode:'published',boundary:'Registry-backed exact install; compatibility and Marketplace qualification remain separate.'},null,2));
  } finally { await rm(stage,{recursive:true,force:true}); }
}
if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) await main();
