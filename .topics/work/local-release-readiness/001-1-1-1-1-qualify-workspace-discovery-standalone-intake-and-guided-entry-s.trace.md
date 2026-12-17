# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-17 01:43:37
  - Trace: [001-1-1-1-discover-and-receive-standalone-workspaces.trace.md](001-1-1-1-discover-and-receive-standalone-workspaces.trace.md)
  - Origin:
    - [relative](001-1-1-1-discover-and-receive-standalone-workspaces.trace.md)
- Current
  - Current Schema: [tiinex.evidence.v1](https://github.com/Tiinex/docs/blob/9ef3c2caed38152b1948c93cb45c985786660d91/.topics/.schemas/core/evidence/tiinex.evidence.v1.schema.md)
  - Created At: 2026-12-17 01:46:21
  - Authors: Anchor
  - Summary: Qualify Workspace Discovery, standalone intake and Guided Entry selection
  - Status: ready/local

---

# Qualify Workspace Discovery, standalone intake and Guided Entry selection

## Supported Claim Or Question
- Supported Claim Or Question: Can the updated extension discover and pack independent Workspaces, receive a directory or ZIP safely, preserve their exact identity, and avoid offering a Role with an incompatible explicit assignment mode?
- Evidence Role: Development source qualification and actual Core CLI/host bridge replay after partial Sigma Gate 1; not installed Windows or Marketplace release acceptance.

## Provenance
- Known Source: Previous tiinex-core-002-2-1 carrier, original Sigma feedback video (SHA-256 9d77f38b02550f82e9f5a42b6254807c4f7787721587c30f0c9137310128622b), subsequent user request for independent folder selectors and actual Chrome `111.zip` (SHA-256 3fc2f1c8accb23d9414e8d80154460f7856c2f33c5c27f0197cecc41055e6e9f). Video and private conversation bytes are not duplicated into product source.
- Preservation Basis: Maintained host code and tests, exact prior source plus bounded new delta, and actual [host probe](results/workspace-discovery-real-probe.txt) with [invocation source](results/workspace-discovery-probe-source.txt).
- Provenance Limits: Linux Node 22.16.0, local npm tarball Core/Native/Interop composition and available TypeScript 5.8.3/Node types, not locked SDK-wide Windows build. Host probe supplies minimal VS Code API substitute to exercise real disk/CLI pack, not a mounted extension UI.

## Evidence Material
- discovery
  - Material: [Manifest](../../../package.json), [operator controller](../../../src/operatorTrees.ts), [Workspace tree](../../../src/vscode/workspaceDiscoveryTree.ts), [discovery and exact custody](../../../src/host/workspaceDiscovery.ts).
  - Material Kind: Maintained host source and executable regressions.
  - Description: Separate visible folder buttons and settings for Packages and Workspaces, independent of Outgoing; cancel preserves selections. Workspace discovery checks the selected root and direct children; ordinary ZIPs require a recognizable descriptor path, explicitly named Workspace ZIPs remain visible as candidates. No recursive extraction during discovery. Multiple selection uses normal pointerless Pack and Transport. Directory/ZIP Incoming makes one private retained carrier snapshot and uses normal review/apply; does not manufacture a Handoff or mutate original input. Multiple distinct direct descriptors in one selected source, duplicate IDs, unsafe archive names or members outside a single wrapping root block explicitly rather than invent a Workspace. No automatic snapshot garbage collection in this slice.
- exact-material
  - Material: [Standalone pack](../../../src/vscode/standaloneWorkspaceIntake.ts), [ZIP host](../../../src/host/zip.ts), [qualified index identity](../../../src/carrierIndex.ts), [real probe](results/workspace-discovery-real-probe.txt).
  - Material Kind: Actual host/Core execution, maintained regression.
  - Description: Real `111.zip` discovered and packaged with all 51 files unchanged; extracted directory form separately packaged; mixed ZIP plus Interop OpenAI directory packed with exact IDs 111 and interop-openai; duplicate ID blocked. Original archive hash unchanged. Core's verified package binding supplies actual Workspace ID; the generated transport slug is not an identity source. Strict archive intake and pre-publication path/hash comparison prevent silent loss, including empty and binary files. Directory Pack follows existing Core payload/ignore convention; archive input with omitted material is blocked rather than silently promoted complete.
- role-selection
  - Material: [Guided Entry controller](../../../src/operatorTrees.ts), [Role selection](../../../src/core/roleAssignment.ts), [bridge types](../../../src/tiinex/bootstrap.ts), [Core evidence](core::.topics/work/workspace-identity-and-role-selection/001-1-qualify-numeric-workspace-carriage-and-role-assignment-projectio.trace.md).
  - Material Kind: Source correction and regression.
  - Description: Use canonical Core assignment modes for Primary Session and explicit operator-participation choices. Context participants remain available. Existing final Core authorization is unchanged. Older runtime without the projection still uses final validation. Exact choice from the earlier video not independently established; new Windows observation needed.
- regression
  - Material: [Bridge suite](results/workspace-discovery-bridge.txt), [typecheck scope](results/workspace-discovery-typecheck.txt), [maintained tests](../../../test/run.mjs).
  - Material Kind: Executed development tests.
  - Description: 202/202 bridge cases and all four supplemental checks, 92 source modules transpile, targeted strict host/bridge TypeScript succeeds. Earlier attempts exposed stale test expectations for the additional view, folder order and filtered Role grouping; corrected assertions preserve existing constraints and test the new behavior. Core 985/985, no skips, portable and bootstrap checks green.

## Preservation And Fidelity
- Preservation State: No prior artifact overwritten, no source versions or pins changed, no remote mutation. Separate Core work preserves shared authority and exact lineage.
- Fidelity Notes: Original ZIP bytes are not the same as a newly manufactured carrier; its normalized enclosing directory is removed, and every Workspace file path and bytes are checked. Empty directory entries, archive compression and filesystem metadata are not promised byte-identical. Private snapshot is retained for existing Incoming/Outgoing references; no automatic deletion.
- Known Losses: No actual mounted VS Code or locked SDK-wide build, registry-backed test, Windows filesystem/host verification or release publication. Discovery currently uses root plus immediate children, not arbitrary nested scanning.

## Interpretation Limits
- Does Not Prove: Full installed-host acceptance, successful commit/push or release readiness.
- Must Not Be Treated As: Permission to overwrite unrelated project files, assume Role assignment or publish a dependency.
- Not Yet Used As: Human acceptance, commit/push or publication.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-1-1-1-discover-and-receive-standalone-workspaces.trace.md](001-1-1-1-discover-and-receive-standalone-workspaces.trace.md)
  - Value: WJucgecKQtXMUSCkpcI-bVlcAIsRsklZf_qJiwRLQRQ

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: WP6wpja_le49WWNZ6hpTvsBy_rzC0gUwiHmUtp7qduk