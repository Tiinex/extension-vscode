# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-07 23:20:25
  - Trace: [001-improve-incoming-qualification-and-replace-responsiveness.trace.md](001-improve-incoming-qualification-and-replace-responsiveness.trace.md)
  - Origin:
    - [relative](001-improve-incoming-qualification-and-replace-responsiveness.trace.md)
- Current
  - Current Schema: [tiinex.evidence.v1](https://github.com/Tiinex/docs/blob/9ef3c2caed38152b1948c93cb45c985786660d91/.topics/.schemas/core/evidence/tiinex.evidence.v1.schema.md)
  - Created At: 2026-12-08 00:12:17
  - Authors: Anchor (ChatGPT)
  - Summary: Deferred Merge proof and bounded Incoming file analysis regression
  - Status: ready/local

---

# Deferred Merge proof and bounded Incoming file analysis regression

## Supported Claim Or Question
- Supported Claim Or Question: Can dirty Replace avoid speculative Merge analysis until requested, while reducing the cost of actual file analysis without weakening source, Git or protected-path qualification?
- Evidence Role: Exact predecessor source comparison, local Git/filesystem execution, paired benchmark and bridge regressions; not full Windows or Marketplace acceptance.

## Provenance
- Known Source: Operator reported improved performance but a remaining slow `Analyzing merge eligibility` phase during Replace on 8 December 2026. Predecessor full carrier SHA-256 ff37013ede0b1d97745b877be9aa09a18a46acacb57b17984099f12ed0e65090. Sim Block Tower source material SHA-256 23541df66dc393302d2b9d8599a56dbd43a9f27365d965f3a098851c28286cab (prior performance evidence); local extracted snapshot used as a temporary test fixture. Implementation in src/incomingApply.ts and src/core/incomingMerge.ts, regressions in test/run.mjs and test/incomingApplyPerformance.behavior.cjs.
- Preservation Basis: Exact source and executable regressions remain in owning VSCode Workspace. Compact measured results and conditions below; no external project files, temporary Git repositories or raw test data retained.
- Provenance Limits: Linux Node 22.16.0, local filesystem. Core candidate receipt and operator picker stubbed for isolated host measurements; real Git, filesystem, overlap analysis and planner. No independent Windows host trace or elapsed end-to-end Replace measurement.

## Evidence Material
- deferred-proof
  - Material: Old dirty same-branch Replace with Stage=no precomputed exact Git commit and file-union eligibility before showing Stash/Commit/Discard. New Replace leaves proof false and offers explicitly conditional Check Preserve + Merge instead when eligible. Only selecting that option runs the fresh proof; failure returns to a picker without that option, cancellation leaves files untouched, state drift aborts. Actual Merge still computes proof. Dirty preservation requires Stage=no, compatible branch, exact non-overlapping changes and stable reviewed local state; repeat the protected-path and mutation checks at execution, including fresh file-safe merge analysis before writes. Do not retain a speculative merge plan when continuing Replace. Keep pre-operation ignored paths across landing, source SHA verification and requalification. No additional confirmation for ordinary Replace.
  - Material Kind: Source correction and real local Git behavioral regression.
  - Description: Tested normal dirty Replace skips Merge eligibility, Stage=yes cannot request Preserve + Merge, safe optional Merge keeps unrelated dirty file, unsafe overlap fails and can cancel, actual Merge analyzes, changed mutation precondition rejects, actual Replace stashes dirty material and keeps ignored content, symlink/junction and Git metadata. Read-only UI/qualification stubs in isolated fixture, not actual GUI.
- indexed-file-analysis
  - Material: Replace repeated pairwise path-prefix scans with exact/ancestor sets in file union and host collision checks (slash-delimited, case-sensitive semantics unchanged). Deduplicate resolved commit IDs before reading tree; still require exact candidate membership and hashes. Accumulate inventory and sort once, bounded read-only lstat per directory (16), refresh directory type before descent; actual mutation inventories remain fresh. Limit parallel SHA-256 overlap comparisons to four file pairs; native hash, stream large files rather than read all large buffers in parallel. Actual Merge may reuse the immediately preceding planning inventory; deferred alternative inventories fresh after choice. No persistent integrity cache or concurrent mutation. Differential overlap/union test with 100 generated subsets and existing structural cases; exact full analysis equality with predecessor on fixture.
  - Material Kind: Deterministic path/index optimization and regression.
  - Description: Prior path scans were quadratic in large inventories. No claim of filesystem atomicity under concurrent third-party writers, no changes to case handling or symlink authority, no relaxation of carrier checks.
- measured-local-cost
  - Material: Paired alternating three runs per variant, Node 22.16/Linux, 2690 incoming files including one new synthetic file, one unrelated untracked local file, real initialized Git repository. Inventory ms old [108.21,88.09,118.34], new [89.68,87.77,103.66]; median 108.21 to 89.68. Complete fileMergeAnalysis ms old [1340.15,1122.99,1075.88], new [763.56,706.56,611.63]; median 1122.99 to 706.56 with exact equal result. Dirty Replace planner ms old [1347.64,1386.32,1388.40], new [230.45,181.75,218.56]; median 1386.32 to 218.56 (6.34x), equivalent actual Replace strategy, dirty resolution, ignored paths, precondition and branch decision. Core candidate qualification and human picker delay stubbed, no actual file mutation timing. Synthetic union 2690 paths old [237.15,238.15,224.82], new [3.80,2.86,2.66] ms, median 237.15 to 2.86; 10000 paths old [1356.56,1277.35,1391.53], new [11.71,11.45,10.47] ms, median 1356.56 to 11.45; equality verified. Larger 30000-path benchmark did not complete before tool timeout; no result asserted. These timings were captured before final equivalent filter-expression adjustment and stronger preserve-state/fallback guard; normal Replace measurement paths are substantively unchanged.
  - Material Kind: Local comparative benchmark, completed sample records only.
  - Description: Faster isolated planning and actual file analysis are measured; neither absolute GUI timing nor savings on every machine are established. Other expensive operations may remain: repeated per-Workspace Core frontier comparisons on multi-Workspace preview, large archive reads and full Replace backup/write. Keep separate for future profiling rather than alter mutation semantics without a measured need.
- technical-verification
  - Material: All source TypeScript transpiled without syntactic diagnostics, strict noEmit check of indexed union and bounded map modules passed. Full bridge suite 195/195 and two supplementary integration cases, 23/23 release regressions, standalone Incoming SHA and Replace picker tests, actual Git planner and mutation tests passed. First bridge run exposed stale textual .git exclusion assertion (equivalent implementation adjusted), second run used incorrectly labeled local fixture package metadata; test-only installed version overrides aligned to the declared lock as installed-source fixture script does; no shipped package/lock changes and final suite passed. No tests disabled. Preserve prior Core and Native snapshots, CI corrections and bootstrap runtime composition unchanged; no release or remote mutation.
  - Material Kind: Executed local verification.
  - Description: Full SDK-wide typecheck, Windows extension host acceptance and registry-backed VSIX not executed. No newly established remote CI success.

## Preservation And Fidelity
- Preservation State: Host correction, changelog note and this qualified evidence under existing Incoming performance Task. Original inputs remain unchanged. Preserve complete multi-Workspace carrier convention.
- Fidelity Notes: Keep isolated benchmark medians separate from full Replace time, and speculative Merge choice separate from proof. No claims of completed 30000-path benchmark, Windows latency reduction, or unobserved runtime release.
- Known Losses: No exact Windows phase timestamps, full GPU/UI/extension-host profiling, source repository mutation under real operator worktree, remote publication or actual registry dependency acceptance.

## Interpretation Limits
- Does Not Prove: Full GUI speedup of 6.34x or that all remaining latency is eliminated, exhaustive mutation-race protection or performance at arbitrary scales.
- Must Not Be Treated As: Permission to skip mandatory Core/carrier/Git qualification, infer that Preserve is safe without proof, use stale inventory as mutation authority or overwrite ignored and symlink material.
- Not Yet Used As: final Windows or Marketplace acceptance; normal use may inform follow-on profiling without mandatory operator test batches.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-improve-incoming-qualification-and-replace-responsiveness.trace.md](001-improve-incoming-qualification-and-replace-responsiveness.trace.md)
  - Value: DnDSKCuJIDupCQ_eAEiPo3A67BxK_JO-QWzeoyDmyzA

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: mkIxzOrRIZqs4NAGpXS3wh6FJEYJHKQ7U21AipSOjGs