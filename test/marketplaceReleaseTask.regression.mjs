import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { prepareMarketplaceRelease, marketplaceChangelogPreparation } from '../scripts/prepare-marketplace-release.mjs';

const version = '2.3.4';
const fileName = `tiinex-marketplace-${version}.vsix`;
async function fixture(t, options = {}) {
  const parent = await mkdtemp(path.join(os.tmpdir(), 'tiinex marketplace task '));
  t.after(() => rm(parent, { recursive: true, force: true }));
  const root = path.join(parent, 'extension-vscode');
  await mkdir(root);
  await writeFile(path.join(root, 'package.json'), JSON.stringify({ version }));
  await writeFile(path.join(root, 'package-lock.json'), JSON.stringify({ version: options.lockVersion || version, packages: { '': { version } } }));
  await writeFile(path.join(root, 'CHANGELOG.md'), options.changelog ?? `# Changelog\n\n## Unreleased\n\n## ${version}\n`);
  const calls = [];
  let dirty = options.dirty || false;
  let head = 'a'.repeat(40);
  let staged;
  const run = async args => {
    calls.push(args);
    if (args[1] === options.fail) throw Error(`injected ${options.fail}`);
    if (args[1] === 'release:dependencies' && options.changePins) dirty = true;
    if (args[0] === 'exec') {
      staged = args.at(-1);
      assert.equal(path.dirname(path.dirname(staged)), parent);
      assert.equal(path.basename(staged), fileName);
      assert.deepEqual(args.slice(0, -1), ['exec', '--yes', '--package=@vscode/vsce', '--', 'vsce', 'package', '--githubBranch', 'master', '--out']);
      await writeFile(staged, 'verified candidate');
      if (options.failPack) throw Error('injected package failure');
    }
    if (args[1] === 'marketplace:verify') {
      assert.equal(args.at(-1), staged);
      assert.equal(await readFile(staged, 'utf8'), 'verified candidate');
      await assert.rejects(readFile(path.join(parent, fileName)), { code: 'ENOENT' });
      if (options.drift) head = 'b'.repeat(40);
      if (options.race) await writeFile(path.join(parent, fileName), 'other verified output');
    }
  };
  const git = args => args[0] === 'status' ? (dirty ? ' M package-lock.json' : '') : head;
  const output = path.join(parent, fileName);
  const invoke = () => prepareMarketplaceRelease({ root, run, git, report: () => {} });
  const assertNoStage = async () => assert.equal((await readdir(parent)).filter(n => n.startsWith('.tiinex-marketplace-stage-')).length, 0);
  return { root, output, calls, invoke, assertNoStage };
}

test('Marketplace task runs existing strict release gates and promotes only verified versioned output', async t => {
  const f = await fixture(t);
  const receipt = await f.invoke();
  assert.equal(receipt.status, 'ready-for-manual-upload');
  assert.equal(receipt.version, version);
  assert.equal(receipt.sourceCommit, 'a'.repeat(40));
  assert.equal(receipt.output, f.output);
  assert.equal(await readFile(f.output, 'utf8'), 'verified candidate');
  assert.match(receipt.sha256, /^[a-f0-9]{64}$/);
  assert.deepEqual(f.calls.map(a => a[0] === 'exec' ? 'vsce package' : a[1]), ['release:dependencies', 'release:check', 'test:transition-roundtrip', 'vsce package', 'marketplace:verify']);
  await f.assertNoStage();
});
for (const [label, opts, error, calls] of [
  ['version mismatch', { lockVersion: '1.0.0' }, /version-mismatch/, 0],
  ['dirty initial revision', { dirty: true }, /before-dependency-selection/, 0],
  ['unreviewed pin delta', { changePins: true }, /after-dependency-selection/, 1],
  ['dependency failure', { fail: 'release:dependencies' }, /injected/, 1],
  ['release check failure', { fail: 'release:check' }, /injected/, 2],
  ['roundtrip failure', { fail: 'test:transition-roundtrip' }, /injected/, 3],
  ['official packaging failure', { failPack: true }, /injected/, 4],
  ['official verification failure', { fail: 'marketplace:verify' }, /injected/, 5],
  ['revision drift after verification', { drift: true }, /after-official-verification/, 5]
]) test(`Marketplace task fails closed: ${label}`, async t => {
  const f = await fixture(t, opts);
  await assert.rejects(f.invoke(), error);
  assert.equal(f.calls.length, calls);
  await assert.rejects(readFile(f.output), { code: 'ENOENT' });
  await f.assertNoStage();
});
test('Marketplace task refuses existing output without changing its bytes', async t => {
  const f = await fixture(t);
  await writeFile(f.output, 'previous output');
  await assert.rejects(f.invoke(), /output-exists/);
  assert.equal(f.calls.length, 0);
  assert.equal(await readFile(f.output, 'utf8'), 'previous output');
});
test('Marketplace task preserves concurrent output at promotion', async t => {
  const f = await fixture(t, { race: true });
  await assert.rejects(f.invoke(), { code: 'EEXIST' });
  assert.equal(await readFile(f.output, 'utf8'), 'other verified output');
  await f.assertNoStage();
});
test('VS Code task delegates to repository script without hardcoded version or publish', async () => {
  const root = new URL('../', import.meta.url);
  const config = JSON.parse(await readFile(new URL('.vscode/tasks.json', root), 'utf8'));
  const manifest = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
  const task = config.tasks.find(t => t.label === 'Tiinex: Build Marketplace VSIX (manual upload)');
  assert.equal(task.type, 'npm');
  assert.equal(task.script, 'marketplace:prepare');
  assert.equal(manifest.scripts[task.script], 'node scripts/prepare-marketplace-release.mjs');
});


test('Marketplace task stages only existing Unreleased notes and stops before dependencies or packaging', async t => {
  const changelog = '# Changelog\r\n\r\n## Unreleased\r\n\r\n### Fixed\r\n\r\n- Repair independent runtime selection.\r\n\r\n## 2.3.3\r\n\r\n- Existing release.\r\n';
  const f = await fixture(t, { changelog });
  await assert.rejects(f.invoke(), /review-required:changelog-prepared/);
  const expected = changelog.replace('## Unreleased\r\n\r\n', `## Unreleased\r\n\r\n## ${version}\r\n\r\n`);
  assert.equal(await readFile(path.join(f.root, 'CHANGELOG.md'), 'utf8'), expected);
  assert.equal(f.calls.length, 0);
  await assert.rejects(readFile(f.output), { code: 'ENOENT' });
  assert.equal(marketplaceChangelogPreparation(expected, version), null);
});
test('Marketplace task refuses empty Unreleased placeholders and does not invent notes', async t => {
  const changelog = '# Changelog\n\n## Unreleased\n\n### Fixed\n\n- \n';
  const f = await fixture(t, { changelog });
  await assert.rejects(f.invoke(), /meaningful notes/);
  assert.equal(await readFile(path.join(f.root, 'CHANGELOG.md'), 'utf8'), changelog);
  assert.equal(f.calls.length, 0);
});
test('Marketplace task never stages a Changelog in an unreviewed working tree', async t => {
  const changelog = '# Changelog\n\n## Unreleased\n\n- Real change.\n';
  const f = await fixture(t, { changelog, dirty: true });
  await assert.rejects(f.invoke(), /before-dependency-selection/);
  assert.equal(await readFile(path.join(f.root, 'CHANGELOG.md'), 'utf8'), changelog);
  assert.equal(f.calls.length, 0);
});
