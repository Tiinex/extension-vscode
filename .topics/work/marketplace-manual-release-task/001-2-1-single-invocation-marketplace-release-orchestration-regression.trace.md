# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-08 01:35:25
  - Trace: [001-2-automate-task-owned-marketplace-release-metadata-and-delivery.trace.md](001-2-automate-task-owned-marketplace-release-metadata-and-delivery.trace.md)
  - Origin:
    - [relative](001-2-automate-task-owned-marketplace-release-metadata-and-delivery.trace.md)
- Current
  - Current Schema: [tiinex.evidence.v1](https://github.com/Tiinex/docs/blob/9ef3c2caed38152b1948c93cb45c985786660d91/.topics/.schemas/core/evidence/tiinex.evidence.v1.schema.md)
  - Created At: 2026-12-08 01:36:26
  - Authors: Anchor (ChatGPT)
  - Summary: Single-invocation Marketplace release orchestration regression
  - Status: ready/local

---

# Single-invocation Marketplace release orchestration regression

## Supported Claim Or Question
- Supported Claim Or Question: Can the existing manual Marketplace build task own the routine metadata changes it generates, including patch progression, dependency pins, Changelog promotion, one commit and confirmed push, while preserving all qualification and operator-work boundaries?
- Evidence Role: Exact supplied snapshot inspection and executed local orchestration/real Git regression, not live registry-backed VSIX qualification or Marketplace acceptance.

## Provenance
- Known Source: Operator's 8 December 2026 screenshots showed `output-exists` for version 0.1.13 and `review-required:after-dependency-selection` at 0.1.14 after published Core 0.65.0, Native 0.4.0, Interop OpenAI 0.25.0 selection. Supplied complete carrier SHA-256 84f489e8f9a1ba4bb60b91a68b5672ee823f34dc1bb975be9e544dc8b7d7d18d, qualified 17 Workspaces. Exact vscode source has the two explicit stops and an intentional Changelog review stop; manifest and lock already 0.1.14. Source correction in scripts/prepare-marketplace-release.mjs, tests in test/marketplaceReleaseTask.regression.mjs, current contract in docs/MARKETPLACE-RELEASE.md.
- Preservation Basis: Exact source and executable regressions accompany this compact evidence; screenshots are described rather than copied. Prior Task/Evidence preserved as historical policy; new child Task expressly supersedes its manual metadata-only handling on operator instruction.
- Provenance Limits: Linux Node 22.16.0 and Git 2.47.3. Real temporary local repositories and bare remotes, npm/vsce stages injected rather than fetching or installing published packages. No external repository, actual VSIX upload, Windows UI or Marketplace version availability verified.

## Evidence Material
- normal-path
  - Material: Same task label and npm script, starting on clean synchronized master/origin/master. Existing strict release dependency selector selects real exact registry pins; task chooses next stable patch, sets manifest version, lock version and root package version, promotes meaningful Unreleased notes and adds actual dependency changes (or factual source-revision build note when no notes or pin changes). Preserve past Changelog sections and previous VSIX files. Scope commit to three metadata paths via Git partial commit, no independent staging interval, verify exact committed blob IDs, parent, paths and task marker. Full existing release:check, test:transition-roundtrip, official vsce packaging with master, marketplace:verify retained. Normal fast-forward push of exact release commit only after gates, confirmed remote ref, then no-clobber local VSIX promotion. No Marketplace upload, no tags, no force push.
  - Material Kind: Source correction and real local Git success regression.
  - Description: Tested simultaneous version, Changelog and dependency changes, correct clean revision and remote ref, one metadata commit, previous output retained and subsequent successful release increments again. No manual metadata checkpoint in normal workflow. Actual supplied version/pins intentionally unchanged in carrier; next patch selected by user's task.
- failure-and-retry
  - Material: Clean repo and synchronized reviewed branch required. Guard exact parent, one ahead commit, patch progression, metadata path set and commit marker derived from parent/version/blob identities to resume pending local release. Reselect dependencies and require no drift on retry. Remote URL/ref checked before and after qualification, multiple push destinations rejected, no push until all validation passes. Verify expected metadata and reject unrelated staged, unstaged, untracked or unpushed changes; no auto-stage-all. Mutex blocks concurrent tasks. No output exposed on gate failure; previous or concurrent output preserved. Git hook failure does not leave a separate staged release. Local commit remains on failed tests or push; retries reuse its version and exact identity when qualified.
  - Material Kind: Real Git temporary remote and injected gate failure tests.
  - Description: No automatic cleanup of ambiguous dirty edits on failure before metadata commit, no rewrite of a pending commit whose dependency selection has changed, no recovery from forced process termination without inspecting the lock. A new task after push succeeded but output promotion failed may advance patch again; no version reuse or overwrite. A local patch version is not proof of actual Marketplace availability. No claim of atomicity against arbitrary concurrent writers or remote administrators.
- executed-verification
  - Material: `node --test test/marketplaceReleaseTask.regression.mjs`: 28 tests, 28 pass, 0 fail, 0 skipped. Real Git commits and push to isolated local bare repositories; npm stages injected. `node scripts/release-check.mjs`: ready, zero errors and warnings. `node test/vsixReleaseBoundary.regression.mjs`: five PASS checks, including exact registry dependency source and lock policy, archive content/ABI boundary and Windows-safe launch argument construction. `node --check scripts/prepare-marketplace-release.mjs`: success. No changes to host TypeScript or Core/Native implementation.
  - Material Kind: Executed targeted local tests and audit.
  - Description: Existing strict gates retained, not replaced by the orchestration tests. Full registry-backed release, hosted CI and Windows task/installed UI acceptance not executed. No production commits, pushes or version bump performed in this session.

## Preservation And Fidelity
- Preservation State: Source, tests, docs, task description and Unreleased note in vscode Workspace plus Task and Evidence. Other Workspaces remain exact prior snapshots. Original input remains immutable.
- Fidelity Notes: Keep task-generated metadata commit and production release authority separate. A failed gate retains a local candidate, not qualified output. No automatic push of ordinary reviewed source by this task.
- Known Losses: No full Windows run, actual registry-backed official output, real GitHub credentials/branch protection acceptance, or Marketplace catalog verification.

## Interpretation Limits
- Does Not Prove: actual next release can pass all registry/Windows/UI conditions, or a particular extension version has never been published.
- Must Not Be Treated As: a request to bypass tests, push unrelated work, automatically upload or amend a remote commit.
- Not Yet Used As: final Marketplace acceptance; normal maintainer task execution remains the production qualification boundary.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-2-automate-task-owned-marketplace-release-metadata-and-delivery.trace.md](001-2-automate-task-owned-marketplace-release-metadata-and-delivery.trace.md)
  - Value: ETVVusWH7Zkbkxd1uL54infDfE8VbNAjsbiw_KbIXgw

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: fyMkcYZWx8GLQcvnWkOcaZEmjkV_cset_z05CPZQM5k