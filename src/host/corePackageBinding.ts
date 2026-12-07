import path from 'node:path';
import { readFile, access, stat, realpath } from 'node:fs/promises';


export interface CorePackageBindingOptions { purpose?: 'host-operation' | 'package-qualification' }

interface CoreDependencyModeState { mode: 'local' | 'published' | 'latest-development'; coreRoot?: string; installedCoreVersion?: string }
async function dependencyMode(extensionPath: string): Promise<{ checkoutRoot: string; state: CoreDependencyModeState | null }> {
  let checkoutRoot: string;
  try { checkoutRoot = await realpath(extensionPath); } catch { checkoutRoot = path.resolve(extensionPath); }
  try {
    const raw = JSON.parse(await readFile(path.join(checkoutRoot, '.vscode', 'link', 'dependency-mode.json'), 'utf8'));
    const rawMode = String(raw?.mode || '').trim().toLowerCase();
    const mode: CoreDependencyModeState['mode'] | '' = rawMode === 'local' || rawMode === 'all-local'
      ? 'local'
      : rawMode === 'all-latest' || rawMode === 'core-latest'
        ? 'latest-development'
        : rawMode === 'published' ? 'published' : '';
    if (mode) return { checkoutRoot, state: { mode, coreRoot: String(raw?.coreRoot || '../core'), installedCoreVersion: String(raw?.installedCoreVersion || '') } as CoreDependencyModeState };
  } catch { /* legacy checkout without explicit mode */ }
  return { checkoutRoot, state: null };
}
async function qualifyExplicitLocalCore(checkoutRoot: string, state: CoreDependencyModeState, declaredRange: string, lockedVersion: string): Promise<CorePackageBinding> {
  const root = path.resolve(checkoutRoot, state.coreRoot || '../core');
  const packageJsonPath = path.join(root,'package.json');
  const manifest = JSON.parse(await readFile(packageJsonPath,'utf8'));
  if (manifest?.name !== '@tiinex/core') throw new Error('tiinex.core-mode.local.package-name-mismatch');
  const version = String(manifest.version || '').trim();
  if (!version) throw new Error('tiinex.core-mode.local.package-version-missing');
  const entrypoint = path.join(root,'tools','tiinex-portable.mjs'); await access(entrypoint);
  return { root, entrypoint, packageJsonPath, declaredRange, lockedVersion, version, bindingMode:'sibling-source' };
}

export interface CorePackageBinding {
  root: string;
  entrypoint: string;
  packageJsonPath: string;
  declaredRange: string;
  lockedVersion: string;
  version: string;
  bindingMode: 'sibling-source' | 'installed-package' | 'installed-development' | 'installed-runtime-drift';
}

async function hasGitMetadata(target: string): Promise<boolean> {
  try {
    const info = await stat(path.join(target, '.git'));
    return info.isDirectory() || info.isFile();
  } catch { return false; }
}

async function qualifySiblingCoreSource(
  extensionPath: string,
  declaredRange: string,
  lockedVersion: string,
  installedVersion: string
): Promise<CorePackageBinding | null> {
  // VS Code development installs this checkout through a junction under
  // ~/.vscode/extensions. Resolve that host path back to the real checkout
  // before looking for the ordinary sibling `../core` repository. This keeps
  // Local mode stable across Extension Host restarts.
  let checkoutRoot: string;
  try { checkoutRoot = await realpath(extensionPath); }
  catch { checkoutRoot = path.resolve(extensionPath); }
  if (!await hasGitMetadata(checkoutRoot)) return null;

  const root = path.resolve(checkoutRoot, '..', 'core');
  if (!await hasGitMetadata(root)) return null;
  const packageJsonPath = path.join(root, 'package.json');
  let corePackage: any;
  try { corePackage = JSON.parse(await readFile(packageJsonPath, 'utf8')); }
  catch { return null; }
  if (corePackage?.name !== '@tiinex/core') return null;
  const version = String(corePackage.version || '').trim();
  if (!version || version !== installedVersion) return null;
  const entrypoint = path.join(root, 'tools', 'tiinex-portable.mjs');
  await access(entrypoint);
  return { root, entrypoint, packageJsonPath, declaredRange, lockedVersion, version, bindingMode: 'sibling-source' };
}

/** Shared packaging/runtime check. Published/install layouts qualify the exact
 * declaration + lock + installed package tuple. Local Tiinex linked-checkout
 * development may instead bind directly to the sibling Core source checkout;
 * that is still one Core implementation, not extension-owned semantics.
 */
async function qualifyExactCore(extensionPath: string): Promise<CorePackageBinding> {
  const name = '@tiinex/core';
  const manifest = JSON.parse(await readFile(path.join(extensionPath, 'package.json'), 'utf8'));
  const declaredRange = String(manifest.dependencies?.[name] || '').trim();
  if (!declaredRange) throw new Error('tiinex.core-package.dependency-missing');
  const mode = await dependencyMode(extensionPath);
  const latestDevelopment = mode.state?.mode === 'latest-development';
  const recordedLatestVersion = latestDevelopment ? mode.state?.installedCoreVersion || '' : '';

  // Explicit development selections are not release candidates. A Merge of
  // reviewed dependency declarations must not invalidate an independently
  // selected local source or the exact recorded Latest installation. The
  // published and legacy-unselected paths still require the release tuple.
  if (mode.state?.mode === 'local') return qualifyExplicitLocalCore(mode.checkoutRoot, mode.state, declaredRange, '');
  let lockedVersion = '';
  if (!recordedLatestVersion) {
    let lock: any;
    try { lock = JSON.parse(await readFile(path.join(extensionPath, 'package-lock.json'), 'utf8')); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw new Error('tiinex.core-package.lockfile-missing');
      throw error;
    }
    const lockedDeclaration = String(lock?.packages?.['']?.dependencies?.[name] || '').trim();
    if (lockedDeclaration !== declaredRange) throw new Error('tiinex.core-package.lockfile-declaration-mismatch');
    const record = lock?.packages?.[`node_modules/${name}`];
    lockedVersion = String(record?.version || '').trim();
    if (!lockedVersion || record?.link === true) throw new Error('tiinex.core-package.locked-version-missing');
  }

  const installed = await readInstalledCore(extensionPath);
  const { root, entrypoint, packageJsonPath, version } = installed;
  const expectedVersion = recordedLatestVersion || lockedVersion;
  if (version !== expectedVersion) {
    if (mode.state?.mode === 'published' || latestDevelopment) throw new Error(`tiinex.core-package.version-mismatch:${version || 'unknown'}:${expectedVersion}`);
    const sibling = await qualifySiblingCoreSource(extensionPath, declaredRange, lockedVersion, version);
    if (sibling) return sibling;
    throw new Error(`tiinex.core-package.version-mismatch:${version || 'unknown'}:${lockedVersion}`);
  }
  return { root, entrypoint, packageJsonPath, declaredRange, lockedVersion, version, bindingMode: latestDevelopment ? 'installed-development' : 'installed-package' };
}

/** The executable must actually belong to the resolved Core package. This
 * check is shared by ordinary host execution and strict package qualification.
 * Version/lock equality is not used as a substitute for package identity.
 */
async function readInstalledCore(extensionPath: string): Promise<Pick<CorePackageBinding, 'root' | 'entrypoint' | 'packageJsonPath' | 'version'>> {
  const name = '@tiinex/core';
  let packageJsonPath: string;
  let entrypoint: string;
  try {
    packageJsonPath = await realpath(require.resolve(`${name}/package.json`, { paths: [extensionPath] }));
    entrypoint = await realpath(require.resolve(`${name}/portable-entry`, { paths: [extensionPath] }));
  } catch (error) {
    throw new Error(`tiinex.core-package.unavailable:${error instanceof Error ? error.message : String(error)}`);
  }
  const corePackage = JSON.parse(await readFile(packageJsonPath, 'utf8'));
  if (corePackage.name !== name) throw new Error('tiinex.core-package.name-mismatch');
  const version = String(corePackage.version || '').trim();
  if (!version) throw new Error('tiinex.core-package.version-missing');
  const root = path.dirname(packageJsonPath);
  // Resolve only the actual direct installation (which may be a deliberately
  // installed link). Do not silently use an ancestor's node_modules or an
  // arbitrary open Workspace, even when its version happens to match.
  let directRoot: string;
  try { directRoot = await realpath(path.join(extensionPath, 'node_modules', '@tiinex', 'core')); }
  catch { throw new Error('tiinex.core-package.direct-installation-missing'); }
  if (path.relative(directRoot, root) !== '') throw new Error('tiinex.core-package.installed-root-mismatch');
  const relative = path.relative(root, entrypoint);
  if (!relative || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) throw new Error('tiinex.core-package.entrypoint-outside-package');
  if (!(await stat(entrypoint)).isFile()) throw new Error('tiinex.core-package.entrypoint-not-file');
  await access(entrypoint);
  return { root, entrypoint, packageJsonPath, version };
}

/** Package qualification and ordinary runtime selection have different
 * contracts. For host operations, use the actual direct installation (or
 * explicitly selected Local source) regardless of transient release metadata.
 * This also applies to the installed Marketplace host: its operation must not
 * need a release-ready working tree. A version match alone proves neither
 * compatibility nor integrity; the called Core operation still has to qualify.
 * Do not install dependencies, mutate the lockfile or infer a sibling source
 * from version equality. Packaging callers retain the strict default path.
 */
export async function qualifyInstalledCore(extensionPath: string, options: CorePackageBindingOptions = {}): Promise<CorePackageBinding> {
  if (options.purpose !== 'host-operation') return qualifyExactCore(extensionPath);

  const mode = await dependencyMode(extensionPath);
  const manifest = JSON.parse(await readFile(path.join(mode.checkoutRoot, 'package.json'), 'utf8'));
  const declaredRange = String(manifest.dependencies?.['@tiinex/core'] || '').trim();
  if (!declaredRange) throw new Error('tiinex.core-package.dependency-missing');
  if (mode.state?.mode === 'local') return qualifyExplicitLocalCore(mode.checkoutRoot, mode.state, declaredRange, '');
  const installed = await readInstalledCore(mode.checkoutRoot);

  // Read release metadata only to describe the actual binding. Never fabricate
  // an exact lock or use a stale selection receipt to reject an installed
  // executable. An absent, invalid or transitioning lock remains a release
  // blocker on the separate package-qualification path.
  let lockedVersion = '';
  let exactLock = false;
  try {
    const lock = JSON.parse(await readFile(path.join(mode.checkoutRoot, 'package-lock.json'), 'utf8'));
    const record = lock?.packages?.['node_modules/@tiinex/core'];
    lockedVersion = String(record?.version || '').trim();
    exactLock = record?.link !== true && lockedVersion === installed.version &&
      String(lock?.packages?.['']?.dependencies?.['@tiinex/core'] || '').trim() === declaredRange;
  } catch { /* release metadata unavailable, runtime package already identified */ }
  return { ...installed, declaredRange, lockedVersion,
    bindingMode: mode.state?.mode === 'latest-development' ? 'installed-development' : exactLock ? 'installed-package' : 'installed-runtime-drift' };
}
