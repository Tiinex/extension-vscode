import { execFileSync } from 'node:child_process';
import { readFile, lstat, mkdtemp, link, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { npmInvocation } from './npm-invocation.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cleanEnv = () => Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^TIINEX_/i.test(key) && !/^(NODE_PATH|NODE_OPTIONS)$/i.test(key)));
const stableVersion = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;
const json = async file => JSON.parse(await readFile(file, 'utf8'));

// The only public output is the official VSIX that has passed the existing
// Marketplace verifier. Stage beside the final path for a no-clobber promotion.
export async function prepareMarketplaceRelease({ root = ROOT, run, git, report = console.log } = {}) {
  const env = cleanEnv();
  const npm = run || (args => {
    const invocation = npmInvocation(args, env);
    execFileSync(invocation.command, invocation.args, { cwd: root, env, stdio: 'inherit', windowsHide: true, shell: false });
  });
  const gitRead = git || (args => execFileSync('git', args, { cwd: root, env, encoding: 'utf8', windowsHide: true, shell: false }).trim());
  const manifest = await json(path.join(root, 'package.json'));
  const lock = await json(path.join(root, 'package-lock.json'));
  const version = manifest.version;
  if (!stableVersion.test(version || '') || lock.version !== version || lock.packages?.['']?.version !== version)
    throw Error('tiinex.marketplace.prepare.version-mismatch: choose and synchronize an unpublished extension version first.');
  const changelog = await readFile(path.join(root, 'CHANGELOG.md'), 'utf8');
  if (!changelog.split(/\r?\n/).includes('## Unreleased') || !changelog.split(/\r?\n/).includes(`## ${version}`))
    throw Error(`tiinex.marketplace.prepare.changelog: retain ## Unreleased and add ## ${version} before release.`);
  const output = path.join(path.dirname(root), `tiinex-marketplace-${version}.vsix`);
  try { await lstat(output); throw Error(`tiinex.marketplace.prepare.output-exists: ${output}; retain or move it explicitly before rebuilding.`); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const head = await gitRead(['rev-parse', 'HEAD']);
  const assertCleanRevision = async phase => {
    if (await gitRead(['status', '--porcelain', '--untracked-files=normal']) || await gitRead(['rev-parse', 'HEAD']) !== head)
      throw Error(`tiinex.marketplace.prepare.review-required:${phase}: review and commit intended changes, then run the task again. No Marketplace VSIX was qualified by this run.`);
  };
  await assertCleanRevision('before-dependency-selection');
  await npm(['run', 'release:dependencies']);
  // The selector may update the manifest/lock to newly published dependencies.
  // Do not package a source revision that has not been reviewed and committed.
  await assertCleanRevision('after-dependency-selection');
  await npm(['run', 'release:check']);
  await npm(['run', 'test:transition-roundtrip']);
  await assertCleanRevision('after-release-checks');
  const stage = await mkdtemp(path.join(path.dirname(root), '.tiinex-marketplace-stage-'));
  const candidate = path.join(stage, path.basename(output));
  try {
    await npm(['exec', '--yes', '--package=@vscode/vsce', '--', 'vsce', 'package', '--githubBranch', 'master', '--out', candidate]);
    await npm(['run', 'marketplace:verify', '--', candidate]);
    await assertCleanRevision('after-official-verification');
    const bytes = await readFile(candidate);
    // Same-filesystem atomic no-overwrite publication of the verified local
    // bytes. A concurrent file at output is never silently replaced.
    await link(candidate, output);
    const result = { status: 'ready-for-manual-upload', version, sourceCommit: head, output, sha256: createHash('sha256').update(bytes).digest('hex'), boundary: 'Local verified official VSIX; no Marketplace upload or installed UI acceptance.' };
    report(JSON.stringify(result, null, 2));
    return result;
  } finally { await rm(stage, { recursive: true, force: true }); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await prepareMarketplaceRelease();
