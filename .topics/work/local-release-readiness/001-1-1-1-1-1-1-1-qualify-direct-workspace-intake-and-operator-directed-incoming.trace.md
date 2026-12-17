# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/tiinex.root.v1.schema.md)
- Parent
  - Parent Schema: [tiinex.task.v1](https://github.com/Tiinex/docs/blob/302506f90537dc23d6f88ad0bd0bb9c97c6cf9f6/.topics/.schemas/core/task/tiinex.task.v1.schema.md)
  - Created At: 2026-12-17 03:46:21
  - Trace: [001-1-1-1-1-1-1-receive-standalone-workspaces-without-manufacturing-a-carrier.trace.md](001-1-1-1-1-1-1-receive-standalone-workspaces-without-manufacturing-a-carrier.trace.md)
  - Origin:
    - [relative](001-1-1-1-1-1-1-receive-standalone-workspaces-without-manufacturing-a-carrier.trace.md)
- Current
  - Current Schema: [tiinex.evidence.v1](https://github.com/Tiinex/docs/blob/9ef3c2caed38152b1948c93cb45c985786660d91/.topics/.schemas/core/evidence/tiinex.evidence.v1.schema.md)
  - Created At: 2026-12-17 03:46:54
  - Authors: Anchor
  - Summary: Direct intake, safe import, exact recipient policy and 18-Workspace replay
  - Status: ready/local

---

# Qualify direct Workspace intake and operator-directed Incoming

## Supported Claim Or Question
- Supported Claim Or Question: Does the corrected VS Code host expose only qualified standalone Workspaces, preserve existing directories during new imports, and apply the requested automatic Incoming policy without conflating To with context?
- Evidence Role: Source qualification and independent replay of observed local failure, not Windows acceptance.

## Provenance
- Known Source: Sigma video SHA-256 0d99e4638c584d5cab48c67e581dae0f762ea7f91c709bd2492fe25a131a3918; prior carrier SHA-256 b2065a6f7306b25e669c890b60594b61ba10957b55a19dfa29111fbecdfcb3cf; actual 111.zip SHA-256 3fc2f1c8accb23d9414e8d80154460f7856c2f33c5c27f0197cecc41055e6e9f; Site carrier SHA-256 6f96db32627ae292abd09e8a198c85a21e5441e25807934b278a656d7c3f0983. Private originals not duplicated into product source.
- Preservation Basis: Maintained host source and test changes with qualified local authoring; Core source unchanged from prior carrier.
- Provenance Limits: Linux Node, development bridge, minimal VS Code API substitute, not mounted Windows UI or locked SDK build.

## Evidence Material
- direct-intake
  - Material: [Workspace import](../../../src/host/workspaceImport.ts), [controller](../../../src/operatorTrees.ts), [standalone intake](../../../src/vscode/standaloneWorkspaceIntake.ts), [real import result](results/direct-incoming-real-import.txt), [probe source](results/direct-incoming-real-import-source.txt).
  - Material Kind: Maintained implementation and actual file replay.
  - Description: Direct directory is a live read-only source; direct ZIP is privately materialized and qualified. Neither manufactures a package. New-child import refuses an occupied destination, copies exclusively, verifies paths and bytes, and never replaces an existing repository. Actual 111.zip 51/51 files, collision blocked, unrelated repository and source archive unchanged. Existing directory can be mounted without copying. Git metadata and special entries are not copied by new-child import; interrupted partial new child remains visible. Existing matched carrier Replace remains separate.
- discovery-and-operator
  - Material: [Manifest](../../../package.json), [policy](../../../src/core/autoIncoming.ts), [discovery probe](results/direct-incoming-discovery.txt), [probe source](results/direct-incoming-discovery-source.txt), [regression](results/direct-incoming-bridge.txt).
  - Material Kind: Source and actual qualified discovery.
  - Description: Actual 111 directory and ZIP independently qualify; malformed descriptor directory and bogus Workspace ZIP excluded. Operator selector moves to Incoming; Never, Always, Operator Handoff preserve legacy boolean behavior. Exact qualified To role pointer and selected operator match required, not From or context. Actual prior Sigma route matches; Anchor From does not. No auto landing. 204/204 bridge cases plus four supplemental checks; 94 modules transpile; targeted strict host modules pass.
- mixed-composition
  - Material: [Old Core preflight](results/direct-incoming-18-older-core.json), [current preflight](results/direct-incoming-18-current-preflight.json), [actual manufacture](results/direct-incoming-18-manufacture.json).
  - Material Kind: Actual portable Core execution against received Site source and 111 fixture.
  - Description: Site 17-Workspace carrier selects older Core whose archive slug 111 is interpreted as a coordinate. Both reported error codes reproduced. Current Core already fixes this. Actual manufacture with current Core, original 16 other Site Workspace archives and 111 passed inspection and roundtrip, preserving all 16 other nested archive digests. Runtime/source binding is retained; host explains older coordinate failure. No product Core modification. Exact original Site progression succeeds in this CLI replay; UI Outgoing naming observation and Party discovery warning remain unresolved, not hidden.

## Preservation And Fidelity
- Preservation State: No prior artifact overwritten, no source versions or pins changed, no remote mutation. Existing source and unrelated destinations unchanged in the bounded tests.
- Fidelity Notes: Standalone rows are session-local; live directory is not an immutable capture. Direct standalone Incoming supports new import or opening a directory, not direct matched Merge/Replace or standalone Outgoing source selection. Explicit Pack remains available via Discovery. File bytes and paths, not filesystem metadata, are the copy criterion.
- Known Losses: No full locked SDK typecheck, actual mounted Windows UI, live GitHub recovery or publication. No exact diagnostic of Party warning or UI carrier-name reset; no general hostile concurrent filesystem guarantee.

## Interpretation Limits
- Does Not Prove: Full installed-host acceptance, release readiness or universal safe filesystem behavior.
- Must Not Be Treated As: Permission to overwrite unrelated files or publish.
- Not Yet Used As: Human acceptance or publication.

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: [001-1-1-1-1-1-1-receive-standalone-workspaces-without-manufacturing-a-carrier.trace.md](001-1-1-1-1-1-1-receive-standalone-workspaces-without-manufacturing-a-carrier.trace.md)
  - Value: EfKTW-ijpRaLor2miVA8t47-eJxVjc8-CpbqfM7GIM8

- [sha256-base64url-c14n-v2](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md)
  - Towards: self
  - Value: IOlKQRTTcA2pB9H-N6RX0x7W_whXXnwSf5BElksQHmM