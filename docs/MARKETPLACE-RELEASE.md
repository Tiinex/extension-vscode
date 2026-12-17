# VS Code Marketplace release contract

This document describes the release boundary for `tiinex-vscode`. It does not contain publisher credentials and it is not a substitute for Marketplace identity configuration.

## Local release gate

Before the local release gate, publish the reviewed Core revision through its own npm workflow. Publish the reviewed Native and Interop OpenAI revisions through their own npm workflows if they are not yet published. Check the actual release receipts. The sibling `core`, `native` and `interop-openai` repositories must have their reviewed source committed; this is a source-to-publication acceptance boundary, not a local link mode.

### Repeatable manual Marketplace build

Commit and push your reviewed extension changes on `master` to `origin/master` first. Publish any changed sibling dependencies through their normal npm workflows. Optional authored user-facing notes belong under `## Unreleased`; the release task will promote them and add factual dependency/build notes. No manual version bump, metadata commit, or second task invocation is needed on the normal path.

Run **Tasks: Run Task → Tiinex: Build Marketplace VSIX (manual upload)**. The equivalent terminal command is `npm run marketplace:prepare`. Starting from a clean synchronized revision, it selects exact published dependencies through the existing selector, increments the patch version from the committed manifest, synchronizes both lock version fields, prepares the changelog and creates **one local release commit** containing only `CHANGELOG.md`, `package.json` and `package-lock.json`. It uses a scoped partial commit rather than a separate staging interval, to avoid triggering ordinary post-stage automation before qualification. The reviewed source itself is not automatically committed or pushed by this task. It runs `release:check` and `test:transition-roundtrip`, builds with official `@vscode/vsce`, then verifies the actual official VSIX. Only after all gates pass does it perform a normal fast-forward push of that exact commit to `origin/master` and verify the remote ref. The official archive is staged outside the checkout and exposed at `../tiinex-marketplace-<version>.vsix` only after successful verification and confirmed push. Prior versioned outputs are preserved; an occupied target for the newly selected version blocks rather than overwrites. No tags, force push or Marketplace upload are performed. The terminal prints the full path, source commit, version, SHA-256 and confirmed push status.

A failed test, package verification or push retains the identifiable local release commit without promoting an output; rerun the same task after correcting the actual blocker. It resumes the same version if that exact release commit is the sole commit ahead of its unchanged remote parent, with exactly the three release metadata files changed, a matching task-generated Git blob identity marker in its commit message, and the selected dependencies still identical. The origin must have one push destination, and its reviewed ref must agree with the fetch ref. A new task after a successfully pushed release increments the patch version again. An unexpected dirty tree, dependency drift on retry, concurrent remote revision, Git hook rejection, occupied target or live/unverifiable task mutex is a real blocker, not automatic permission to overwrite, amend or discard operator work. If interrupted before the release commit, inspect any generated metadata left behind; the task does not guess whether dirty bytes belong to it or to the operator. The repository-local `tiinex-marketplace-prepare.lock` records a process owner. A retry automatically recovers a dead-owner or legacy empty lock after checking for surviving release workers. A live owner, unrecognized lock contents or unavailable process inspection blocks recovery with an explanation. No lock is stolen based on age. If recovery is blocked, stop the relevant tasks and verify the actual process state before manually removing the lock. Dirty release metadata and the existing commit-resume rules are unchanged. Local version progression does not prove Marketplace availability; retain the reviewed version history and verify the version is unused before manual upload. Installed-extension acceptance and manual upload via Marketplace publisher management remain separate.

### Individual commands (diagnostics)

From the extension checkout with Node.js 22.14+:

```bash
npm run release:dependencies
npm run release:check
npm run test:transition-roundtrip
```

`release:dependencies` qualifies each declared first-party production dependency against real registry metadata for the exact reviewed sibling Git revision. It resolves both package files in isolation before updating them with exact versions and registry integrity, performs a clean install, and selects published mode. Review and commit the resulting dependency delta before releasing. If the registry is stale, a source commit is uncommitted, or a development placeholder is published, the command blocks rather than substituting local bytes or guessing a new pin. Do not use `all-local` or `all-latest` mode to qualify a release. Ordinary host runtime selection is independent of the release tuple: use the actual direct installed Core package (including a Marketplace layout with transitioning lock metadata), or the explicitly selected Local source. The release manifest, lock and recorded Latest version are not operational compatibility gates. An installation or lock mismatch is not release-qualified; release packaging still requires the exact published tuple and all existing integrity/ABI gates. Missing packages, wrong package identity, entrypoints outside the resolved direct package and invalid operation receipts remain blockers. No host operation implicitly installs dependencies or substitutes an open sibling Core checkout on version equality. Incoming carriers use the bootstrap coordinates qualified by host Core, then reorient with their own verified runtime. A version difference alone is not a carrier integrity failure. When manufacturing a carrier containing a selected Core Workspace, exact runtime/source representation alignment still applies, even if the extension is running another published Core.

`release:check` runs the static metadata/lock audit, verifies the clean registry-backed installation and its Core ABI, runs the validation suite without local dependency substitutions or ambient content overrides, and finally runs `vsix:release` against the actual installed published composition. The separate transition-roundtrip uses the qualified local Core/Native/Docs fixtures. A development fixture pass does not establish registry-package compatibility.

`vsix:release` now also exercises a truly isolated extracted-package first-use: Core binding, read-only agent ABI, initialization of a disposable local Workspace, pointerless manufacture, reorientation from the generated carrier's own bootstrap, and byte-identical recovery of the original work file and Workspace record. In a project with no provider Workspace, Explore must expose the qualified ChatGPT Web Target from the installed content source, render exact Core transport text, and preserve the same Target identity in the manufactured carrier’s independent bootstrap. There are no sibling-source or test-content environment overrides in this probe. It does not replace the human installed VS Code acceptance.

The package manifest also exposes `vscode:prepublish` so an official `vsce package` / `vsce publish` run runs the static audit and the strict release build before official packaging. Do not bypass this hook.

## Release candidate rules

A Marketplace candidate must:

1. Be built from the exact Git revision being released.
2. Have a version that has not already been published.
3. Pass `npm run release:check` from a clean dependency install.
   The gate includes `test:authoring-boundaries` (separate Evidence Material entries, transition source snapshot, Core-backed asset/lineage integration).
4. Before packaging, confirm the **resolved published** `@tiinex/core` executable supports `inspect-agent-capabilities` and the packaged tool/skill contribution paths exist. A local sibling Core source that supports the operation does not prove the installed npm dependency does. Run the explicit local `npm run test:transition-roundtrip` with qualified Core/Native/Docs fixture roots; this is not a substitute for Windows UI acceptance.
5. Package with the official VS Code Extension Manager (`@vscode/vsce`) in the release workflow. The public repository uses `master`; use `vsce package --githubBranch master` (or the exact release ref as the content/image base), not the implicit `main` branch. The generated internal `dist/*.vsix` is excluded from official package contents. `package-lock.json` must be explicitly re-included in `.vscodeignore` because vsce otherwise excludes it and the exact package/release audit requires it. After official packaging, verify the **actual official output** against the strict internal archive produced by prepublish, including the exact runtime, content packages, lockfile, compiled files, skill and media bytes:

   ```bash
   npx @vscode/vsce package --githubBranch master --out ../tiinex-marketplace-<version>.vsix
   npm run marketplace:verify -- ../tiinex-marketplace-<version>.vsix
   ```

   Replace `<version>` with the reviewed release version. The verifier also repeats the isolated first-use probe against the official archive. A passing internal VSIX alone is not the final artifact gate.
6. Publish the same qualified revision; do not rebuild from a different branch or working tree after qualification.
7. Preserve `@tiinex/core` as the semantic authority. Marketplace packaging must not introduce VS Code-only copies of Core qualification, allocation, route, participant, or render semantics.
8. Keep extension `src`, tests, `.topics`, local development state, and `dist-audit` out of the shipped Marketplace payload. Bundled `@tiinex/core` runtime files must match Core's own npm package file projection exactly. The release composition must include the exact published first-party Native and Interop OpenAI content dependencies; the internal packer carries explicitly declared, dependency-free content packages using their own npm pack projections. An unreviewed transitive production dependency is not silently discarded.

## Automated publishing identity

Do not commit publisher credentials to this repository.

Microsoft is retiring global Azure DevOps Personal Access Tokens for Marketplace publishing on 1 December 2026. The automated release workflow should therefore use Microsoft Entra ID / workload identity rather than establishing a new long-lived PAT contract.

The identity setup is intentionally outside this repository until the publisher-side service identity is provisioned. Once it exists, the workflow should consume short-lived identity from the CI environment and call the official `vsce` publisher path.

## Suggested automation shape

```text
version/tag selected
        ↓
clean checkout
        ↓
npm ci
        ↓
npm run release:check
        ↓
official vsce package --githubBranch master
        ↓
npm run marketplace:verify -- <official VSIX>
        ↓
record VSIX SHA-256 + manifest/version
        ↓
Entra/workload identity
        ↓
official vsce publish --oidc --packagePath <qualified VSIX>
        ↓
verify Marketplace version
```

For GitHub Actions, configure the publisher's Trusted Publishing policy for the exact repository, workflow and (if used) environment, and grant the publish job `contents: read` and `id-token: write`. A first manual upload of the **verified official VSIX** through Marketplace publisher management is also possible; no credential is stored in the repository. Do not publish the internal smoke or strict comparison archive.

The publish job should be protected by the repository's release environment / approval policy rather than by an interactive local secret.

## Marketplace presentation

The Marketplace page is driven from the root `README.md`. It presents the five current views, real development screenshots under `media/`, first-run and receive walkthroughs, safety boundaries, and explicit MVP limitations. The linked operator reference is current user guidance; historical development notes are not setup instructions. Review every screenshot for disclosure before publication. Do not ship an earlier prepared VSIX after changing documentation; commit and push the revised source, then run the ordinary task for the next patch and qualify the new exact archive. The manifest carries:

- Tiinex publisher identity (`tiinex`).
- repository, homepage, issue tracker, searchable keywords, category, and Free pricing.
- a 256×256 PNG Marketplace icon.
- Tiinex gallery banner styling.
- explicit Workspace Trust and virtual Workspace capability declarations.

`CHANGELOG.md`, `SUPPORT.md`, `LICENSE`, and `NOTICE` are kept at the root for Marketplace presentation and support.

## Distinguish a development smoke VSIX from Marketplace release

`npm run vsix` builds the locally qualified development/smoke artifact. It can bundle an un-published sibling Core development version such as `999.0.0`; smoke ZIP contents prove **packaging only**, not Marketplace readiness.

For a release candidate, the exact published `@tiinex/core` package must be installed under a clean dependency-backed build and must match the literal dependency declared in `package.json`, the lock root, the locked version and the installed version. Run `npm run vsix:release`, which sets `TIINEX_VSIX_RELEASE=1` and fails closed for sibling-source modes, placeholder versions or non-exact dependency tuples. A failed release attempt clears the old VSIX before binding qualification to prevent accidental shipment of a stale archive.

The extracted VSIX integration test must run the bundled Core's `inspect-agent-capabilities` operation, verify `project-agent-role-sync` is present and non-executable, and inspect all declared skill paths physically inside the ZIP. Do not reuse a source-only Core test receipt for release qualification.

## Final human gate (not a debugging session)

Before the candidate is handed to Sigma, preserve clean install/TypeScript/VSIX receipts, Core/Native test receipts, bootstrap cold-grounding and the exact package fingerprint. In an isolated installed extension, without sibling checkouts, development links or content environment overrides, initialize a new local folder and pack a small pointerless Workspace carrier, then independently orient the actual result. The public runtime must contain or explicitly resolve its necessary qualified schema content; a missing content source is a first-use release blocker, not a reason to waive the gate. Run automated positive and negative transaction tests on disposable Workspaces. A single bounded Sigma Handoff should contain the final user acceptance steps and explicit PASS/BLOCK conditions; it must not require debugging or reconstructing hidden conversation history.

The explicit `scripts/package-vsix.mjs` packer must include all declared skill files (and their local supporting files), not merely the contribution metadata in `package.json`. Check the generated archive entry `extension/skills/tiinex-discovery/SKILL.md`. A no-typecheck/transpile smoke VSIX is not sufficient for publish readiness.
