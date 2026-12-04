import { access, mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const statePath = path.join(root, '.vscode', 'link', 'dependency-mode.json');
const requested = String(process.argv[2] || 'install').trim().toLowerCase();
const dryRun = process.env.TIINEX_DEPENDENCY_MODE_DRY_RUN === '1';

async function readJson(file) { return JSON.parse(await readFile(file, 'utf8')); }
async function exists(file) { try { await access(file); return true; } catch { return false; } }
async function state() {
  try { return normalizeState(await readJson(statePath)); }
  catch { return normalizeState({ mode: 'published' }); }
}
async function save(next) {
  const value = normalizeState(next);
  await mkdir(path.dirname(statePath), { recursive: true });
  await writeFile(statePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  return value;
}
function normalizeState(value = {}) {
  const mode = ['published', 'local', 'all-local', 'all-latest', 'core-latest'].includes(String(value.mode || '')) ? String(value.mode) : 'published';
  return {
    schema: 'tiinex.vscode.dependency-mode.v2',
    mode,
    coreRoot: String(value.coreRoot || '../core'),
    installedCoreVersion: String(value.installedCoreVersion || ''),
    installedPackages: Array.isArray(value.installedPackages) ? value.installedPackages : [],
    packages: Array.isArray(value.packages) ? value.packages.map(normalizePackageRecord).filter((item) => item.name) : [],
    contentPackages: Array.isArray(value.contentPackages) ? value.contentPackages.map(normalizePackageRecord).filter((item) => item.name) : []
  };
}
function normalizePackageRecord(value = {}) {
  return { name: String(value.name || '').trim(), root: String(value.root || '').trim() };
}
function npm(args) {
  if (dryRun) { console.log(`[dry-run] npm ${args.join(' ')}`); return Promise.resolve(); }
  return new Promise((resolve, reject) => {
    const child = spawn('npm', args, { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
    child.on('exit', (code) => code === 0 ? resolve() : reject(new Error(`npm exited ${code}`)));
    child.on('error', reject);
  });
}

function npmCapture(args) {
  if (dryRun) {
    console.log(`[dry-run] npm ${args.join(' ')}`);
    return Promise.resolve({ code: 0, stdout: 'dry-run', stderr: '' });
  }
  return new Promise((resolve, reject) => {
    const child = spawn('npm', args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], shell: process.platform === 'win32' });
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', (chunk) => { stdout += String(chunk); });
    child.stderr?.on('data', (chunk) => { stderr += String(chunk); });
    child.on('exit', (code) => resolve({ code: Number(code ?? 1), stdout, stderr }));
    child.on('error', reject);
  });
}

function npmNotFound(result = {}) {
  const text = `${String(result.stdout || '')}
${String(result.stderr || '')}`;
  return result.code !== 0 && (/\bE404\b/i.test(text) || /404\s+Not\s+Found/i.test(text) || /is not in this registry/i.test(text));
}

async function latestContentAvailability(records = [], requiredRecords = []) {
  const required = new Set(requiredRecords.map(item => item.name));
  const byName = new Map([...requiredRecords, ...records].map(item => [item.name, item]));
  const published = [];
  const unavailable = [];
  for (const record of byName.values()) {
    const result = await npmCapture(['view', `${record.name}@latest`, 'version', '--json', '--prefer-online']);
    if (result.code === 0) {
      const version = dryRun ? 'latest' : JSON.parse(result.stdout);
      if (typeof version !== 'string' || !version.trim()) throw new Error(`Tiinex latest version unresolved: ${record.name}`);
      published.push({ ...record, version }); continue;
    }
    if (npmNotFound(result) && !required.has(record.name)) { unavailable.push(record); continue; }
    const detail = String(result.stderr || result.stdout || '').trim() || `npm exited ${result.code}`;
    throw new Error(`Tiinex latest package lookup failed for ${record.name}: ${detail}`);
  }
  return { published, unavailable };
}

async function siblingPackages() {
  const parent = path.dirname(root);
  const entries = await readdir(parent, { withFileTypes: true });
  const out = new Map();
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const packageRoot = path.join(parent, entry.name);
    const manifestPath = path.join(packageRoot, 'package.json');
    if (!await exists(manifestPath)) continue;
    let manifest;
    try { manifest = await readJson(manifestPath); } catch { continue; }
    const name = String(manifest?.name || '').trim();
    if (!name || (name !== 'tiinex-vscode' && !name.startsWith('@tiinex/') && !name.startsWith('tiinex-'))) continue;
    out.set(name, { name, root: packageRoot, manifest });
  }
  return out;
}

function declaredDependencyNames(manifest = {}) {
  return [...new Set([
    ...Object.keys(manifest.dependencies || {}),
    ...Object.keys(manifest.optionalDependencies || {})
  ])].sort();
}
function isTiinexPackageName(name = '') {
  const value = String(name || '').trim();
  return value.startsWith('@tiinex/') || value.startsWith('tiinex-');
}

async function dependencyPlan() {
  const manifest = await readJson(path.join(root, 'package.json'));
  const siblings = await siblingPackages();
  const queue = declaredDependencyNames(manifest).filter(isTiinexPackageName);
  const graph = new Map();
  while (queue.length) {
    const name = queue.shift();
    if (graph.has(name)) continue;
    const local = siblings.get(name) || null;
    graph.set(name, { name, root: local ? relativeRoot(local.root) : '' });
    if (local) for (const child of declaredDependencyNames(local.manifest).filter(isTiinexPackageName)) if (!graph.has(child)) queue.push(child);
  }
  const content = [...siblings.values()]
    .filter((item) => item.name !== manifest.name && item.manifest?.tiinex?.contentSource && typeof item.manifest.tiinex.contentSource === 'object')
    .sort((a, b) => a.name.localeCompare(b.name));
  return {
    packages: [...graph.values()].sort((a, b) => a.name.localeCompare(b.name)),
    contentPackages: content.map((item) => ({ name: item.name, root: relativeRoot(item.root) }))
  };
}

function relativeRoot(value) {
  const relative = path.relative(root, value).replace(/\\/g, '/');
  return relative || '.';
}
function localSpec(record) { return `file:${record.root}`; }
function latestSpec(record) { return `${record.name}@${record.version || 'latest'}`; }

async function installSpecs(specs, preferOnline = false) {
  const unique = [...new Set(specs.filter(Boolean))];
  if (!unique.length) return;
  await npm(['install', '--no-save', '--package-lock=false', '--install-links', ...(preferOnline ? ['--prefer-online'] : []), ...unique]);
}

async function uninstallPackages(names) {
  const unique = [...new Set(names.map((item) => String(item || '').trim()).filter(Boolean))];
  if (!unique.length) return;
  await npm(['uninstall', '--no-save', '--package-lock=false', ...unique]);
}

async function installLatestComposition(current, availability = null) {
  const content = availability || await latestContentAvailability(current.contentPackages || [], current.packages || []);
  await uninstallPackages(content.unavailable.map(item => item.name));
  // Resolve the registry tag once, install the exact versions in one transaction,
  // then prove the installed composition. No preliminary install of stale pins.
  await installSpecs(content.published.map(latestSpec), true);
  await recordLatestInstallation(current, content.published);
  console.log(`Latest packages installed: ${content.published.map(item => `${item.name}@${item.version}`).join(', ') || '(none)'}`);
  if (content.unavailable.length) console.log(`Unpublished optional content sources omitted: ${content.unavailable.map((item) => item.name).join(', ')}`);
  return content;
}
async function recordLatestInstallation(current, expected) {
  if (dryRun) return save(current);
  const physicalRoot = await realpath(root);
  const installedPackages = [];
  for (const item of expected) {
    const directory = path.join(physicalRoot, 'node_modules', ...item.name.split('/'));
    const installed = await readJson(path.join(directory, 'package.json'));
    if (path.relative(directory, await realpath(directory)) || installed.name !== item.name || installed.version !== item.version) {
      throw new Error(`tiinex.core-mode.latest-install-unqualified:${item.name}: expected ${item.version}; installed ${installed.version || 'unknown'}`);
    }
    installedPackages.push({ name: installed.name, version: installed.version, sourceCommit: installed.tiinexRelease?.sourceCommit || installed.gitHead || '' });
  }
  const core = installedPackages.find(item => item.name === '@tiinex/core');
  if (!core) throw new Error('tiinex.core-mode.latest-core-required');
  const result = await save({ ...current, installedCoreVersion: core.version, installedPackages });
  console.log(JSON.stringify({ mode: current.mode, installedPackages }, null, 2));
  return result;
}
async function installForMode(current) {
  if (current.mode === 'all-latest') { await installLatestComposition(current); return; }
  if (current.mode === 'core-latest') {
    await installLatestComposition(current, await latestContentAvailability([], [{ name: '@tiinex/core' }])); return;
  }
  await npm(['install']);
  if (current.mode === 'local') {
    await npm(['pack', '--dry-run', current.coreRoot || '../core']);
    await installSpecs([`file:${current.coreRoot || '../core'}`]);
    return;
  }
  if (current.mode === 'all-local') {
    await installSpecs([...current.packages, ...current.contentPackages].map(localSpec));
  }
}

async function switchCoreLocal() {
  const next = await save({ mode: 'local', coreRoot: '../core' });
  await npm(['pack', '--dry-run', next.coreRoot]);
  await installSpecs([`file:${next.coreRoot}`]);
  console.log('Tiinex Core mode: local');
}
async function switchCorePublished() {
  const next = normalizeState({ mode: 'core-latest', coreRoot: '../core' });
  await installLatestComposition(next, await latestContentAvailability([], [{ name: '@tiinex/core' }]));
  console.log('Tiinex Core mode: core-latest (development)');
}
async function switchAll(mode) {
  const previous = await state();
  const plan = await dependencyPlan();
  if (mode === 'all-latest') {
    const byName = new Map([...previous.contentPackages, ...plan.contentPackages].map((item) => [item.name, item]));
    plan.contentPackages = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
  }
  if (mode === 'all-local') {
    const missing = plan.packages.filter((item) => !item.root).map((item) => item.name);
    if (missing.length) throw new Error(`Tiinex local dependencies missing sibling checkout: ${missing.join(', ')}`);
  }
  const availability = mode === 'all-latest' ? await latestContentAvailability(plan.contentPackages, plan.packages) : null;
  const next = normalizeState({ mode, coreRoot: plan.packages.find((item) => item.name === '@tiinex/core')?.root || '../core', ...plan });
  if (mode === 'all-local') {
    await npm(['install']);
    await installSpecs([...next.packages, ...next.contentPackages].map(localSpec));
    await save(next);
  } else await installLatestComposition(next, availability);
  console.log(`Tiinex dependency mode: ${mode}`);
  console.log(`Packages: ${next.packages.map((item) => item.name).join(', ') || '(none)'}`);
  console.log(`${mode === 'all-latest' ? 'Registered content sources' : 'Content sources'}: ${next.contentPackages.map((item) => item.name).join(', ') || '(none)'}`);
}

if (requested === 'local') await switchCoreLocal();
else if (requested === 'published' || requested === 'latest') await switchCorePublished();
else if (requested === 'all-local') await switchAll('all-local');
else if (requested === 'all-latest') await switchAll('all-latest');
else if (requested === 'install') { const current = await state(); await installForMode(current); console.log(`Tiinex dependency mode preserved: ${current.mode}`); }
else if (requested === 'status') console.log(JSON.stringify(await state(), null, 2));
else throw new Error(`Unknown mode: ${requested}`);
