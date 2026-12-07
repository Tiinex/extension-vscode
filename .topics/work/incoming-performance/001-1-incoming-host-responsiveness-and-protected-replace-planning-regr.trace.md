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
  - Created At: 2026-12-07 23:20:26
  - Authors: Anchor (ChatGPT)
  - Summary: Incoming host responsiveness and protected Replace planning regression
  - Status: ready/local

---

# Incoming host responsiveness and protected Replace planning regression

## Supported Claim Or Question
- Supported Claim Or Question: Can the host respond before expensive qualification, eliminate repeated runtime startup and avoid inapplicable Merge proofs, while maintaining source and mutation safeguards?
- Evidence Role: Source inspection, local Core measurements, host bridge and regression tests; not end-to-end Windows acceptance.

## Provenance
- Known Source: Operator reported Discovery/Qualifying and Replace taking around one minute and 10–15 seconds before visible progress. Supplied Sim Block Tower carrier SHA-256 23541df66dc393302d2b9d8599a56dbd43a9f27365d965f3a098851c28286cab; complete predecessor SHA-256 074d32e6aa42e73e893693ddd4a0997f0617ccd0d9576b54f1c0bbf1af9cb4cf. Source: src/tiinex/bootstrap.ts, src/packageBuilder.ts, src/operatorTrees.ts, src/incomingApply.ts, src/core/incomingMerge.ts and test/run.mjs. Core measured exact operation costs separately in its performance work area.
- Preservation Basis: Implementation, test source and compact local verification; preserve existing release versions and prior Runtime Independence evidence. No external project material retained.
- Provenance Limits: Linux Node 22.16.0 and local tarball-installed fixtures; no Windows extension GUI, registry download, full VS Code SDK typecheck or official VSIX manufacture.

## Evidence Material
- runtime-and-progress
  - Material: Previously incoming mapping started one Core process per open root and apply prepared another runtime. Host now requests ordered independent scoped receipts from one Core initialization, validates each returned identity and receipt, rejects malformed/ambiguous results, and retains bounded per-root legacy fallback if an older Core returns ordinary combined projection. Share the selected runtime in each operation but requalify current local roots; dispose only owned runtime. Single-flight review verifies carrier source under visible progress before awaiting work. Apply progress starts before runtime preparation. Preview subprocess concurrency bounded.
  - Material Kind: Source correction and executable bridge regression.
  - Description: Local measured 17-root mapping 7248 to 1413 ms, one sample each; per-root results equal. No stale mapping becomes mutation authority. Older runtime fallback may still be slower. GUI first-paint not measured.
- replace-planning
  - Material: preparePlan previously ran exact Git incoming commit comparison and file-union merge analysis even for Replace. Now compute Merge proof only for actual Merge or dirty same-branch Replace where Stage=no allows Preserve + Merge. An absent proof cannot authorize preservation. For a merge proof, hash snapshot bytes only after a resolved Git commit tree has the same path membership; require exact hash equality as before. Keep local candidate and repository identity checks, pre-operation ignored paths, branch confirmation, dirty-resolution checks, mutation preconditions, carrier SHA recheck, actual Replace collision checks and execution/staging policy. Record phase progress and timings (runtime, root mapping, comparison, snapshot, local qualification, protected paths, merge eligibility, mutation precondition, apply and stage).
  - Material Kind: Source correction, strategy matrix regression and source boundary checks.
  - Description: Removes work not consumed by a clean or otherwise non-preserving Replace. Actual Merge and eligible preservation still require proof. No measured total Replace time; local protected-tree scans and older embedded qualification remain potential costs.
- verification
  - Material: All source TypeScript transpiled without syntactic diagnostics; strict targeted noEmit typecheck of bootstrap bridge passed. 194/194 bridge cases plus two later integration cases passed via local npm tarball installed Core/Native/Interop fixture (after correcting one stale source assertion to require explicit host-operation binding). 23/23 Marketplace task and release independence tests passed against locally packed source. Incoming SHA requalification, Replace picker, Native Agent Discovery and Role Sync regression scripts passed.
  - Material Kind: Local executable verification.
  - Description: No SDK-wide typecheck, Windows GUI test or actual registry-backed VSIX qualification. No skipped existing tests in the executed suites.

## Preservation And Fidelity
- Preservation State: Host correction retained with Unreleased note; no manifest/lock version bump, remote mutation or release. Prior runtime independence and exact source guard unchanged.
- Fidelity Notes: Keep honest phase progress distinct from measured elapsed time and actual completion. CPU and per-root measurements are Core-only; avoid promise that older embedded runtime or Windows disk operations gain equal speed.
- Known Losses: No exact user's Windows host timings, profiler for full Replace mutation, SDK-wide typecheck or installed Marketplace release acceptance.

## Interpretation Limits
- Does Not Prove: Full GUI operation duration, arbitrary old-Core compatibility, or complete elimination of the reported minute-long delays.
- Must Not Be Treated As: Permission to weaken protected-path checks, byte integrity, Git preconditions or publication policy, or to silently replace a user's actual runtime.
- Not Yet Used As: final Windows or Marketplace acceptance; normal operation can provide new phase timings if remaining latency is observed, without an extra mandatory test batch.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-improve-incoming-qualification-and-replace-responsiveness.trace.md](001-improve-incoming-qualification-and-replace-responsiveness.trace.md)
  - Value: DnDSKCuJIDupCQ_eAEiPo3A67BxK_JO-QWzeoyDmyzA

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: obHZjKrQbJgUbmFNvIeBxi7JD71svJeCNm8n5hCofQw