import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, mkdir, readFile, rm, writeFile, cp, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import os from 'node:os';
import { qualifyVsixReleaseCoreBinding } from './vsix-release-policy.mjs';
import { qualifyCoreAgentAbi } from './vsix-core-abi.mjs';
const require = createRequire(import.meta.url);
const exec = promisify(execFile);

// Use only the installed composition and the newly generated carrier's own
// bootstrap. Do not let an open source checkout or a test override qualify it.
export async function probeInstalledFirstUse(root, entrypoint, host) {
  const scratch = await mkdtemp(path.join(os.tmpdir(), 'tiinex-release-first-use-'));
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^TIINEX_/i.test(key) && !/^(NODE_PATH|NODE_OPTIONS)$/i.test(key)));
  async function invoke(executable, cwd, args, expectedStatus = 'ready', contentRoots = []) {
    let stdout;
    try { ({ stdout } = await exec(process.execPath, [executable, ...args], { cwd, env: { ...env, ...(contentRoots.length ? { TIINEX_CONTENT_ROOTS: contentRoots.join(path.delimiter) } : {}) }, maxBuffer: 8 * 1024 * 1024, timeout: 120000, windowsHide: true })); }
    catch (error) {
      let detail = String(error.stderr || error.stdout || error.message).slice(0, 2400);
      try { const receipt = JSON.parse(error.stdout); detail = `${receipt.status}: ${JSON.stringify(receipt.resolutionRequest || receipt.actionableFindings || receipt.findings || []).slice(0, 1800)}`; } catch { /* preserve actual error */ }
      throw new Error(`tiinex.vsix.first-use.${args[0]}:${detail}`);
    }
    const receipt = JSON.parse(stdout);
    if (receipt.status !== expectedStatus) throw new Error(`tiinex.vsix.first-use.${args[0]}:${receipt.status}:${JSON.stringify(receipt.resolutionRequest || receipt.actionableFindings || receipt.findings || []).slice(0, 1800)}`);
    return receipt;
  }
  try {
    const agentAbi = qualifyCoreAgentAbi(await invoke(entrypoint, root, ['inspect-agent-capabilities', '--query', 'agent', '--compact']));
    const work = path.join(scratch, 'work');
    const outgoing = path.join(scratch, 'outgoing');
    await mkdir(work); await mkdir(outgoing);
    const product = Buffer.from('# First-use release probe\n');
    await writeFile(path.join(work, 'README.md'), product);
    const init = await invoke(entrypoint, root, ['init-workspace', work, '--workspace-id', 'release-preflight', '--title', 'Release preflight', '--authors', 'Release preflight']);
    if (!init.writeReceipt?.path || !init.path || !(await readFile(path.join(work, init.path))).length) throw new Error('tiinex.vsix.first-use.workspace-not-written');
    // Create an organisation-neutral Role in the user's temporary Workspace,
    // not in the installed extension. Both paths must consume Core's catalog.
    const request = path.join(scratch, 'party-request.json');
    const catalog = async (executable, cwd, localSources, carrierSources, contentRoots = []) => {
      await writeFile(request, JSON.stringify({ localSources, carrierSources, includeEndpoints: true }));
      return invoke(executable, cwd, ['project-workspace-party-catalog', '--request', request, '--compact'], 'ready', contentRoots);
    };
    if ((await catalog(entrypoint, root, [], [])).roleCandidates?.length !== 0) throw new Error('tiinex.vsix.first-use.unrequested-role-material');
    const rolePath = '.topics/roles/001-release-fixture-role.trace.md';
    const body = path.join(scratch, 'role-body.md');
    await writeFile(body, `# Release fixture Role

## Role Identity

- Role Label: Release fixture
- Role Kind: bounded test role

## Role Boundary

- In Scope: synthetic test work
- Out Of Scope: everything else

## Authority And Responsibility Boundary

- May Do: synthetic test work
- Does Not Authorize: external mutation

## Holder Relationship

- Holder State: assignable through bounded evidence
- Assignment Modes: explicit-session, handoff

## Interpretation Limits

- Does Not Prove: durable identity
- Must Not Be Treated As: participant proof
`);
    await invoke(entrypoint, root, ['author', work, '--schema', 'tiinex.party.role.v1', '--path', rolePath, '--body', body, '--summary', 'Synthetic release fixture Role', '--authors', 'Release preflight'], 'qualified');
    const localRoles = await catalog(entrypoint, root, [{ root: work }], []);
    const identities = value => (value.roleCandidates || []).map(item => [item.workspaceId, item.artifactPath, item.reference]);
    const expectedRoles = [[init.workspaceId, rolePath, `${init.workspaceId}::${rolePath}`]];
    if (JSON.stringify(identities(localRoles)) !== JSON.stringify(expectedRoles)) throw new Error('tiinex.vsix.first-use.local-role-discovery-mismatch');
    const manufactured = await invoke(entrypoint, root, ['handoff', work, '--carrier-mode', 'workspace', '--new-root', '--workspace-id', init.workspaceId, '--workspace-target', init.path, '--output-dir', outgoing]);
    const carrier = manufactured.transport?.primary?.path;
    if (!carrier || path.dirname(path.resolve(carrier)) !== outgoing || manufactured.verification?.roundtrip !== 'passed') throw new Error('tiinex.vsix.first-use.carrier-not-qualified');
    // A non-Tiinex project carries no provider Workspace. Exercise the exact
    // Guided Entry bridge against the installed first-party content dependency.
    // These identifiers are acceptance expectations only; Core owns the catalog,
    // current leaf, compatibility, target selection and transport text.
    const exploreIdentifier = 'tiinex.core.entry.explore.v1';
    const chatgptIdentifier = 'tiinex.interop.openai.entry.target.chatgpt-web.v1';
    const probeTarget = async (runtime) => {
      const entries = await host.projectWorkspaceCarrierEntry(runtime, carrier);
      if (entries.status !== 'ready' || entries.state !== 'catalog') throw new Error('tiinex.vsix.first-use.entry-catalog-unqualified');
      const explore = (entries.modes || []).find(item => item.canonicalIdentifier === exploreIdentifier);
      if (!explore?.id) throw new Error('tiinex.vsix.first-use.explore-entry-missing');
      const where = await host.projectWorkspaceCarrierEntry(runtime, carrier, explore.id);
      const targets = (where.targetOptions || []).filter(item => item.canonicalIdentifier === chatgptIdentifier);
      if (where.status !== 'ready' || targets.length !== 1 || targets[0].sourceKind !== 'content-source') throw new Error('tiinex.vsix.first-use.chatgpt-target-missing-or-unqualified');
      const target = targets[0];
      const receipt = await host.projectTransportCompletion(runtime, carrier, { entryId: explore.id, targetEntryId: target.id });
      if (receipt.status !== 'ready' || receipt.targetSource?.canonicalIdentifier !== chatgptIdentifier || receipt.targetSource?.sourceId !== '@tiinex/interop-openai' || !receipt.clipboardText?.includes(`Qualified Target Entry: ${chatgptIdentifier}`)) throw new Error('tiinex.vsix.first-use.chatgpt-target-transport-unqualified');
      return { id: target.id, canonicalIdentifier: target.canonicalIdentifier, artifactPath: target.artifactPath };
    };
    const installedRuntime = await host.prepareHostCoreRuntime(root, [work], process.execPath);
    let targetIdentity;
    try {
      if (path.resolve(installedRuntime.entrypoint) !== path.resolve(entrypoint)) throw new Error('tiinex.vsix.first-use.target-runtime-substitution');
      targetIdentity = await probeTarget(installedRuntime);
    } finally { await installedRuntime.dispose(); }
    const carriedRoles = await catalog(entrypoint, root, [], [{ packagePath: carrier }]);
    if (JSON.stringify(identities(carriedRoles)) !== JSON.stringify(expectedRoles)) throw new Error('tiinex.vsix.first-use.carried-role-discovery-mismatch');
    // A real multi-Workspace host may open canonical Docs alongside its work.
    // Exercise that bridge, not merely a clean CLI with no ambient roots.
    // Copy Markdown only: this synthetic Docs-like input has no executable companions.
    const docsLike = path.join(scratch, 'docs-like');
    const installedSchemas = path.join(root, 'node_modules', '@tiinex', 'native', '.topics', '.schemas');
    await mkdir(path.join(docsLike, '.topics'), { recursive: true });
    await cp(installedSchemas, path.join(docsLike, '.topics', '.schemas'), { recursive: true,
      filter: async source => (await stat(source)).isDirectory() || source.endsWith('.md') });
    const composed = await host.prepareHostCoreRuntime(root, [docsLike, work], process.execPath);
    try {
      if (path.resolve(composed.entrypoint) !== path.resolve(entrypoint)) throw new Error('tiinex.vsix.first-use.ambient-runtime-substitution');
      const args = [composed.entrypoint, composed.compositionRoot || composed.root];
      const local = await catalog(...args, [{ root: work }], [], composed.contentRoots);
      if (JSON.stringify(identities(local)) !== JSON.stringify(expectedRoles)) throw new Error('tiinex.vsix.first-use.ambient-local-role-discovery-mismatch');
      const selected = await catalog(...args, [{ root: work }], [{ packagePath: carrier }], composed.contentRoots);
      if (JSON.stringify(identities(selected)) !== JSON.stringify(expectedRoles)) throw new Error('tiinex.vsix.first-use.ambient-carried-role-discovery-mismatch');
      const role = selected.roleCandidates[0];
      const roleInput = path.join(scratch, 'primary.json');
      await writeFile(roleInput, JSON.stringify({ primaryRole: { label: role.label, reference: role.reference, workspaceId: role.workspaceId, path: role.artifactPath } }));
      await invoke(...args, ['project-workspace-carrier-entry', carrier, '--mode', 'custom', '--custom-instruction', 'Synthetic release probe', '--primary-role', roleInput, '--compact'], 'ready', composed.contentRoots);
    } finally { await composed.dispose(); }
    const orient = await invoke(entrypoint, root, ['orient', carrier, '--full']);
    if (orient.workspaces?.length !== 1 || orient.workspaces[0].id !== init.workspaceId || orient.routes?.length !== 0 || orient.bootstrapInspection?.status !== 'valid') throw new Error('tiinex.vsix.first-use.carrier-coverage-mismatch');
    const recovered = await host.preparePackageRuntime(carrier, process.execPath, orient.bootstrapInspection);
    try {
      const independent = await invoke(recovered.entrypoint, recovered.root, ['orient', carrier, '--full']);
      if (independent.workspaces?.length !== 1 || independent.workspaces[0].id !== init.workspaceId || independent.workspaces[0].archiveSha256 !== orient.workspaces[0].archiveSha256 || independent.routes?.length !== 0) throw new Error('tiinex.vsix.first-use.independent-orient-mismatch');
      const recoveredTargetIdentity = await probeTarget(recovered);
      if (JSON.stringify(recoveredTargetIdentity) !== JSON.stringify(targetIdentity)) throw new Error('tiinex.vsix.first-use.recovered-target-discovery-mismatch');
      const recoveredRoles = await catalog(recovered.entrypoint, recovered.root, [], [{ packagePath: carrier }]);
      if (JSON.stringify(identities(recoveredRoles)) !== JSON.stringify(expectedRoles)) throw new Error('tiinex.vsix.first-use.recovered-role-discovery-mismatch');
      const nested = await host.readExactZipEntryFromFile(carrier, independent.workspaces[0].archivePath);
      if (!(await host.readExactZipEntryFromBuffer(nested, 'README.md')).equals(product) || !(await host.readExactZipEntryFromBuffer(nested, init.path)).equals(await readFile(path.join(work, init.path)))) throw new Error('tiinex.vsix.first-use.work-product-mismatch');
      return { status: 'ready', agentAbi, init: 'ready', manufacture: 'ready', independentBootstrap: 'ready', workProduct: 'byte-identical', partyDiscovery: 'local-carried-recovered-and-ambient-host-equivalent', targetDiscovery: 'installed-and-recovered-chatgpt-web', boundary: 'local extracted-package CLI smoke; not installed VS Code UI or LLM behavior acceptance' };
    } finally { await recovered.dispose(); }
  } finally { await rm(scratch, { recursive: true, force: true }); }
}

export async function verifyVsixFirstUse(bytes) {
  const zip = require('../dist/host/zip.js');
  const { qualifyInstalledCore } = require('../dist/host/corePackageBinding.js');
  const { preparePackageRuntime, prepareHostCoreRuntime, projectWorkspaceCarrierEntry, projectTransportCompletion } = require('../dist/tiinex/bootstrap.js');
  const scratch = await mkdtemp(path.join(os.tmpdir(), 'tiinex-release-vsix-'));
  try {
    await zip.extractZipBuffer(bytes, scratch);
    const root = path.join(scratch, 'extension');
    const binding = await qualifyInstalledCore(root, { purpose: 'package-qualification' });
    qualifyVsixReleaseCoreBinding(binding, { release: true });
    // Do not accept a fallback resolution outside the extracted extension.
    if (path.resolve(binding.root) !== path.join(root, 'node_modules', '@tiinex', 'core')) throw new Error('tiinex.vsix.first-use.external-core-binding');
    return await probeInstalledFirstUse(root, binding.entrypoint, { ...zip, preparePackageRuntime, prepareHostCoreRuntime, projectWorkspaceCarrierEntry, projectTransportCompletion });
  } finally { await rm(scratch, { recursive: true, force: true }); }
}
