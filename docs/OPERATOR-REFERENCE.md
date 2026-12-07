# Tiinex VS Code

Tiinex VS Code is a thin native editor host over the published, host-neutral `@tiinex/core` Tooling surface. VS Code owns editor integration, operator presentation, filesystem/Git host adapters and user confirmations; it does not define Tiinex schema meaning, Handoff semantics, Workspace authority or shared package behavior.

The 0.1.8 patch candidate addresses the missing published Interop OpenAI content dependency observed in Marketplace 0.1.7. Candidate versioning does not itself authorize publication or establish wider contract-dependent integration acceptance.

## Native operator trees

The Tiinex Activity Bar uses four native VS Code TreeViews: **Discovery**, **Incoming**, **Outgoing**, and **Transport**. The first three artifact views use one **Display Options** control instead of a row of projection buttons. The picker exposes icon + text + checked state for **Files / Logical**, **Lineage / Leaves**, and (for Discovery/Incoming) **Delta / All**. Mutation actions stay on the object they affect, and stable title actions no longer shift because a display mode changed. Tree items use native ThemeIcons throughout.

### Discovery

**Discovery** is read-only `.handoff-package.zip` discovery in one explicit operator-selected folder. Expanding a carrier browses the qualified Tiinex carrier/workspace artifacts without performing Receive or Merge. Nested package context is retained through every directory level, so `.topics` and other Tiinex descendants remain expandable instead of disappearing after the first level.

Discovery settings remain deliberately separated:

- `tiinex.discovery.folder` — explicit discovery root; blank means no scan.
- `tiinex.discovery.autoRefresh` — refresh Discovery when package files change.
- `tiinex.discovery.latestToIncoming` — independently qualify and open the newest discovered carrier in Incoming.
- `tiinex.incoming.autoShowPartyHandoff` — `yes` / `ask` / `no` preview+reveal policy for qualified Handoffs whose **To** recipient falls within the Core-projected scope of `tiinex.operator.party`.

### Incoming

**Incoming** can keep multiple qualified Handoff packages open at once. Packages are independent carrier roots rather than implicitly merged, and their order mirrors Discovery: newest package timestamp first. Opening/reopening a package does not reshuffle that time order. Each package root has an inline **Close** action.

**Merge / Replace** is available both on a package root and on each carried Workspace. Package-level use first opens a Workspace multi-select. Operator Party is a navigation/presentation preference only; Workspace Receive/Replace authority remains independently qualified by Core and explicit operator selection. Workspace-level use scopes directly to that Workspace.

Before any Merge/Replace choice, the extension asks the current shared Core `compare-source-frontiers` operation for an exact read-only byte/path comparison between the selected Incoming Workspace and its qualified Local Workspace. An `exact` Workspace is shown immediately as a green **qualified match** and its Workspace/archive rows do not offer Merge or Replace actions that cannot change state. `changed` is summarized as `+added ~changed -removed` in the plan UI, and any non-qualified comparison state fails visible instead of guessing.

The apply flow is plan-first and fail-closed:

- **Git-native Merge:** `.git` is retained. When a carried snapshot can be proven to be an exact locally available commit with a common base, Merge uses real `git merge --no-commit` semantics so unresolved paths become native Git conflicts that VS Code Source Control / Merge Editor can resolve.
- **File-safe Merge fallback:** when that exact commit/common-base proof is unavailable, Merge still performs a non-destructive union. Incoming-only regular files are added, byte-identical overlaps are retained, and local-only paths are preserved. A differing same-path regular file becomes an explicit two-sided Git unmerged entry instead of redirecting to Replace: stage 2 retains the exact local bytes and stage 3 retains the exact Incoming bytes. UTF-8 text conflicts also receive ordinary `<<<<<<< LOCAL` / `=======` / `>>>>>>> INCOMING` working-tree markers; binary/non-text conflicts keep the local working bytes untouched while the Incoming bytes remain in Git stage 3 and the qualified carrier. Structural/symlink collisions fail closed.
- A Workspace with any unresolved Merge conflict is not marked applied. Source Control is revealed for resolution, existing unmerged-index checks continue to block commit automation, and the automatic post-stage path additionally refuses staged files that still contain ordinary conflict markers. Manual Source Control commit remains the explicit operator override after review.
- **Replace remains separate:** Incoming becomes the non-ignored working-tree source only when the operator explicitly invokes Replace; Merge never falls back to or silently selects Replace. `.git`, ignored local material and protected local symlinks remain retained, and Incoming collisions with protected material block.
- `.gitignore` is evaluated from the local pre-operation state; ignored local material is not made disposable merely because Incoming contains different ignore rules.
- Dirty Git Workspaces require an explicit safe precondition. Preserve+Merge is offered only when proven non-overlapping; otherwise Stash or Commit is required. A differing branch disables Preserve, and a branch switch is separately confirmed.
- Every prompt can be escaped/cancelled. Source mutation begins only after the final **Execute Plan** confirmation.

### Outgoing

**Outgoing** is a descriptor-first package plan rather than a copied workspace tree. **New** is always visible and replacing an existing context requires confirmation. With open Incoming packages, New first shows one single-select choice: **Blank** or one of the open Incoming package roots in Incoming/Discovery time order. Blank (or no Incoming at all) asks for the lowercase Outgoing label and starts at carrier major `001`; choosing Incoming inherits that carrier's name/dimension context without an extra name prompt. Carrier continuation and major checkpoints remain delegated to shared Tooling rather than recreated in the extension.

New then opens the same **Select Workspaces** picker immediately. Blank preselects every qualified Local Workspace; choosing an Incoming package preselects every Workspace carried by that selected Incoming package. Cancelling that picker cancels the new Outgoing context rather than leaving a half-created plan.

**Select Workspaces** uses one compact multi-select ordered by source priority: a visually explicit `LOCAL · VS CODE` group first, then numbered `INCOMING 1`, `INCOMING 2`, ... groups newest to oldest. Workspace rows avoid secondary detail/subtitle lines so Local versus carried sources are recognizable mainly by group placement and native icons rather than dense text. If the same qualified Workspace is selected from more than one source, the highest-listed source wins; lower-priority duplicates are de-selected and the corrected picker is shown again so the operator explicitly confirms the effective selection. Outgoing does not merge sources. It carries exactly one selected source per Workspace.

The lineage parent is chosen only by **New**; **Select Workspaces** changes source membership only and never opens a second lineage prompt. Workspaces may still be sourced from Local or any open Incoming package independently of that parent choice. **Bump Major** is one explicit click with no throw-away Why prompt; it immediately advances the projected major in the Outgoing root and shared Tooling still owns the qualified manufacture. The Outgoing root has inline **Close**; package construction stays behind **Package** and shared Tiinex manufacture.
Before writing a carrier, Package requires shared Tooling preview/output to match the exact carrier dimension and Workspace selection. Pointerless Workspace carriers pass the visible host-projected ZIP filename into shared Tooling and verify that exact filename on preview and manufacture. Routed Handoff carrier filenames are owned by shared Core: VS Code first previews Core's exact basename, allocates any host-local collision suffix against that basename, re-previews when a suffix is needed, and requires manufacture to return the exact same Core filename. VS Code never renames or post-edits qualified carrier bytes. An existing destination ZIP is never silently replaced: byte-identical output may be reused, while a different payload at the same canonical filename fails closed and must be resolved explicitly.

Logical projection keeps **Handoff identity** bounded to the outer Handoff-package layer: only package-level Handoff route pointers become current Handoff rows, so historical Handoffs inside a repository payload are never flattened into the carrier view. A Workspace with an embedded `.workspace.zip` additionally exposes **Files** (the complete payload file tree) and **Lineage** only when the payload actually contains Tiinex artifacts. A Workspace without a payload ZIP exposes only its package-level Handoff rows; the extension does not shadow-clone a checkout just to fill the tree. Expanding a resolved Handoff shows the outer pointer that led to it as provenance.

The ordinary **Files** projection remains package-truthful. Outer pointer Markdown stays a real clickable pointer artifact; expanding a resolvable Handoff/endpoint pointer shows the exact target filename beneath it, and clicking that Markdown target opens the same source-backed artifact surface. `bootstrap.zip` is shown only when it physically exists in the carrier. Carrier timestamps use one deterministic visual format everywhere: `YYYY-MM-DD HH:mm:ss`.

### Transport

**Transport** is a host-local queue of already manufactured or discovered carrier ZIPs. It does not receive, merge, repack, rewrite, delete, deliver, or claim acceptance of those bytes. Successful **Pack** re-opens the exact finished ZIP through the package's qualified portable Core runtime and adds that immutable carrier to Transport. Discovery and Incoming package roots can likewise **Send to Transport** without changing package lineage, and a resolved Handoff row can send only that exact qualified route while retaining the same package bytes.

Every queued package is re-qualified from its actual ZIP bytes when Transport is restored or refreshed. Route-less Workspace/bootstrap carriers stay one package row. Routed carriers show one child per selected exact Core route, with recipient presentation such as **To Sigma** coming only from Core's recipient projection.

**Guided Entry** at the package level is an independent session entry, even when the carrier also contains Handoff routes. Core supplies the available What methods, optional Where targets, Primary Role and Participants; VS Code renders the choices and copies the resulting Core transport receipt. **Guided Handoff** on an existing route uses the selected Handoff Pointer for What and Who/With, and asks for the qualified receiving environment (Where). It does not choose a different Entry or change the recipient. Bootstrap-only packages also expose the appropriate generic Start transport action. Neither invocation changes the carrier or establishes new Role authority. The transport preview is a read-only document showing the Core receipt, not a savable replacement for the carrier.

Prepared state is deliberately local UX state, keyed by package SHA-256 plus exact route id (or package-only for route-less carriers). **Open Folder** reveals the exact immutable package in the native containing folder; it does not upload the file or claim clipboard file-copy success. Guided Entry or Guided Handoff copies the exact qualified transport text. **Remove** removes only the queue entry. No Transport state is embedded into the carrier or treated as semantic delivery/receipt authority.


Artifact navigation is source-backed rather than preview-cache-backed. A local artifact backed by a real Workspace file opens through its actual `file:` URI in VS Code's native Markdown editor, so ordinary relative links inherit the real repository directory. Tiinex adds only `workspace::path` document links, and those resolve through Core-qualified local Workspace roots rather than host path guessing. An unopened Discovery/Incoming artifact opens as a read-only `tiinex-material:` document backed by an immutable in-memory snapshot of the exact carrier bytes; refreshing that document does not depend on a one-entry preview cache and does not unpack or mutate the carrier.

For carried material, Tiinex resolves only exact link identities that are present in that same snapshot: ordinary relative links stay inside their current Workspace (or outer carrier scope), `workspace::path` links switch to that exact carried Workspace, and `http`/`https` links remain external. Root escapes, unsupported URI schemes and absent targets are not guessed or rewritten into nearby filenames; they fail closed. The resolver is artifact-generic and does not special-case Handoff schemas.

While Outgoing performs a long qualification/manufacture step, its root remains visible immediately with a native spinning `Loading…` state in the tree; notification/status progress is secondary rather than the only indication that Outgoing is working. Source selection itself still does not scan/copy repository contents before it needs to qualify the available Local choices.

Role/identity presentation scans every qualified local Workspace plus every open Incoming carrier and prefers the latest actual Role artifact per label. Package-carried endpoint Role pointers are only fallback presentation data when the owning Role Workspace is not otherwise present. Role text never grants authority.

## Runtime/package boundary

The historical tracked `shared-core/` snapshot and Site-coupled `sync:shared-core` path have been removed. The extension declares exact published production dependencies. The manifest and lockfile pin the reviewed production composition (historical example below; read the actual current manifests for release qualification). Ordinary host operations run the actual direct installation independently of transient manifest/lock version differences, or the explicitly selected Local source. An open sibling Core repository does not replace the installed runtime merely because versions match. The actual operation must still return its qualified result; the strict package/release audit is separate and must not accept drift.

```json
"@tiinex/core": "0.59.0",
"@tiinex/interop-openai": "0.23.0",
"@tiinex/native": "0.2.0"
```

VS Code resolves only the public `@tiinex/core/portable-entry` export (plus the public `package.json` export for actual package identity and separate release qualification). It does not import private Core source paths and does not ask Core to add new subpaths merely to reproduce the old copied tree.

Parity evidence for this migration is repository-local and mechanical: the former snapshot's 480 `runtime/src` files were byte-identical to the corresponding carried Core 0.1.1 files, its portable entrypoint was byte-identical, and both operation catalogs exposed the same 70 operations. The VSIX includes the installed `@tiinex/core` runtime and the declared Native and Interop OpenAI content packages under `extension/node_modules/@tiinex/`. Release qualification requires the actual published dependency composition and isolated first-use checks; local source-based test fixtures are not a Marketplace release.

Package generation removes any previous same-version candidate **before** runtime-dependency qualification. A failed build therefore cannot leave a stale candidate looking current. Successful manufacture prints a deterministic receipt containing candidate SHA-256 plus the Core package version, portable entrypoint, file/byte counts and a representation SHA-256.

## What remains host-local in `src/core/`

Directory names are locality, not semantic authority. The remaining modules are intentionally VS Code-owned helpers:

| Area | Responsibility |
| --- | --- |
| `artifactTree`, `findingPresentation`, `operatorError`, `operatorModel` | Native artifact-tree projection, editor/operator presentation and selection-state shaping. |
| `latestWinsQueue` | Host scheduling for stale-result suppression in diagnostics. |
| `packageArgs` | VS Code host argument shaping for the public portable Tooling entrypoint. |
| `paths`, `repositoryPath`, `stableFile` | Local filesystem/repository normalization and stable-file/session behavior. |
| `receiveUx`, `receivedHandoff` | Host-only Receive presentation/filtering plus qualified received-context bookkeeping. Role text and local folder preferences are never semantic authority. |

None of these files is treated as a reason to create a new Core export. A future move requires an independently frozen shared responsibility, not the word `core` in the local path.

## Diagnostics and Quick Fixes

Unsaved bytes are staged only in a transient host file for the lifetime of the shared `project-editor-assistance` call. Generation guards prevent stale asynchronous results from replacing newer editor state. Exact validator findings—including Core-owned per-field schema-reference debt/contradiction findings—appear in Problems/editor ranges with the severity and code projected by Core; VS Code does not infer validity from Markdown-link versus plain-id shape. Historical warning-level reference debt remains diagnostic/read-only, and Quick Fixes remain restricted to shared-qualified deterministic full-document hygiene replacement rather than host normalization of schema-reference fields.

The extension contributes no tasks or problem matchers for this path, so validation does not depend on task-driven Output/Problems pollution.

## Workspace Receive / unpacking

`Tiinex: Receive Handoff Package` first qualifies ingress with the **received package's own declared bootstrap**. Workspace inventory, repository identity and declared ref constraints then come from installed `@tiinex/core` `project-workspace-landing`; the extension does not privately reinterpret `.workspace.md` semantics.

Receive is explicitly multi-root and per-Workspace:

1. Qualified package Workspaces are compared with every Git repository visible in the current VS Code multi-root workspace.
2. An unmatched Workspace offers **Add Repository** or **Skip Workspace**. Add opens a folder picker at the immediate parent shared by the largest number of current repositories, verifies the chosen Git repository against the qualified Workspace origin through shared Tooling, then adds it through `workspace.updateWorkspaceFolders`. A saved `.code-workspace` is therefore updated by VS Code's native workspace writer (portable relative folder paths where VS Code can relativize them).
3. A declared branch/ref mismatch offers **Switch Branch** or **Skip Workspace**. If local changes must be cleared before switching, the same dirty-worktree choice is applied first. When the qualified Workspace declares **no Ref**, Receive shows the current branch plus `Declared Ref: (none)` and requires **Use Current Branch** or **Skip Workspace**; branch equivalence is never implied.
4. Dirty repositories offer **Stash**, **Commit**, **Discard**, or **Skip Workspace**. Discard uses `git reset --hard HEAD` plus `git clean -fd`; ignored material is not removed.
5. Before source mutation, one multi-select lists every remaining ready Workspace. Only Workspaces explicitly selected there can be replaced; clean carried context is not mutated merely because shared Tooling projected it ready.
6. After the final explicit Receive confirmation, the clean tracked worktree is replaced by the exact qualified `.workspace.zip` snapshot while `.git` and unrelated ignored material remain preserved. Incoming archive collisions with preserved ignored paths fail closed.
7. After every selected merge finishes, `tiinex.landing.stage` controls only the staging boundary: the default `yes` stages with `git add -A`, then the **pre-landing ignored set is explicitly removed from the index and verified absent**; `no` leaves landed changes unstaged. This protects preserved local material such as `.env` even if the incoming `.gitignore` stops ignoring it. Staging schedules the same debounced per-repository post-stage evaluator used by ordinary Source Control changes; Receive does not own a separate commit/push policy. When the post-stage policy is **Do Nothing**, the deterministic extension-owned `Tiinex Receive: <workspace-id>` message is pre-filled in Source Control when available and exposed through **Copy Commit Message**.
8. `tiinex.git.postStagePolicy` is the single post-stage policy: **Do Nothing**, **Ask**, **Commit**, or **Commit + Push**. It is independent of `tiinex.landing.stage` and is driven by the stable staged state itself, so manually staged Tiinex Markdown material participates even when Receive did not stage it. Automatic evaluation never stages extra material: it requires a conflict-free exact staged fingerprint, no relevant unstaged remainder, and at least one staged Tiinex Markdown artifact under `.topics/`; it does **not** run Tiinex qualification as a commit gate. **Ask** prompts once for an unchanged staged Tiinex state with exactly **Commit**, **Commit + Push**, and **Cancel**. Cancel leaves staging unchanged; Commit creates only the derived local commit; Commit + Push requires the existing aligned-upstream safety and pushes only the exact commit created by that prompt. **Commit + Push** additionally requires an already aligned upstream before the commit; push is then allowed only for the exact commit created by that same Tiinex operation. Source-only staging and manual/unrelated commits are never auto-pushed.

The **Pick Operator Party** account action is contributed to the top-most **Discovery** view title, which is the nearest extension-supported action surface to the Tiinex view-container menu. It is also available as the `Tiinex: Pick Operator Party` command.

`tiinex.operator.party` stores the Operator Party preference selected by **Pick Operator Party**. Empty means None; a Core-discovered candidate is stored by exact Workspace-qualified artifact target; `unknown::<display name>` represents a named unknown Party without Reference or inferred scope. `tiinex.incoming.autoShowPartyHandoff` applies to qualified Incoming routes whose **To** label falls within the Core-projected recipient-visibility scope. A current Role can therefore match its explicitly declared same-Workspace Organization, and an Organization can expose its Core-current Roles, without granting representation/delegation authority. `yes` opens/reveals matches, `ask` asks once first, and `no` leaves navigation untouched. Manual unknown Parties match only their exact display label.

A Workspace whose qualified material does not expose exactly one usable repository origin cannot be safely mapped; the host offers Skip and reports the missing shared boundary rather than inventing repository identity. Package-carried Required Context remains retained as qualified carrier context even when a Required Context Workspace is intentionally skipped or has no local target; local `workspaceRoots` record only material actually available after Receive.

## Artifact authoring and Outgoing packaging

`Tiinex: New Artifact` is the primary authoring entrypoint and is visible directly on the **Discovery** tree title in the Tiinex Activity surface. **Tiinex: New Feedback** and **Tiinex: New Handoff** sit beside it as shortcuts that preselect `tiinex.feedback.v1` and `tiinex.handoff.v1` through the same generic flow; they do not introduce private host forms or path rules. The selected local Workspace is projected through installed Core, and the schema picker is populated only from the currently create-capable schemas returned by Core. A shortcut therefore fails closed if its exact schema is not create-capable in the installed Core instead of silently substituting host behavior. VS Code keeps no private schema allow-list.

For the selected schema, Core owns the creation contract, required/optional fields, repeatable shapes, authoring affordances, rendering and validation. VS Code renders Core-declared controls generically: reference-pickers expose Core-qualified candidates, manual entry remains available when Core permits it, and discovery hydrates progressively after the base form opens. Party/Role candidate discovery uses the shared Core-qualified local Workspace surface used by Operator Party, Handoff authoring, Guided Entry and Additional Participants; Core owns current Role lineage and candidate qualification while the host only groups/presents those results. Core `prepare-materialization` also supplies the qualified Parent candidates and allocates the exact repository-relative filename/path for both lineage roots and continuations; the extension does not recreate Handoff naming policy for generic artifacts. Preview creation stays scratch-only, and reviewed bytes are written only after a separate explicit confirmation. The `create-local-draft` result is also the sole prospective validity/severity authority: any Core error or non-created result blocks preview/create, while warning-only results are not promoted by the host. When Core blocks a candidate—for example because its own per-field schema-reference authority reports an avoidable exact-target omission or a resolved material-identity contradiction—the panel surfaces Core's exact finding severity/code/message instead of parsing or classifying Envelope, Parent or Current schema-reference representation itself.

Prospective and historical Core007 behavior can be acceptance-tested against an exact qualified local Core source tree without publishing or changing this checkout's durable dependency declaration. `npm run test:local-core -- --core <qualified-core-root>` packs that source locally, copies this extension into a disposable harness, binds the scratch manifest/lockfile to the local Core tarball, installs the remaining locked dependencies, and runs the full `npm run validate` chain. The harness verifies the installed Core version/lock binding and confirms that the source checkout's `package.json` and `package-lock.json` hashes did not change. It fails closed if the remaining third-party dependencies are unavailable; it never substitutes registry Core for the supplied source.

The **New Feedback** and **New Handoff** actions are schema-preselection shortcuts through that same generic schema/model/Parent/path flow. Handoff-specific host behavior is intentionally limited to the optional **Attach to Outgoing** transport action, which is offered only when the selected local Workspace is already part of an open Outgoing context and runs only after the exact reviewed Handoff bytes have been written and re-qualified. Attaching does not alter artifact semantics or bytes. Existing qualified Handoffs can likewise be attached intentionally; **Copy Handoff Transport Text** copies forwarding text and does not imply recipient acceptance, Role authority or a new Handoff identity.

Outgoing Workspace choices stay source descriptors until Package. Local selections remain bound to their live roots, while Incoming selections are materialized from the exact carried `.workspace.zip` only when manufacture needs them. One qualified Workspace identity can occur only once in the effective Outgoing selection.

Reviewed/written Handoffs marked as Outgoing routes are passed through shared `--workspace-routes`; the primary route selects the human-facing route and carrier continuation. For a child carrier, the extension derives the next carrier dimension from the ordinal position of the exact continued Handoff route in the parent carrier's qualified route sequence, not from the Handoff filename number. Shared manufacture is checked against that expected dimension and fails closed if the shared contract would allocate a different lineage.

**Bump Major** delegates the stable-checkpoint major transition to shared manufacture. Descriptor-only carriage semantics beyond the public shared Tooling contract, optional bootstrap profiles and encryption remain deferred rather than being recreated privately in VS Code.

## Git workflow

- The normal per-repository path lives in VS Code Source Control: use **Tiinex: Commit Repository…** on a Git repository. The flow can use the existing staged index or explicitly **Stage All**, runs the shared Core staged validation, derives a reviewable message, and then offers **Leave staged**, **Commit**, or **Commit + Push** when push preflight is safe. Explicit manual mode may commit source-only changes because the operator initiated it.
- `tiinex.git.postStagePolicy` is the one automatic post-stage setting: **Do Nothing**, **Ask** (default), **Commit**, or **Commit + Push**. `tiinex.landing.stage` remains independent and controls only whether successful Receive landing stages safe changes; manual Source Control staging is evaluated by the same watcher even when landing staging is disabled. A debounced Git repository-state watcher evaluates stable staged-state events and never performs an implicit Stage All. **Ask** prompts once per unchanged staged Tiinex fingerprint with **Commit**, **Commit + Push**, and **Cancel**; Cancel/dismissal leaves staging intact, Commit creates only the derived local commit, and Commit + Push uses the same exact-commit transport safety as the automatic push policy. For one explicit multi-repository Incoming Merge/Replace, that Ask decision is operation-scoped: one prompt covers all safely staged repositories from that operation, while `commit` and `commit-push` remain non-interactive.
- Automatic post-stage commit is a Git-history policy, not a qualification boundary. It requires no unresolved conflicts, no unstaged remainder, an unchanged branch/HEAD/index/working-state fingerprint across message derivation, and at least one staged Tiinex Markdown artifact under `.topics/`. Validator findings, an unstaged Parent, or other qualification state do not block ordinary commit; source-only staging remains outside automatic Tiinex policy.
- Automatic **Commit + Push** is fail-closed before commit unless the branch already has an exactly aligned upstream. After commit, publication is allowed only when the exact same-operation commit is still HEAD, branch/upstream are unchanged, and the repository is exactly one-ahead/zero-behind; an unrelated/manual commit is therefore never auto-pushed.
- `Tiinex: Stage, Review, Commit & Push Repositories` remains an explicit multi-repository compatibility/operator flow for coordinated batches. The older single-repository Stage/Commit/Push and standalone commit-message commands remain registered only as hidden compatibility surfaces; they are no longer the normal workflow.
- Workspace landing never implies acceptance or completion. When post-stage policy is **Do Nothing**, landing stops at the staged boundary and leaves the reviewed commit decision to the operator.

## Local development and qualification

Normal UX iteration uses the **same VS Code window**. The local development path now mirrors the proven ai-provenance Windows main-host pattern instead of relying on implicit discovery of a versioned extension folder.

One-time setup from this checkout:

1. Run **Tiinex: Link this checkout**.
2. The task creates the unversioned junction `%USERPROFILE%\.vscode\extensions\tiinex.tiinex-vscode` -> this checkout.
3. It explicitly registers that junction in `%USERPROFILE%\.vscode\extensions\extensions.json`, so the main VS Code host knows the linked extension exists.
4. Run `Ctrl+Shift+B` once, then restart VS Code or its Extension Host once.

Normal loop after that:

```text
edit → Ctrl+Shift+B → VS Code: Restart Extensions → test in the same window
```

`Ctrl+Shift+B` runs **Tiinex: Build linked extension** with the explicit sequence **npm install → in-place TypeScript build**. It deliberately does **not** rerun the link step: rewriting VS Code's extension registry immediately before a clean rebuild can make the host observe the extension while its compiled entrypoint is temporarily absent. The one-time **Link this checkout** task owns registry repair, is idempotent when the exact linked entry is already present, and should be rerun only when that registration itself needs repair. The development build also avoids deleting `dist/` before compilation, so the currently loaded entrypoint remains present until the new output is emitted. There is no per-edit VSIX manufacture and no Tiinex-owned reload marker protocol; VS Code observes the registered junction-backed extension and owns the restart-required UX.

Use **Tiinex: Unlink this checkout** to remove the junction and restore the extension-registry entries that existed before linking. Reversible link metadata lives only under ignored `.vscode/link/`. The setup also cleans the superseded `.tiinex-dev/` marker and old versioned Tiinex junction created by the first implementation.

For checkouts that still have the earlier npm-backed Link task cached or materialized, `dev:setup` remains as a compatibility alias to `dev:link`; the canonical task now calls the PowerShell linker directly.

With the declared dev dependencies installed, full qualification remains:

```text
npm run validate
```

To exercise that same full qualification path against an exact qualified Core source tree rather than the registry dependency, use:

```text
npm run test:local-core -- --core <qualified-core-root>
```

The local-Core harness is disposable: it locally packs the supplied `@tiinex/core`, patches only the scratch extension manifest/lockfile, installs there, runs `npm run validate`, and verifies the durable checkout manifest/lockfile were unchanged. That performs typecheck, a clean build, focused regression tests and candidate VSIX generation. VSIX is qualification/release evidence, not the normal development loop, and this preparatory lane still does not authorize 0.1.8 publication.

For repeatable Marketplace/demo evidence after behavior is stable, follow [`docs/GIF-CAPTURE.md`](docs/GIF-CAPTURE.md). The runbook fixes the capture order and visible states while keeping Windows observation and human acceptance separate from technical PASS.

Branding remains intentionally unchanged until the exact current Tiinex primary asset bytes are available from the qualified organization branding source; this checkout does not substitute a guessed or look-alike logo.

## Advanced authoring and recovery notes

The following development notes were moved from the previous README. They describe bounded source-level qualification, not a promise of installed release acceptance. Read the merged checkpoint last when comparing earlier scope restrictions.

**Sandboxed LLM cross-Workspace recovery:** Core now exposes read-only Git-source candidate inspection and connector-aware immutable publication qualification. A missing local `.git` should prompt alternative repository-read tool discovery (e.g., GitHub `fetch_file` or `fetch` through the host), not a guessed blob URL. Neither result unlocks cross-Workspace Apply until incoming/outgoing references across both Workspaces and the transaction are qualified. See the Core CLI `inspect-cross-workspace-git-source` and `qualify-cross-workspace-publication` commands; no VS Code-only Git engine is added.

**Cross-Workspace target anchor:** the scoped Move/Rebase picker accepts an anchor from a *different explicitly qualified local Workspace*. The Core-owned `inspectPortableCrossWorkspaceStandaloneTransfer` can return a reviewable executable plan only for one verified **parentless, descendantless, reference-free artifact**, with scope `Alone`, placement `Same` and `Keep Parent`. The user must explicitly confirm; Core locks BOTH Workspaces, journals both sides, checks SHA-256/C14n-v2 and can recover from partial writes. All other Cross-Workspace cases stay read-only via `inspectPortableCrossWorkspaceContinuity`, which reports incoming readers, retained Parents and potential GitHub read-only connector recovery. This is a bounded source/host capability, not installed Windows VSIX acceptance or full Cross-Workspace Move/Rebase.

**Cross-Workspace asset subset:** selecting **Alone + Assets → Same → Keep Parent** for a standalone Parentless Tiinex artifact can now preview/apply an explicitly qualified Core two-root plan including up to 16 exact-dimension opaque assets. The selection, source/target snapshots, atomic journal and crash recovery belong to Core; other cross-Workspace combinations continue to show read-only BLOCK and Git publication evidence guidance.

**Save as Transition defaults:** the second form is now prefilled with Core-model-compatible manual-only identity, boundaries, role=none, lifecycle=none, parent-effect=none and relation=none. Original source form values are still visible for explicit source-value → destination-field mapping. Purpose is **not** inferred from an Evidence claim, nor is execution or ownership authorized. This reduces repeated typing but is not a one-click executable Transition or automatic form-value translator.

**Historical Evidence:** `inspect-historical-schema-source` in Core can compare pinned historical `Current Schema` material through a read-only GitHub repository-read host receipt. Because old and current Evidence schema versions can differ, this diagnosis does not automatically rewrite/requalify historical Evidence-as-Parent. Never convert archived version-bearing references to a bare ID without explicit semantic qualification.

**Historical Evidence parent:** portable Core can accept an *exact accepted immutable read-only provider receipt* showing the original `Current Schema` is byte-identical to today's qualified compilation, then use the unchanged historical Evidence bytes as a Parent. The standalone Core CLI commands `inspect-historical-schema-source` and `qualify-historical-evidence-parent` expose this as a sandbox/connector-friendly recovery path. A genuinely different historical schema version remains blocked until qualified historical validation or an explicitly approved migration is designed. This CLI-level capability is **not yet automatically connected** to the VS Code Parent picker. The new Save as Transition form retains manual-only defaults, read-only original field context, and an explicit Copy-to-field control; it cannot invent Purpose, Role or Effect.

**Merged Anchor checkpoint:** the original Cross-Workspace artifact+asset bundle remains intact, and the scoped Explorer action additionally supports Core-qualified `Self + Leaves → Same → Keep Parent` for a *fully closed semantic Parent subtree* with numeric-transposed descendants and owned assets. The host only shows Core's exact preview and explicit approval; it has no separate Parent or journal engine. A real installed-Core host test builds a three-generation `tiinex.topic.v1` graph, moves it across two local Workspaces and checks Parent integrity. All external-Parent, incoming-link and uninspected third-Workspace cases stay **BLOCKED**. The Evidence/Transition branch also adds **read-only pinned historical schema parent qualification** and conservative, manual-only Save as Transition defaults with source-field copy choices; no historical-distinct schema migration or automatic execution authority is inferred. These are source/host qualifications, not installed Windows Sigma acceptance.
