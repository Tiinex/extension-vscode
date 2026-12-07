import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import Module, { createRequire } from 'node:module';
import { mkdtemp, mkdir, writeFile, readFile, cp, rm, appendFile } from 'node:fs/promises';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { qualifyVsixReleaseCoreBinding } from '../scripts/vsix-release-policy.mjs';

const require = createRequire(import.meta.url);
const { qualifyInstalledCore } = require('../dist/host/corePackageBinding.js');
const { prepareBundledRuntime, preparePackageRuntimeWithRecovery, runTiinexJson, manufactureHandoffPackage, projectGitCommitProvenance } = require('../dist/tiinex/bootstrap.js');
const { prepareReviewedStagedCommit, commitPreparedReviewedStaged } = require('../dist/host/git.js');
const { readExactZipEntryFromFile, sha256Hex } = require('../dist/host/zip.js');
const json = async (target, value) => writeFile(target, JSON.stringify(value, null, 2) + '\n');
const getJson = async target => JSON.parse(await readFile(target, 'utf8'));
const coreName = '@tiinex/core';
const stubVersion = '0.60.0';

async function modeFixture(t) {
  const scratch = await mkdtemp(path.join(os.tmpdir(), 'tiinex-runtime-independence-'));
  t.after(() => rm(scratch, { recursive: true, force: true }));
  const root = path.join(scratch, 'extension-vscode');
  const local = path.join(scratch, 'core');
  const installed = path.join(root, 'node_modules', '@tiinex', 'core');
  for (const dir of [local, installed]) {
    await mkdir(path.join(dir, 'tools'), { recursive: true });
    await json(path.join(dir, 'package.json'), { name: coreName, version: dir === local ? '0.1.1' : stubVersion, type: 'module', exports: { './package.json': './package.json', './portable-entry': './tools/tiinex-portable.mjs' } });
    await writeFile(path.join(dir, 'tools/tiinex-portable.mjs'), 'export {};\n');
  }
  await mkdir(path.join(root, '.vscode/link'), { recursive: true });
  // The checked-out declarations changed, but the development selection has not.
  await json(path.join(root, 'package.json'), { dependencies: { [coreName]: '0.62.0' } });
  const lockPath = path.join(root, 'package-lock.json');
  await json(lockPath, { packages: { '': { dependencies: { [coreName]: '0.61.0' } }, [`node_modules/${coreName}`]: { version: '0.61.0' } } });
  const select = mode => json(path.join(root, '.vscode/link/dependency-mode.json'), mode);
  return { root, local, installed, lockPath, select };
}

test('explicit Local binding does not require the unrelated release tuple', async t => {
  const f = await modeFixture(t);
  await f.select({ mode: 'all-local', coreRoot: '../core' });
  const originalLock = await readFile(f.lockPath);
  const selected = await qualifyInstalledCore(f.root);
  assert.equal(selected.root, f.local);
  assert.equal(selected.version, '0.1.1');
  assert.equal(selected.bindingMode, 'sibling-source');
  assert.deepEqual(await readFile(f.lockPath), originalLock);
  assert.throws(() => qualifyVsixReleaseCoreBinding(selected, { release: true }), /sibling-core-not-published/);
  // Source can evolve without an extension release; still requires its own identity.
  const sourceManifest = await getJson(path.join(f.local, 'package.json'));
  sourceManifest.version = '0.1.2';
  await json(path.join(f.local, 'package.json'), sourceManifest);
  assert.equal((await qualifyInstalledCore(f.root)).version, '0.1.2');
  await rm(f.lockPath);
  assert.equal((await qualifyInstalledCore(f.root)).bindingMode, 'sibling-source');
  sourceManifest.name = 'not-core';
  await json(path.join(f.local, 'package.json'), sourceManifest);
  await assert.rejects(qualifyInstalledCore(f.root), /package-name-mismatch/);
});

test('recorded Latest is independent of release locks but not of the recorded installation', async t => {
  const f = await modeFixture(t);
  await f.select({ mode: 'all-latest', installedCoreVersion: stubVersion });
  const selected = await qualifyInstalledCore(f.root);
  assert.equal(selected.root, f.installed);
  assert.equal(selected.bindingMode, 'installed-development');
  assert.throws(() => qualifyVsixReleaseCoreBinding(selected, { release: true }), /sibling-core-not-published/);
  await rm(f.lockPath);
  assert.equal((await qualifyInstalledCore(f.root)).version, stubVersion);
  const manifestPath = path.join(f.installed, 'package.json');
  const manifest = await getJson(manifestPath);
  manifest.version = '0.61.0';
  await json(manifestPath, manifest);
  await assert.rejects(qualifyInstalledCore(f.root), /version-mismatch:0\.61\.0:0\.60\.0/);
  await f.select({ mode: 'all-latest' });
  await assert.rejects(qualifyInstalledCore(f.root), /lockfile-missing/);
});

test('Published still rejects stale lock, wrong installed version and missing lock', async t => {
  const f = await modeFixture(t);
  await f.select({ mode: 'published' });
  await assert.rejects(qualifyInstalledCore(f.root), /lockfile-declaration-mismatch/);
  await json(f.lockPath, { packages: { '': { dependencies: { [coreName]: '0.62.0' } }, [`node_modules/${coreName}`]: { version: '0.62.0' } } });
  await assert.rejects(qualifyInstalledCore(f.root), /version-mismatch/);
  const manifestPath = path.join(f.installed, 'package.json');
  const manifest = await getJson(manifestPath);
  manifest.version = '0.62.0';
  await json(manifestPath, manifest);
  const selected = await qualifyInstalledCore(f.root);
  assert.equal(selected.root, f.installed);
  assert.equal(selected.bindingMode, 'installed-package');
  assert.equal(qualifyVsixReleaseCoreBinding(selected, { release: true }).releaseQualified, true);
  await rm(f.lockPath);
  await assert.rejects(qualifyInstalledCore(f.root), /lockfile-missing/);
});

// Host selection never requires a release-ready working tree, including the
// Marketplace layout without a .git checkout. Package qualification does.
test('host selects the actual installation across lock and mode drift, without relaxing release qualification', async t => {
  const f = await modeFixture(t);
  const host = { purpose: 'host-operation' };
  const manifestPath = path.join(f.installed, 'package.json');
  const actual = await getJson(manifestPath);
  actual.version = '0.63.0';
  await json(manifestPath, actual);
  const lock = { packages: { '': { dependencies: { [coreName]: '0.62.0' } }, [`node_modules/${coreName}`]: { version: '0.62.0' } } };
  await json(f.lockPath, lock);
  const originalLock = await readFile(f.lockPath);
  const originalManifest = await readFile(path.join(f.root, 'package.json'));
  for (const mode of [null, { mode: 'published' }, { mode: 'all-latest', installedCoreVersion: '0.61.0' }]) {
    if (mode) await f.select(mode);
    const binding = await qualifyInstalledCore(f.root, host);
    assert.equal(binding.root, f.installed);
    assert.equal(binding.version, '0.63.0');
    assert.equal(binding.lockedVersion, '0.62.0');
    assert.notEqual(binding.bindingMode, 'installed-package');
    assert.throws(() => qualifyVsixReleaseCoreBinding(binding, { release: true }), /sibling-core-not-published/);
    await assert.rejects(qualifyInstalledCore(f.root), /version-mismatch/);
    const runtime = await prepareBundledRuntime(f.root, process.execPath);
    assert.equal(runtime.root, f.installed);
    await runtime.dispose();
  }
  assert.deepEqual(await readFile(f.lockPath), originalLock);
  assert.deepEqual(await readFile(path.join(f.root, 'package.json')), originalManifest);
  await f.select({ mode: 'published' });
  // Half-completed dependency selection must not cause another global stop.
  for (const value of ['{', JSON.stringify({ packages: {} }), JSON.stringify({ packages: { ...lock.packages, '': { dependencies: { [coreName]: '0.61.0' } } } })]) {
    await writeFile(f.lockPath, value);
    assert.equal((await qualifyInstalledCore(f.root, host)).root, f.installed);
    await assert.rejects(qualifyInstalledCore(f.root));
  }
  await rm(f.lockPath);
  assert.equal((await qualifyInstalledCore(f.root, host)).version, '0.63.0');
  await assert.rejects(qualifyInstalledCore(f.root), /lockfile-missing/);
  // Explicit local selection still means exactly that source, not a fallback.
  await f.select({ mode: 'all-local', coreRoot: '../core' });
  assert.equal((await qualifyInstalledCore(f.root, host)).root, f.local);
  await rm(path.join(f.local, 'tools', 'tiinex-portable.mjs'));
  await assert.rejects(qualifyInstalledCore(f.root, host));
  await f.select({ mode: 'published' });
  await json(manifestPath, { ...actual, name: 'not-core' });
  await assert.rejects(qualifyInstalledCore(f.root, host), /name-mismatch/);
  await json(manifestPath, { ...actual, version: '' });
  await assert.rejects(qualifyInstalledCore(f.root, host), /version-missing/);
  await json(manifestPath, actual);
  await rm(path.join(f.installed, 'tools', 'tiinex-portable.mjs'));
  await assert.rejects(qualifyInstalledCore(f.root, host), /unavailable/);
});

test('host refuses a mismatched physical package or missing direct installation', async t => {
  const f = await modeFixture(t);
  const host = { purpose: 'host-operation' };
  // Node can otherwise resolve a matching ancestor package when the direct
  // installation is absent. This is not a qualified host coordinate.
  const parentPackage = path.join(path.dirname(f.root), 'node_modules', '@tiinex', 'core');
  await mkdir(path.dirname(parentPackage), { recursive: true });
  await cp(f.installed, parentPackage, { recursive: true });
  await rm(f.installed, { recursive: true, force: true });
  await assert.rejects(qualifyInstalledCore(f.root, host), /direct-installation-missing|unavailable/);
});

test('post-stage preparation and local commits use actual Core through release drift, not a synthetic provenance fallback', async t => {
  const scratch = await mkdtemp(path.join(os.tmpdir(), 'tiinex-stage-runtime-drift-'));
  t.after(() => rm(scratch, { recursive: true, force: true }));
  const extension = path.join(scratch, 'marketplace-extension');
  const donor = path.dirname(require.resolve(`${coreName}/package.json`));
  const installed = path.join(extension, 'node_modules', '@tiinex', 'core');
  await mkdir(path.dirname(installed), { recursive: true });
  await cp(donor, installed, { recursive: true });
  const actualVersion = (await getJson(path.join(installed, 'package.json'))).version;
  const expectedVersion = actualVersion === '0.62.0' ? '0.63.0' : '0.62.0';
  await json(path.join(extension, 'package.json'), { dependencies: { [coreName]: expectedVersion } });
  const lockPath = path.join(extension, 'package-lock.json');
  await json(lockPath, { packages: { '': { dependencies: { [coreName]: expectedVersion } }, [`node_modules/${coreName}`]: { version: expectedVersion } } });
  const lockBytes = await readFile(lockPath);
  await assert.rejects(qualifyInstalledCore(extension), /version-mismatch/);
  const runtime = await prepareBundledRuntime(extension, process.execPath);
  t.after(() => runtime.dispose());
  assert.equal(runtime.root, installed);
  const git = (root, ...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  for (const id of ['core', 'native', 'business']) {
    const root = path.join(scratch, id);
    await mkdir(path.join(root, '.topics'), { recursive: true });
    git(root, 'init', '-q');
    git(root, 'config', 'user.name', 'Fixture');
    git(root, 'config', 'user.email', 'fixture@example.invalid');
    await writeFile(path.join(root, 'README.md'), '# Fixture\n');
    git(root, 'add', '.');
    git(root, 'commit', '-qm', 'Baseline');
    await writeFile(path.join(root, '.topics', '001-update.trace.md'), '- Current Schema: tiinex.topic.v1\n');
    git(root, 'add', '.topics/001-update.trace.md');
    const stagedBefore = git(root, 'write-tree');
    const prepared = await prepareReviewedStagedCommit(root, process.execPath, {
      stageAll: false, requireNoUnstaged: true, requireQualifiedTiinex: false,
      requirePushSafety: false, requireNoConflictMarkers: true,
      deriveMessage: async () => (await projectGitCommitProvenance(runtime, root, id)).message
    });
    assert.match(prepared.message, new RegExp(`^Tiinex: Update ${id}`));
    assert.match(prepared.message, /001-update\.trace\.md/);
    assert.equal(git(root, 'write-tree'), stagedBefore);
    const commit = await commitPreparedReviewedStaged(root, prepared, prepared.message);
    assert.equal(git(root, 'rev-parse', 'HEAD'), commit.commitSha);
    assert.equal(git(root, 'rev-parse', 'HEAD^{tree}'), stagedBefore);
    assert.equal(git(root, 'status', '--porcelain'), '');
  }
  assert.deepEqual(await readFile(lockPath), lockBytes);
  assert.equal((await getJson(path.join(installed, 'package.json'))).version, actualVersion);
  // A genuinely unsupported response still stops preparation, even though
  // runtime selection itself deliberately does not enforce version equality.
  for (const invalid of [{ status: 'blocked', message: 'do not use' }, { schema: 'unknown', status: 'ready', message: 'wrong contract', entries: [] }, { schema: 'tiinex.git.commit-provenance.v1', status: 'ready', message: '', entries: [] }]) {
    await assert.rejects(projectGitCommitProvenance(runtime, scratch, 'fixture', async () => ({ code: 0, stdout: JSON.stringify(invalid), stderr: '' })), /projection-unqualified/);
  }
});

// Real Core/host bridge integration. Use the already installed, qualified
// package surface as a donor; the differing source is a disposable fixture,
// never a claim about a new publication. No network or VS Code UI is required.
test('selected Core Workspace manufactures independently of installed version and incoming carriers reorient with their own runtime', async t => {
  const scratch = await mkdtemp(path.join(os.tmpdir(), 'tiinex-selected-core-bridge-'));
  t.after(() => rm(scratch, { recursive: true, force: true }));
  const extension = path.join(scratch, 'installed-extension');
  await mkdir(extension);
  const donor = path.dirname(require.resolve(`${coreName}/package.json`));
  const packages = [coreName, '@tiinex/native', '@tiinex/interop-openai'];
  const dependencies = {}, lockRecords = {};
  for (const name of packages) {
    const source = path.dirname(require.resolve(`${name}/package.json`));
    const target = path.join(extension, 'node_modules', ...name.split('/'));
    await mkdir(path.dirname(target), { recursive: true });
    await cp(source, target, { recursive: true });
    const version = (await getJson(path.join(target, 'package.json'))).version;
    dependencies[name] = version;
    lockRecords[`node_modules/${name}`] = { version };
  }
  await json(path.join(extension, 'package.json'), { dependencies });
  await json(path.join(extension, 'package-lock.json'), { packages: { '': { dependencies }, ...lockRecords } });
  const host = await prepareBundledRuntime(extension, process.execPath);
  t.after(() => host.dispose());
  const source = path.join(scratch, 'runtime-lab');
  await cp(donor, source, { recursive: true });
  // Source representation differs, even if a version string were normalized.
  const manifestPath = path.join(source, 'package.json');
  const localManifest = await getJson(manifestPath);
  const fixtureVersion = '0.0.0-source-fixture';
  assert.notEqual(localManifest.version, fixtureVersion);
  localManifest.version = fixtureVersion;
  await json(manifestPath, localManifest);
  await appendFile(path.join(source, 'tools/tiinex-portable.mjs'), '\n// distinct selected source fixture\n');
  const init = await runTiinexJson(host, ['init-workspace', source, '--workspace-id', 'runtime-lab', '--title', 'Runtime Lab', '--authors', 'Fixture']);
  assert.equal(init.status, 'ready', JSON.stringify(init.findings));
  const originalLoad = Module._load;
  const vscode = { workspace: { getConfiguration: () => ({ get: (_key, fallback) => fallback }), workspaceFolders: [{ uri: { fsPath: source } }] }, extensions: { getExtension: () => undefined }, env: { clipboard: { writeText: async () => {} } }, Uri: { file: fsPath => ({ fsPath }) }, window: { showOpenDialog: async () => { throw Error('unexpected folder prompt'); } } };
  Module._load = function(request, parent, isMain) { return request === 'vscode' ? vscode : originalLoad.call(this, request, parent, isMain); };
  t.after(() => { Module._load = originalLoad; });
  const { buildHandoffPackageFromForm } = require('../dist/packageBuilder.js');
  const base = { routeId: 'workspace-carrier:none', workspaceIds: ['runtime-lab'] };
  // Prove the existing Core equality guard actually rejects mixed bytes.
  await assert.rejects(manufactureHandoffPackage(host, [source, '--carrier-mode', 'workspace', '--workspace-id', 'runtime-lab', '--workspace-target', '.topics/.workspaces/runtime-lab.workspace.md', '--new-root', '--output-dir', path.join(scratch, 'mismatch')]), /runtime-source\.mismatch/);
  // No explicit root override: legacy/local selection must still bind the actual Core source.
  const built = await buildHandoffPackageFromForm(extension, { ...base, outputDirectory: path.join(scratch, 'local-out') });
  const prepared = await preparePackageRuntimeWithRecovery(built.outputPath, extension, process.execPath);
  let workspace;
  try {
    assert.equal(prepared.recovery.state, 'package-bootstrap');
    assert.equal(prepared.orientation.status, 'ready');
    const version = await runTiinexJson(prepared.runtime, ['version', '--json']);
    assert.equal(version.core.version, fixtureVersion);
    workspace = prepared.orientation.workspaces.find(w => w.workspaceId === 'runtime-lab');
    assert.equal(workspace.qualification, 'qualified');
    assert.equal(workspace.archiveSha256, sha256Hex(await readExactZipEntryFromFile(built.outputPath, workspace.archivePath)));
  } finally { await prepared.runtime.dispose(); }
  assert.equal((await qualifyInstalledCore(extension)).version, dependencies[coreName], 'installed host remains unchanged');
  // The chosen incoming Core has a nonstandard Workspace id. Its exact archive
  // binding, not that id or the installed extension version, selects manufacture.
  vscode.workspace.workspaceFolders = [];
  const incoming = { workspaceId: 'runtime-lab', packagePath: built.outputPath, archivePath: workspace.archivePath };
  const carried = await buildHandoffPackageFromForm(extension, { ...base, incomingWorkspaceSources: [incoming], outputDirectory: path.join(scratch, 'incoming-out') });
  const received = await preparePackageRuntimeWithRecovery(carried.outputPath, extension, process.execPath);
  try {
    assert.equal(received.orientation.status, 'ready');
    assert.equal((await runTiinexJson(received.runtime, ['version', '--json'])).core.version, fixtureVersion);
    assert.equal(received.orientation.workspaces[0].archiveSha256, workspace.archiveSha256);
  } finally { await received.runtime.dispose(); }
  // A real archive associated with the wrong Workspace selection may not be executed.
  await assert.rejects(buildHandoffPackageFromForm(extension, { routeId: base.routeId, workspaceIds: ['not-the-workspace'], incomingWorkspaceSources: [{ ...incoming, workspaceId: 'not-the-workspace' }], outputDirectory: path.join(scratch, 'bad') }), /core-source-incoming-unqualified/);
});
