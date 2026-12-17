export type LatestToIncomingPolicy = 'never' | 'always' | 'operator-handoff';

/** Existing user settings remain meaningful after the boolean-to-enum change. */
export function latestToIncomingPolicy(value: unknown): LatestToIncomingPolicy {
  if (value === true || value === 'always') return 'always';
  if (value === 'operator-handoff') return 'operator-handoff';
  return 'never';
}

/** Auto-moving a carrier is stronger than offering a label-matched preview.
 * Require a qualified route's actual To endpoint, never a participant, From,
 * arbitrary mention or a same-named unrelated role. Unknown/manual labels do
 * not establish this identity. No landing/acceptance follows from this match. */
export function hasQualifiedOperatorHandoff(orientation: any, operator: { state: string; recipientTargets: readonly string[] }): boolean {
  if (orientation?.status !== 'ready' || operator.state !== 'resolved') return false;
  const targets = new Set(operator.recipientTargets);
  return (orientation.routes || []).some((route: any) => {
    if (route.state !== 'qualified' || route.requiredClosure?.state !== 'qualified') return false;
    const ancestors = new Set(route.endpointRolePointers || []);
    return (orientation.endpointRoles || []).some((endpoint: any) => {
      if (!ancestors.has(endpoint.pointerPath) || endpoint.endpointParty !== 'to' || endpoint.resolution?.state !== 'qualified') return false;
      if (endpoint.targetCarrierKind !== 'workspace-archive-entry') return false;
      const workspace = String(endpoint.targetWorkspaceId || '');
      const inner = String(endpoint.targetInnerPath || '');
      return Boolean(workspace && inner && targets.has(`${workspace}::${inner}`));
    });
  });
}
