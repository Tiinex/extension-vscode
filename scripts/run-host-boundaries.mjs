import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const extensionRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const explicit = String(process.env.TIINEX_TEST_CORE_ROOT || '').trim();
const installed = explicit || path.dirname(require.resolve('@tiinex/core/package.json'));
// Match the source integration's existing sibling-checkout defaults.
const nativeRoot = process.env.TIINEX_RELEASE_CHECK === '1' ? path.join(extensionRoot,'node_modules','@tiinex','native') : path.resolve(process.env.TIINEX_TEST_NATIVE_ROOT || path.join(extensionRoot, '..', 'native'));
const docsRoot = path.resolve(process.env.TIINEX_TEST_DOCS_ROOT || path.join(extensionRoot, '..', 'docs'));
const testFile = path.join(extensionRoot, 'test/lineageMaintenance.integration.cjs');
const testBootstrap = path.join(extensionRoot, 'test/portableRuntime.bootstrap.mjs');
const child = spawnSync(process.execPath, ['--import', pathToFileURL(testBootstrap).href, testFile], {
  stdio: 'inherit', env: { ...process.env, TIINEX_TEST_CORE_ROOT: installed, TIINEX_TEST_NATIVE_ROOT: nativeRoot, TIINEX_TEST_DOCS_ROOT: docsRoot }
});
if (child.error) throw child.error;
process.exitCode = child.status ?? 1;
