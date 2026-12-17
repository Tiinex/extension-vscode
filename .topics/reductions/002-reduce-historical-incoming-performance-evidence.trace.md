# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-07 23:20:25
  - Trace: [001-improve-incoming-qualification-and-replace-responsiveness.trace.md](../work/incoming-performance/001-improve-incoming-qualification-and-replace-responsiveness.trace.md)
  - Origin:
    - [relative](../work/incoming-performance/001-improve-incoming-qualification-and-replace-responsiveness.trace.md)
- Current
  - Current Schema: [tiinex.reduction.v1](https://github.com/Tiinex/docs/blob/34c90267cda510ee74c24970167a36453278e490/.topics/.schemas/reduction/tiinex.reduction.v1.schema.md)
  - Created At: 2026-12-17 20:44:49
  - Authors: Anchor
  - Why: Retire superseded execution history after the published release candidate checkpoint
  - Summary: Reduce historical Incoming performance evidence
  - Status: ready/local

---

# Reduce historical Incoming performance evidence

## Source Context

- carrier-only
  - Source: `tiinex-core-003.handoff-package.zip::vscode::.topics/work/incoming-performance/001-1-incoming-host-responsiveness-and-protected-replace-planning-regr.trace.md`
    - sha256: `ab254f51f9b0fd90337dd79aef8e94c06cab86f1a6c9eb7502a64d697ae0c9fd`
  - Source: `tiinex-core-003.handoff-package.zip::vscode::.topics/work/incoming-performance/001-2-deferred-merge-proof-and-bounded-incoming-file-analysis-regressi.trace.md`
    - sha256: `cd38d111a0924ca13792e01a6b97317e1ff057a6ff58e450afe221ce513a8a67`
  - Source: `tiinex-core-003.handoff-package.zip::vscode::.topics/work/incoming-performance/001-3-pre-release-incoming-discovery-and-replacement-review.trace.md`
    - sha256: `04a1302742df4ae69a74dd9d70e5526aee0c7f758c62fdf5f1bcc3e97ba79398`

## Carry-Forward State

The surviving Incoming performance Task remains the historical Parent and the current release Task continues to reference it. Preserve the actual implementation and executable tests: source qualification and progress feedback, bounded independent root batches for presentation only, exact on-disk source SHA-256 immediately before writes, deferred Merge proof only when needed, unique rollback backup directories, and protected paths including ignored files/symlinks. Earlier local benchmarks found archive reading and comparison faster (17-root comparison median 6.568 to 3.197 s); actual 2690-file Replace median increased from 2.064 to 2.452 s in one three-pair test. Do not conflate discovery gains with mutation or Windows latency. Real local Git mutation, stale input and rollback protections were tested; bridge 197/197 and release regressions 23/23 in prior candidate. Latest 003 release chain, current Windows observations and final official VSIX/registry acceptance remain intact. No new performance claim or automatic cache authority.

### Reduced Leaves / Expansion Boundary

- **001-1-incoming-host-responsiveness-and-protected-replace-planning-regr.trace.md**
  - Leaf: [leaf](tiinex-core-003.handoff-package.zip::vscode::.topics/work/incoming-performance/001-1-incoming-host-responsiveness-and-protected-replace-planning-regr.trace.md)
  - Collapse To: [historical endpoint](tiinex-core-003.handoff-package.zip::vscode::.topics/work/incoming-performance/001-improve-incoming-qualification-and-replace-responsiveness.trace.md)
  - Disposition: retired
  - Why: historical execution detail superseded by the maintained implementation and retained current work; exact source remains recoverable.
- **001-2-deferred-merge-proof-and-bounded-incoming-file-analysis-regressi.trace.md**
  - Leaf: [leaf](tiinex-core-003.handoff-package.zip::vscode::.topics/work/incoming-performance/001-2-deferred-merge-proof-and-bounded-incoming-file-analysis-regressi.trace.md)
  - Collapse To: [historical endpoint](tiinex-core-003.handoff-package.zip::vscode::.topics/work/incoming-performance/001-improve-incoming-qualification-and-replace-responsiveness.trace.md)
  - Disposition: retired
  - Why: historical execution detail superseded by the maintained implementation and retained current work; exact source remains recoverable.
- **001-3-pre-release-incoming-discovery-and-replacement-review.trace.md**
  - Leaf: [leaf](tiinex-core-003.handoff-package.zip::vscode::.topics/work/incoming-performance/001-3-pre-release-incoming-discovery-and-replacement-review.trace.md)
  - Collapse To: [historical endpoint](tiinex-core-003.handoff-package.zip::vscode::.topics/work/incoming-performance/001-improve-incoming-qualification-and-replace-responsiveness.trace.md)
  - Disposition: retired
  - Why: historical execution detail superseded by the maintained implementation and retained current work; exact source remains recoverable.

## Loss And Uncertainty

Historical attempts, detailed test conditions and intermediate measurements are removed from the current Workspace view. No new lifecycle acceptance, Windows/registry/hosted CI outcome or unresolved semantic question is inferred. Preserve the exact pre-delete `tiinex-core-003.handoff-package.zip` outside Git. The same removed trace bytes were independently matched to published Git blobs at the commits listed below; existing deeper historical dependencies retain their original declared recovery limits.

## Validation

Actor-reviewed after Sigma confirmed the first commit and push. Exact carrier Workspace and candidate preimages verified by the maintained reduction-preflight; destructive apply is separately conditional on eligible and exact currentness/reissue proof. Published GitHub blob SHA-1 for each trace matched the local preimage, with original declared self integrity below. The Source Context uses the exact carrier coordinates required by the local maintenance adapter, and the published immutable links also permit recovery without relying solely on this ZIP.

- [001-1-incoming-host-responsiveness-and-protected-replace-planning-regr.trace.md](https://github.com/Tiinex/extension-vscode/blob/28580bb1667e080801ae1c43837f33fa0b5a7e5d/.topics/work/incoming-performance/001-1-incoming-host-responsiveness-and-protected-replace-planning-regr.trace.md) — c14n-v2 `obHZjKrQbJgUbmFNvIeBxi7JD71svJeCNm8n5hCofQw`
- [001-2-deferred-merge-proof-and-bounded-incoming-file-analysis-regressi.trace.md](https://github.com/Tiinex/extension-vscode/blob/28580bb1667e080801ae1c43837f33fa0b5a7e5d/.topics/work/incoming-performance/001-2-deferred-merge-proof-and-bounded-incoming-file-analysis-regressi.trace.md) — c14n-v2 `mkIxzOrRIZqs4NAGpXS3wh6FJEYJHKQ7U21AipSOjGs`
- [001-3-pre-release-incoming-discovery-and-replacement-review.trace.md](https://github.com/Tiinex/extension-vscode/blob/28580bb1667e080801ae1c43837f33fa0b5a7e5d/.topics/work/incoming-performance/001-3-pre-release-incoming-discovery-and-replacement-review.trace.md) — c14n-v2 `K0xZJAzkn9-uWisGamBjLaBIYc-ve2L8mSpu3nj2nn8`

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-improve-incoming-qualification-and-replace-responsiveness.trace.md](../work/incoming-performance/001-improve-incoming-qualification-and-replace-responsiveness.trace.md)
  - Value: DnDSKCuJIDupCQ_eAEiPo3A67BxK_JO-QWzeoyDmyzA

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: ykMFUmlsncory-9ywQSUbWsLOSouBiJXgWGopbiMgQM