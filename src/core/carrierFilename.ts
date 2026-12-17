/** A transport label, never a path or semantic Handoff/lineage declaration. */
export function checkedCarrierFilename(value: string): string {
  const name = String(value || '');
  if (!name || name !== name.trim() || !name.endsWith('.handoff-package.zip') ||
      /[<>:"/\\|?*\x00-\x1f\x7f]/.test(name) || /[. ]$/.test(name) ||
      /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name) ||
      Buffer.byteLength(name, 'utf8') > 255) {
    throw new Error('tiinex.package-builder.carrier-filename-invalid');
  }
  return name;
}

/** Browser/Explorer download aliases are presentation, never carrier authority.
 * Accept both Windows `...handoff-package (2).zip` and the older host's
 * `... (2).handoff-package.zip` form. Keep physical source paths unchanged. */
export function carrierDownloadName(filename: string): { canonical: string; revision: number } | null {
  const match = /^(.*?)(?: \(([1-9]\d*)\))?\.handoff-package(?: \(([1-9]\d*)\))?\.zip$/i.exec(filename);
  if (!match || !match[1] || (match[2] && match[3])) return null;
  const revision = Number(match[2] || match[3] || 0);
  if (!Number.isSafeInteger(revision)) return null;
  return {canonical: `${match[1]}.handoff-package.zip`, revision};
}

/** Select the highest download revision for each complete canonical name,
 * independently of timestamps or route labels. Apply before view suppression
 * so closing/opening the winner cannot reveal an older duplicate. */
export function newestCarrierDownloads<T extends { filename: string; mtimeMs: number }>(items: readonly T[]): T[] {
  const groups = new Map<string, { item: T; revision: number }>();
  for (const item of items) {
    const identity = carrierDownloadName(item.filename);
    if (!identity) continue;
    const key = identity.canonical.toLowerCase();
    const prior = groups.get(key);
    if (!prior || identity.revision > prior.revision ||
        (identity.revision === prior.revision && (item.mtimeMs > prior.item.mtimeMs ||
          (item.mtimeMs === prior.item.mtimeMs && item.filename.localeCompare(prior.item.filename) < 0)))) {
      groups.set(key, { item, revision: identity.revision });
    }
  }
  return [...groups.values()].map(({item}) => item);
}

/** Presentation only; this deliberately does not resolve or validate lineage. */
export function packageDisplayName(filename: string, hideSuffix: boolean): string {
  const canonical = carrierDownloadName(filename)?.canonical || filename;
  return hideSuffix ? canonical.replace(/\.handoff-package\.zip$/i, '') : canonical;
}

function displayDimension(filename: string): { prefix: string; major: number; dimension: string } | null {
  if (!carrierDownloadName(filename)) return null;
  return displayStemDimension(packageDisplayName(filename, true));
}

function displayStemDimension(stem: string): { prefix: string; major: number; dimension: string } | null {
  const name = stem.trim();
  // The first three-digit component starts the carrier dimension. Any
  // subsequent non-numeric components are route labels, not ancestry.
  const match = name.match(/^(.+?)-(\d{3}(?:-[1-9]\d*)*)(?:-[a-z][a-z0-9-]*)?$/i);
  if (!match || Number(match[2].split('-')[0]) === 0) return null;
  return { prefix: match[1].toLowerCase(), major: Number(match[2].split('-')[0]), dimension: match[2] };
}

/** Keep terminal branches of the latest visible Major per prefix. Unknown
 * names and equal dimensions remain visible; only the list is filtered. */
export function latestPackageNames(filenames: readonly string[]): Set<string> {
  return latestDisplayNames(filenames, displayDimension);
}

function latestDisplayNames(names: readonly string[], parse: (name: string) => ReturnType<typeof displayStemDimension>): Set<string> {
  const parsed = names.map(filename => ({ filename, identity: parse(filename) }));
  const latest = new Map<string, number>();
  const parents = new Map<string, Set<string>>();
  for (const { identity } of parsed) {
    if (!identity) continue;
    latest.set(identity.prefix, Math.max(latest.get(identity.prefix) || 0, identity.major));
    const dimensions = parents.get(identity.prefix) || new Set<string>();
    const parts = identity.dimension.split('-');
    for (let count = 1; count < parts.length; count++) dimensions.add(parts.slice(0, count).join('-'));
    parents.set(identity.prefix, dimensions);
  }
  return new Set(parsed.filter(({ identity }) => !identity ||
    (identity.major === latest.get(identity.prefix) && !parents.get(identity.prefix)?.has(identity.dimension)))
    .map(({ filename }) => filename));
}

/** Workspace display filters do not collapse alternate directory/ZIP sources
 * with equal dimensions or change their actual paths. */
export function workspaceDisplayName(name: string, kind: 'directory' | 'archive', hideSuffix: boolean): string {
  return kind === 'archive' && hideSuffix ? name.replace(/(?:\.workspace)?\.zip(?:\.docx)?$/i, '') : name;
}

export function latestWorkspaceCandidates<T extends { name: string; kind: 'directory' | 'archive' }>(items: readonly T[]): T[] {
  const stem = (item: T) => workspaceDisplayName(item.name, item.kind, true);
  const latest = latestDisplayNames(items.map(stem), displayStemDimension);
  return items.filter(item => latest.has(stem(item)));
}

/** Incoming presentation only; never infers semantic ancestry. */
export function sameCarrierPrefix(left: string, right: string): boolean {
  const a = displayDimension(left), b = displayDimension(right);
  return Boolean(a && b && a.prefix === b.prefix);
}
