import { lstat, readFile, realpath } from 'node:fs/promises';
import path from 'node:path';

// The extension is a consumer of published content packages, not their owner.
// This packer supports declared, dependency-free content packages. Do not silently
// omit an additional production dependency or discover arbitrary sibling repos.
// Host distribution contract, not a catalog of semantic Entry definitions.
// A published extension must be useful outside the Tiinex source checkout.
export const REQUIRED_RELEASE_PACKAGES = Object.freeze(['@tiinex/core', '@tiinex/native', '@tiinex/interop-openai']);

export function qualifyReleaseComposition(manifest) {
  for (const name of REQUIRED_RELEASE_PACKAGES) {
    if (!manifest.dependencies?.[name]) throw new Error(`tiinex.vsix.content.required-dependency-missing:${name}`);
  }
}

export function qualifyReleaseContentLock(manifest, lock, name) {
  const declared = manifest.dependencies?.[name];
  const entry = lock.packages?.[`node_modules/${name}`];
  if (!/^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/.test(declared || '') || /^999\./.test(declared))
    throw new Error(`tiinex.vsix.content.exact-version-required:${name}`);
  if (lock.packages?.['']?.dependencies?.[name] !== declared || entry?.version !== declared || entry?.link || !/^https:\/\//.test(entry?.resolved || '') || !/^sha512-[A-Za-z0-9+/=]+$/.test(entry?.integrity || '') || Buffer.from(String(entry?.integrity || '').slice(7), 'base64').length !== 64)
    throw new Error(`tiinex.vsix.content.lock-mismatch:${name}`);
  return declared;
}

export async function resolveContentPackages(root, manifest, lock, release) {
  if (release) qualifyReleaseComposition(manifest);
  const packages = [];
  for (const name of Object.keys(manifest.dependencies || {}).sort()) {
    if (name === '@tiinex/core') continue;
    if (!/^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/.test(name)) throw new Error(`tiinex.vsix.content.name-invalid:${name}`);
    const directory = path.join(root, 'node_modules', ...name.split('/'));
    if (release) {
      qualifyReleaseContentLock(manifest, lock, name);
      if ((await lstat(directory)).isSymbolicLink() || await realpath(directory) !== path.join(await realpath(root), 'node_modules', ...name.split('/')))
        throw new Error(`tiinex.vsix.content.link-not-published:${name}`);
    }
    const installed = JSON.parse(await readFile(path.join(directory, 'package.json'), 'utf8'));
    const content = installed.tiinex?.contentSource;
    if (installed.name !== name || !content || typeof content !== 'object' || Array.isArray(content))
      throw new Error(`tiinex.vsix.content.not-declared-content-source:${name}`);
    if (release && installed.version !== manifest.dependencies[name]) throw new Error(`tiinex.vsix.content.installed-version-mismatch:${name}`);
    if (Object.keys(installed.dependencies || {}).length || Object.keys(installed.optionalDependencies || {}).length || Object.keys(installed.peerDependencies || {}).length)
      throw new Error(`tiinex.vsix.content.transitive-dependencies-require-review:${name}`);
    packages.push({ name, root: directory, version: installed.version });
  }
  return packages;
}
