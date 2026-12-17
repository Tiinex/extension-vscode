/** Picker affordance only. Core still qualifies exact assignment at rendering. */
export function roleAllowsAssignment(candidate: { assignmentQualification?: string; assignmentModes?: readonly string[] }, mode: 'explicit-session' | 'explicit-participation'): boolean {
  // Compatibility with older installed Core projections; never infer authority.
  if (candidate.assignmentQualification === undefined) return true;
  return candidate.assignmentQualification === 'qualified' && candidate.assignmentModes?.includes(mode) === true;
}
