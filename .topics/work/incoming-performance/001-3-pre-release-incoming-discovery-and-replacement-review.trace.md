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
  - Created At: 2026-12-08 00:38:54
  - Authors: Anchor (ChatGPT)
  - Summary: Pre-release Incoming discovery and replacement review
  - Status: ready/local

---

# Pre-release Incoming discovery and replacement review

## Supported Claim Or Question
- Supported Claim Or Question: Can repeated archive reading and Workspace comparison be reduced, while preserving full path deltas, per-workspace mutation qualification and reliable Replace recovery boundaries?
- Evidence Role: Measured local before/after operations, correctness findings and executed regression, not Windows acceptance.

## Provenance
- Known Source: Exact complete predecessor SHA-256 ecd7946c2ab6233fdf958d11733357411ff26a97c9c454739f7466d21929fd37; supplied Sim Block Tower carrier SHA-256 23541df66dc393302d2b9d8599a56dbd43a9f27365d965f3a098851c28286cab; source and tests in this Workspace. Linux Node 22.16.0 with installed local candidate Core fixture. 17 carried local roots and temporary changed Business root; separate real Git Replace fixture with 2690 incoming files.
- Preservation Basis: Source and executable regressions accompany compact timing and behavior observations. No original project files, raw logs or private material carried.
- Provenance Limits: Small local sample; actual Replace benchmark uses real disk/Git mutation with stubbed Core candidate/UI, not full UI flow. No full VS Code SDK or installed Windows acceptance.

## Evidence Material
- archive-and-batch
  - Material: src/host/zip.ts optionally uses native CRC32 with portable fallback. Three alternating archive read samples predecessor 601.95,536.94,621.79 ms, candidate 31.18,84.00,129.87 ms; index carrier predecessor 457.60,391.51,301.78 ms, candidate 146.02,152.26,123.31 ms. Exact bytes and index results equal; corrupted ZIP rejected. preparePackageRuntime reuses one carrier buffer for descriptor and payload lookup. compareIncomingWorkspaceToLocalBatch requests full Core receipts with max eight roots; ambiguous bindings, blocked or malformed batch fall back to bounded independent calls. One exact 17-root pair 6505.59 to 2874.56 ms; changed-root three-pair medians 6568.38 to 3196.79 ms, equal per-root results, all 45 changed paths present. Full individual receipt baseline, not compact truncated output.
  - Material Kind: Comparative local benchmark and executable regression.
  - Description: operatorTrees uses results only for discovery/presentation. Unknown/partial comparison is not a changed state or justification to hide paths. No persistent cache and no batch reuse as mutation authority.
- source-binding-and-recovery
  - Material: readQualifiedIncomingBytes binds one operation-local buffer to indexed exact size and SHA-256; materialized snapshots read from it; independent on-disk SHA-256 immediately before mutation remains. Same-sized changed source and missing digest fail closed. Backup directory now unique per plan via mkdtemp, rather than file count. Indexed protected-path overlap in pruning avoids quadratic scanning; incoming paths prevent pruning occupied ancestors and former directories now replaced by files. Real Git regression replaces two repositories with equal incoming file counts, including prior directory becoming regular file; preserved ignored files, symlinks, stale precondition rejection and deferred Merge tested.
  - Material Kind: Source correction and real filesystem/Git regression.
  - Description: Do not bypass backup or change protected-path semantics. The structural pruning defect was discovered while testing the new boundary.
- actual-mutation
  - Material: 2690 incoming files, 3 paired runs of actual Replace execution after planning and mutation precondition checks: predecessor 2037.14,2063.83,2106.29 ms; candidate 2609.84,2114.87,2452.42 ms. Median 2063.83 to 2452.42 ms (18.8 percent slower). Exact resulting file hashes and Git status equal; protected dist file preserved and obsolete tracked file removed.
  - Material Kind: Local actual Git/filesystem execution benchmark, not full UI operation.
  - Description: Cause not isolated, small sample and disk timing variance. Do not claim mutation speedup or net user latency from this measure. Keep backup and copy semantics, profile further before more invasive writes or skipping byte-identical files.
- validation
  - Material: Installed local Core fixture bridge suite 197/197 plus two supplemental cases passed, release regressions 23/23, focused real Git and SHA checks, all-source syntax transpile and targeted strict TypeScript for changed helper modules. Initial direct bridge run lacked initialized content fixture; subsequent installed fixture run exposed an incorrectly shaped new test callback. Corrected fixture and reran successfully without disabling tests. Core full validation 869/869 plus portable smoke/bootstrap; Native full local validation 14/14 plus pack-check.
  - Material Kind: Executed local validation.
  - Description: No official VSIX or Windows/remote CI acceptance; no release or remote mutation.

## Preservation And Fidelity
- Preservation State: Implementation, regression and measured limitations retained under existing Incoming Task. Prior deferred Merge and release independence changes remain.
- Fidelity Notes: Separate discovery speed, archive operations and mutation speed. Do not infer universal acceleration from a positive partial benchmark.
- Known Losses: No exact installed Electron/Windows timing, SDK-wide typecheck, large-memory stress or remote release qualification.

## Interpretation Limits
- Does Not Prove: All Incoming operations now faster, actual GUI latency target achieved, or mutation regression cause identified.
- Must Not Be Treated As: A mutation authority cache, relaxed integrity, a replacement for existing release qualification, or a request for manual repeated operator tests.
- Not Yet Used As: Final Windows and marketplace acceptance; future naturally observed phase timings can identify remaining costs.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-improve-incoming-qualification-and-replace-responsiveness.trace.md](001-improve-incoming-qualification-and-replace-responsiveness.trace.md)
  - Value: DnDSKCuJIDupCQ_eAEiPo3A67BxK_JO-QWzeoyDmyzA

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: K0xZJAzkn9-uWisGamBjLaBIYc-ve2L8mSpu3nj2nn8