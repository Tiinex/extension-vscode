import { IndexedArtifact, leafArtifacts, normalizePath } from './artifactTree';
import { markdownLinkTargets, resolveArtifactReference } from './artifactNavigation';

function preservedMaterial(markdown: string): string {
  let fence = '', inside = false;
  const lines: string[] = [];
  for (const line of markdown.split(/\r?\n/)) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = '';
      continue;
    }
    if (marker) { fence = marker[1]; continue; }
    if (/^##\s+Preserved Material\s*$/.test(line)) { inside = true; continue; }
    if (inside && /^#{1,2}\s+/.test(line)) break;
    if (inside) lines.push(line);
  }
  return lines.join('\n');
}

const conversation = (item: IndexedArtifact) => normalizePath(item.path).startsWith('.topics/conversations/');
export function conversationLeaves(artifacts: IndexedArtifact[]): IndexedArtifact[] {
  return leafArtifacts(artifacts.filter(conversation));
}
/** Follow only the declared local Parent chain. A package reference on the
 * nearest node wins; sibling branches and directory timestamps are irrelevant.
 * Multiple candidates on one node are deliberately returned for explicit choice. */
export function nearestConversationCarrier(artifacts: IndexedArtifact[], leaf: IndexedArtifact): string[] {
  const byPath = new Map(artifacts.filter(conversation).map(item => [normalizePath(item.path), item]));
  const seen = new Set<string>();
  let current: IndexedArtifact | undefined = byPath.get(normalizePath(leaf.path));
  while (current) {
    const p = normalizePath(current.path);
    if (seen.has(p)) throw new Error('tiinex.conversation.parent-cycle');
    seen.add(p);
    // Capture preservation links, not arbitrary package mentions in message prose.
    const body = preservedMaterial(current.markdown);
    const paths = [...new Set(markdownLinkTargets(body).map(link => resolveArtifactReference(current!.workspaceId,p,link.target)).filter(link => link.kind === 'relative' && /\.handoff-package\.zip(?:\.docx)?$/i.test(link.path || '')).map(link => link.path!))];
    if (paths.length) return paths;
    if (!current.parentTarget) return [];
    const parent = resolveArtifactReference(current.workspaceId,p,current.parentTarget);
    if (parent.kind !== 'relative' || !parent.path || !parent.path.startsWith('.topics/conversations/')) return [];
    current = byPath.get(parent.path);
    if (!current) throw new Error('tiinex.conversation.parent-unavailable');
  }
  return [];
}
