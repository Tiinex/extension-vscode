import { execFileSync } from 'node:child_process';
import { readFile, writeFile, lstat, mkdir, mkdtemp, link, rm, rmdir, realpath, readdir, rename, unlink } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { npmInvocation } from './npm-invocation.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cleanEnv = () => Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^TIINEX_/i.test(key) && !/^(NODE_PATH|NODE_OPTIONS|GIT_DIR|GIT_WORK_TREE|GIT_INDEX_FILE|GIT_COMMON_DIR|GIT_OBJECT_DIRECTORY|GIT_ALTERNATE_OBJECT_DIRECTORIES)$/i.test(key)));
const stableVersion = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;
const metadata = ['CHANGELOG.md', 'package-lock.json', 'package.json'];
const branch = 'master';
const remote = 'origin';
const ref = `refs/heads/${branch}`;
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const releaseSubject = version => `chore(release): prepare Marketplace v${version}`;
const releaseMarker = (parent,version,blobs) => `Tiinex-Marketplace-Release: ${createHash('sha256').update(JSON.stringify([parent,version,[...blobs]])).digest('hex')}`;
const blocked = (reason, detail = '') => Error(`tiinex.marketplace.prepare.${reason}${detail ? ': ' + detail : ''}`);
const splitPaths = value => value.split('\0').filter(Boolean);
const samePaths = (a,b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

// Old versions left an empty directory on abrupt termination. Before
// recovering an ownerless or dead-owner lock, look for a surviving release
// process (including recognizable npm children). No age-based lock stealing.
function assertNoReleaseWorker(mutex) {
  let rows;
  try {
    if (process.platform === 'win32') {
      const output = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
        '$ErrorActionPreference="Stop"; Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,Name,CommandLine | ConvertTo-Json -Compress'],
        { encoding: 'utf8', windowsHide: true, timeout: 15000, maxBuffer: 8*1024*1024 });
      rows = [JSON.parse(output)].flat().map(r => ({pid:r.ProcessId, ppid:r.ParentProcessId, name:r.Name, args:r.CommandLine}));
    } else {
      rows = execFileSync('ps',['-eo','pid=,ppid=,comm=,args='],{encoding:'utf8',timeout:15000,maxBuffer:8*1024*1024}).trim().split(/\r?\n/).map(line => {
        const m = /^\s*(\d+)\s+(\d+)\s+(\S+)\s*(.*)$/.exec(line);
        if (!m) throw Error('unreadable process list');
        return {pid:Number(m[1]),ppid:Number(m[2]),name:m[3],args:m[4]};
      });
    }
    if (!rows.some(r => r.pid === process.pid)) throw Error('current process missing');
  } catch {
    throw blocked('lock-recovery-unverified', `${mutex}; process inspection unavailable. Check that release tasks have stopped before removing the lock.`);
  }
  const own = new Set([process.pid]);
  for (let pid=process.pid;;) {
    const parent=rows.find(r=>r.pid===pid)?.ppid;
    if (!parent || own.has(parent)) break;
    own.add(parent); pid=parent;
  }
  const worker = rows.find(r => !own.has(r.pid) &&
    /^(?:node|nodejs|npm|npx)(?:\.exe)?$/i.test(path.basename(r.name || '')) &&
    (!r.args || /(?:prepare-marketplace-release|release-dependencies|release-validation|release-check|package-vsix(?:-release)?|verify-marketplace-vsix)\.mjs|(?:npm(?:-cli\.js)?|npx)\s+(?:run\s+(?:marketplace:prepare|release:(?:dependencies|check|audit)|vsix:release|test:transition-roundtrip|marketplace:verify)|ci\b|exec\b.*\bvsce\b)|(?:^|[\\/])vsce(?:\.js)?(?:\s|$)/i.test(r.args)));
  if (worker) throw blocked('already-running', `${mutex}; possible release worker PID ${worker.pid}.`);
}
function ownerAlive(pid) {
  try { process.kill(pid,0); return true; }
  catch (error) { if (error.code === 'ESRCH') return false; return true; }
}
const lockOwnerPattern = /^owner-([1-9]\d*)-[0-9a-f-]{36}$/;
async function lockEntries(mutex) {
  try {
    const info = await lstat(mutex);
    if (!info.isDirectory() || info.isSymbolicLink()) throw blocked('lock-recovery-unverified', `${mutex}; unexpected lock representation.`);
    return await readdir(mutex);
  } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

// Publish a populated owner directory atomically. Unlike mkdir followed by
// writing an owner, this never exposes an empty *live* lock. A stale reaper
// unlinks only the old unique marker and rmdir can never remove a populated
// replacement. Unknown lock contents are preserved, not recursively removed.
export async function acquireMarketplaceLock(mutex, report = console.log) {
  const owner = `owner-${process.pid}-${randomUUID()}`;
  const prepared = await mkdtemp(`${mutex}.pending-`);
  try {
    await writeFile(path.join(prepared,owner),'',{flag:'wx'});
    for (let attempt=0;attempt<8;attempt++) {
      const entries=await lockEntries(mutex);
      if (entries) {
        const match=entries.length===1 && lockOwnerPattern.exec(entries[0]);
        if (entries.length && !match) throw blocked('lock-recovery-unverified', `${mutex}; unexpected lock contents are preserved.`);
        if (match && ownerAlive(Number(match[1]))) throw blocked('already-running', `${mutex}; owner PID ${match[1]}.`);
        assertNoReleaseWorker(mutex);
        if (match) {
          try { await unlink(path.join(mutex,entries[0])); }
          catch (error) { if (error.code==='ENOENT') continue; throw error; }
        }
        try { await rmdir(mutex); }
        catch (error) { if (['ENOENT','ENOTEMPTY','EEXIST'].includes(error.code)) continue; throw error; }
        report(`Recovered interrupted Marketplace task lock${match ? ` (PID ${match[1]})` : ' (legacy empty lock)'}.`);
      }
      try { await rename(prepared,mutex); }
      catch (error) {
        // Windows may use EPERM/EACCES for an existing directory. Only
        // retry when another lock really exists, not on arbitrary I/O errors.
        if (['EEXIST','ENOTEMPTY','EPERM','EACCES'].includes(error.code) && await lockEntries(mutex)) continue;
        throw error;
      }
      return async () => {
        await unlink(path.join(mutex,owner));
        // Only our marker is removed; never delete a competing owner.
        try { await rmdir(mutex); }
        catch (error) { if (!['ENOENT','ENOTEMPTY','EEXIST'].includes(error.code)) throw error; }
      };
    }
    throw blocked('already-running', `${mutex}; concurrent lock acquisition, retry after the other task ends.`);
  } finally { await rm(prepared,{recursive:true,force:true}); }
}

export function nextMarketplaceVersion(version) {
  if (!stableVersion.test(version || '')) throw blocked('invalid-version', String(version));
  const [major, minor, patch] = version.split('.');
  return `${major}.${minor}.${BigInt(patch)+1n}`;
}
function qualifyVersion(manifest, lock) {
  const version = manifest.version;
  if (!stableVersion.test(version || '') || lock.version !== version || lock.packages?.['']?.version !== version)
    throw blocked('version-mismatch', 'package.json and both package-lock version fields must agree.');
  return version;
}
function meaningful(lines) { return lines.some(line => /[\p{L}\p{N}]/u.test(line) && !/^\s*#/.test(line)); }

// Move reviewed notes, or add factual dependency/build notes when no notes
// were authored. Never rewrite an existing released section.
export function marketplaceChangelogPreparation(markdown, version, generatedNotes = [], fallbackNote = '') {
  const lines = markdown.split(/\r?\n/);
  const unreleased = lines.flatMap((line, index) => line === '## Unreleased' ? [index] : []);
  const versionHeadings = lines.filter(line => line === `## ${version}`);
  if (unreleased.length !== 1 || versionHeadings.length > 1) throw blocked('changelog', 'require one ## Unreleased and at most one exact selected-version section.');
  if (versionHeadings.length) return null;
  const start = unreleased[0];
  const next = lines.findIndex((line, index) => index > start && /^##\s/.test(line));
  const end = next < 0 ? lines.length : next;
  const notes = lines.slice(start + 1, end);
  const selectedNotes = generatedNotes.length ? generatedNotes : !meaningful(notes) && fallbackNote ? [fallbackNote] : [];
  const factual = selectedNotes.length ? ['', '### Maintenance', '', ...selectedNotes.map(note => `- ${note}`), ''] : [];
  if (!meaningful(notes) && !factual.length) throw blocked('changelog', `add meaningful notes under ## Unreleased for ${version}.`);
  const body = meaningful(notes) ? [...notes, ...factual] : factual;
  const newline = markdown.includes('\r\n') ? '\r\n' : '\n';
  return [...lines.slice(0,start+1), '', `## ${version}`, ...body, ...lines.slice(end)].join(newline);
}
function factualNotes(before, after) {
  const notes = Object.keys(after.dependencies || {}).sort().filter(name => before.dependencies?.[name] !== after.dependencies[name])
    .map(name => `Update ${name} to ${after.dependencies[name]} (previously ${before.dependencies?.[name] ?? 'not declared'}).`);
  return notes;
}

// The explicitly invoked maintainer task owns only its own three release
// metadata files. Never commit operator changes, force push, or upload.
// A failed qualification leaves a single identifiable LOCAL release commit,
// which is resumed (without another bump) when its parent is still remote HEAD.
export async function prepareMarketplaceRelease({ root = ROOT, run, git, report = console.log } = {}) {
  const env = cleanEnv();
  const npm = run || (args => {
    const invocation = npmInvocation(args, env);
    execFileSync(invocation.command, invocation.args, { cwd: root, env, stdio: 'inherit', windowsHide: true, shell: false });
  });
  const gitRun = git || (args => execFileSync('git', args, { cwd: root, env, encoding: 'utf8', windowsHide: true, shell: false, maxBuffer: 16*1024*1024 }));
  const g = async (...args) => String(await gitRun(args)).trim();
  const status = async () => splitPaths(String(await gitRun(['status','--porcelain=v1','-z','--untracked-files=all'])));
  const head = () => g('rev-parse','HEAD');
  const assertHead = async (expected, phase) => {
    if (await head() !== expected || await g('symbolic-ref','--short','HEAD') !== branch) throw blocked('revision-drift', phase);
  };
  const assertClean = async (expected, phase) => {
    await assertHead(expected,phase);
    if ((await status()).length) throw blocked('review-required', `${phase}: unrelated or unexpected changes; no automatic commit or push.`);
  };
  const assertOwned = async (expected, allowed, phase) => {
    await assertHead(expected,phase);
    if ((await status()).some(entry => !entry.startsWith(' M ') || !allowed.includes(entry.slice(3))))
      throw blocked('review-required', `${phase}: only task-generated unstaged release metadata may change.`);
  };
  // Do not allow origin to fan a release out to multiple push destinations.
  const pushTarget = async () => {
    const urls = (await g('remote','get-url','--push','--all',remote)).split(/\r?\n/).filter(Boolean);
    if (urls.length!==1) throw blocked('remote-push-target-ambiguous',remote);
    return urls[0];
  };
  const remoteHead = async (target=remote) => {
    const result = await g('ls-remote','--exit-code',target,ref);
    const match = /^([a-f0-9]{40,64})\s+refs\/heads\/master$/.exec(result);
    if (!match) throw blocked('remote-unqualified', `${remote}/${branch}`);
    return match[1];
  };
  if (path.relative(await realpath(root),await realpath(await g('rev-parse','--show-toplevel')))) throw blocked('repository-root-mismatch');
  if (await g('symbolic-ref','--short','HEAD') !== branch) throw blocked('branch-required', branch);
  // Repository-local lock survives npm ci, but a dead owner is recoverable.
  const mutex = path.resolve(root,await g('rev-parse','--git-path','tiinex-marketplace-prepare.lock'));
  const releaseLock = await acquireMarketplaceLock(mutex,report);
  try {
    let sourceCommit = await head();
    await assertClean(sourceCommit,'before-dependency-selection');
    const target = await pushTarget();
    const fetchTarget = await g('remote','get-url',remote);
    // Ordinary origin uses the same URL for fetch and push: only one network
    // ref lookup per phase. Distinct configured URLs must agree on the ref.
    const qualifiedRemoteHead = async () => {
      if (await pushTarget()!==target || await g('remote','get-url',remote)!==fetchTarget) throw blocked('remote-drift','origin configuration changed');
      const revision=await remoteHead();
      if (fetchTarget!==target && await remoteHead(target)!==revision) throw blocked('remote-push-target-mismatch',remote);
      return revision;
    };
    const remoteBefore = await qualifiedRemoteHead();
    const manifestPath = path.join(root,'package.json'), lockPath = path.join(root,'package-lock.json'), changelogPath = path.join(root,'CHANGELOG.md');
    const original = await json(manifestPath);
    const current = qualifyVersion(original,await json(lockPath));
    const originalChangelog = await readFile(changelogPath,'utf8');
    let resume = false;
    if (sourceCommit !== remoteBefore) {
      const parents = (await g('rev-list','--parents','-n','1',sourceCommit)).split(/\s+/);
      const message = await g('show','-s','--format=%B',sourceCommit);
      const changed = splitPaths(await g('diff-tree','--no-commit-id','--name-only','-r','-z',sourceCommit));
      if (parents.length===2 && parents[1]===remoteBefore && samePaths(changed,metadata)) {
        const parentManifest = JSON.parse(await g('show',`${remoteBefore}:package.json`));
        const parentLock = JSON.parse(await g('show',`${remoteBefore}:package-lock.json`));
        const blobs = new Map();
        for (const file of metadata) blobs.set(file,await g('rev-parse',`${sourceCommit}:${file}`));
        resume = nextMarketplaceVersion(qualifyVersion(parentManifest,parentLock))===current
          && message===`${releaseSubject(current)}\n\n${releaseMarker(remoteBefore,current,blobs)}`;
      }
      if (!resume) throw blocked('source-not-pushed', 'Push the reviewed source through the ordinary workflow first; the release task will not push unrelated commits.');
    }
    const version = resume ? current : nextMarketplaceVersion(current);
    const output = path.join(path.dirname(root),`tiinex-marketplace-${version}.vsix`);
    const assertOutputAbsent = async () => {
      try { await lstat(output); throw blocked('output-exists', `${output}; existing output is preserved.`); }
      catch(error) { if(error.code!=='ENOENT') throw error; }
    };
    await assertOutputAbsent();
    if (!resume && marketplaceChangelogPreparation(originalChangelog,version,['Prepare release.'])===null) throw blocked('version-already-documented',version);
    if (resume && marketplaceChangelogPreparation(originalChangelog,version)!==null) throw blocked('resume-changelog-missing',version);
    report(`${resume?'Resuming':'Preparing'} Marketplace ${version}`);
    await assertClean(sourceCommit,'before-dependency-selection');
    await npm(['run','release:dependencies']);
    if (resume) {
      // Do not change the identity of an already committed release candidate.
      await assertClean(sourceCommit,'resume-dependency-drift');
    } else {
      await assertOwned(sourceCommit,['package.json','package-lock.json'],'after-dependency-selection');
      const manifest=await json(manifestPath), lock=await json(lockPath);
      if (qualifyVersion(manifest,lock)!==current) throw blocked('dependency-selector-version-drift');
      const {dependencies:beforePins,...beforeRest}=original;
      const {dependencies:afterPins,...afterRest}=manifest;
      if (!isDeepStrictEqual(beforeRest,afterRest) || !samePaths(Object.keys(beforePins||{}),Object.keys(afterPins||{}))) throw blocked('dependency-selector-manifest-drift');
      if (await readFile(changelogPath,'utf8')!==originalChangelog) throw blocked('changelog-drift');
      const prepared=marketplaceChangelogPreparation(originalChangelog,version,factualNotes(original,manifest),`Prepare a new Marketplace build from reviewed source ${sourceCommit.slice(0,12)}; dependency pins unchanged.`);
      manifest.version=version; lock.version=version; lock.packages[''].version=version;
      const expected = new Map([['package.json',JSON.stringify(manifest,null,2)+'\n'],['package-lock.json',JSON.stringify(lock,null,2)+'\n'],['CHANGELOG.md',prepared]]);
      for (const [file,bytes] of expected) await writeFile(path.join(root,file),bytes,'utf8');
      await assertOwned(sourceCommit,metadata,'before-release-commit');
      const assertMetadata = async () => {
        for (const [file,bytes] of expected) if (await readFile(path.join(root,file),'utf8')!==bytes) throw blocked('metadata-drift',file);
      };
      await assertMetadata();
      // No separately visible Git add: a partial commit prepares its own
      // index transaction. Ordinary VS Code post-stage automation must not
      // see a staged release awaiting its own commit/push decision.
      const stagedBlobs = new Map();
      for (const file of metadata) stagedBlobs.set(file,await g('hash-object',`--path=${file}`,file));
      await assertOwned(sourceCommit,metadata,'before-release-commit');
      await assertMetadata();
      const marker=releaseMarker(sourceCommit,version,stagedBlobs);
      await g('commit','--only','-m',releaseSubject(version),'-m',marker,'--',...metadata);
      const committed=await head();
      const parents=(await g('rev-list','--parents','-n','1',committed)).split(/\s+/);
      if (parents.length!==2 || parents[1]!==sourceCommit || !samePaths(splitPaths(await g('diff-tree','--no-commit-id','--name-only','-r','-z',committed)),metadata)) throw blocked('unexpected-release-commit',committed);
      for (const [file,oid] of stagedBlobs) if (await g('rev-parse',`${committed}:${file}`)!==oid) throw blocked('committed-metadata-drift',file);
      if (await g('show','-s','--format=%B',committed)!==`${releaseSubject(version)}\n\n${marker}`) throw blocked('release-marker-drift',committed);
      await assertMetadata();
      sourceCommit=committed;
      report(`Created local release commit ${sourceCommit}; push follows successful qualification.`);
    }
    await assertClean(sourceCommit,'before-release-checks');
    await npm(['run','release:check']);
    await npm(['run','test:transition-roundtrip']);
    await assertClean(sourceCommit,'after-release-checks');
    const stage = await mkdtemp(path.join(path.dirname(root),'.tiinex-marketplace-stage-'));
    const candidate = path.join(stage,path.basename(output));
    try {
      await npm(['exec','--yes','--package=@vscode/vsce','--','vsce','package','--githubBranch',branch,'--out',candidate]);
      await npm(['run','marketplace:verify','--',candidate]);
      await assertClean(sourceCommit,'after-official-verification');
      const bytes=await readFile(candidate);
      if (await qualifiedRemoteHead()!==remoteBefore) throw blocked('remote-drift','Remote changed during qualification. No push performed.');
      await assertClean(sourceCommit,'before-push');
      await assertOutputAbsent();
      // Explicit immutable source commit; normal fast-forward only. No tags,
      // no force, no unrelated refs, no Marketplace upload.
      await g('push','--no-follow-tags','--recurse-submodules=no',remote,`${sourceCommit}:${ref}`);
      if (await qualifiedRemoteHead()!==sourceCommit) throw blocked('push-unconfirmed');
      await assertClean(sourceCommit,'after-push');
      await link(candidate,output);
      const result={status:'ready-for-manual-upload',version,sourceCommit,output,sha256:createHash('sha256').update(bytes).digest('hex'),pushed:true,resumed:resume,boundary:'Verified official local VSIX and confirmed release commit push; no Marketplace upload or installed UI acceptance.'};
      report(JSON.stringify(result,null,2));
      return result;
    } finally { await rm(stage,{recursive:true,force:true}); }
  } finally { await releaseLock(); }
}

if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) await prepareMarketplaceRelease();
