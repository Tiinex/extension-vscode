// The official vsce archive must carry the same runtime and operator assets as
// the internally qualified archive. README/manifest metadata may be transformed
// by vsce; runtime bytes, lockfile, skills and media may not.
const protectedPath = (name) => name === 'extension/package-lock.json' || /^extension\/(?:dist|node_modules|skills|media)\//.test(name);
export function qualifyMarketplaceContents(expected, actual) {
  const map = new Map(actual);
  const reference = new Map(expected);
  for (const required of ['extension/package.json', 'extension/package-lock.json', 'extension/dist/extension.js', 'extension.vsixmanifest', '[Content_Types].xml']) {
    if (!reference.has(required) || !map.has(required)) throw new Error(`tiinex.vsix.marketplace.required-file-missing:${required}`);
  }
  // vsce deliberately canonicalizes these two root Markdown filenames to lowercase.
  for (const name of ['readme.md', 'changelog.md']) {
    const has = (entries) => [...entries.keys()].some(key => key.toLowerCase() === `extension/${name}`);
    if (!has(reference) || !has(map)) throw new Error(`tiinex.vsix.marketplace.required-file-missing:extension/${name}`);
  }
  for (const [name, bytes] of reference) {
    if (protectedPath(name) && (!map.has(name) || !bytes.equals(map.get(name)))) throw new Error(`tiinex.vsix.marketplace.runtime-file-mismatch:${name}`);
  }
  for (const name of map.keys()) {
    if (protectedPath(name) && !reference.has(name)) throw new Error(`tiinex.vsix.marketplace.unexpected-runtime-file:${name}`);
    if (/^extension\/(?:\.topics|\.vscode|\.git|\.github|src|test|scripts|dist-audit|\.old|\.site-publish)\//i.test(name) || /^extension\/[^/]+\.(?:zip|vsix|log)$/i.test(name)) throw new Error(`tiinex.vsix.marketplace.development-file:${name}`);
  }
  const a = JSON.parse(reference.get('extension/package.json').toString('utf8'));
  const b = JSON.parse(map.get('extension/package.json').toString('utf8'));
  for (const key of ['name', 'publisher', 'version', 'main', 'dependencies', 'engines', 'capabilities', 'contributes']) {
    // vsce may reorder keys. Compare semantic JSON, not representation.
    if (canonical(a[key]) !== canonical(b[key])) throw new Error(`tiinex.vsix.marketplace.manifest-mismatch:${key}`);
  }
  return { status: 'ready', runtimeFiles: [...reference.keys()].filter(protectedPath).length };
}
function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
}
