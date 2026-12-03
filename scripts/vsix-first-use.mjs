import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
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
  async function invoke(executable, cwd, args) {
    let stdout;
    try { ({ stdout } = await exec(process.execPath, [executable, ...args], { cwd, env, maxBuffer: 8 * 1024 * 1024, timeout: 120000, windowsHide: true })); }
    catch (error) {
      let detail = String(error.stderr || error.stdout || error.message).slice(0, 2400);
      try { const receipt = JSON.parse(error.stdout); detail = `${receipt.status}: ${JSON.stringify(receipt.resolutionRequest || receipt.actionableFindings || receipt.findings || []).slice(0, 1800)}`; } catch { /* preserve actual error */ }
      throw new Error(`tiinex.vsix.first-use.${args[0]}:${detail}`);
    }
    const receipt = JSON.parse(stdout);
    if (receipt.status !== 'ready') throw new Error(`tiinex.vsix.first-use.${args[0]}:${receipt.status}:${JSON.stringify(receipt.resolutionRequest || receipt.actionableFindings || receipt.findings || []).slice(0, 1800)}`);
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
    const manufactured = await invoke(entrypoint, root, ['handoff', work, '--carrier-mode', 'workspace', '--new-root', '--workspace-id', init.workspaceId, '--workspace-target', init.path, '--output-dir', outgoing]);
    const carrier = manufactured.transport?.primary?.path;
    if (!carrier || path.dirname(path.resolve(carrier)) !== outgoing || manufactured.verification?.roundtrip !== 'passed') throw new Error('tiinex.vsix.first-use.carrier-not-qualified');
    const orient = await invoke(entrypoint, root, ['orient', carrier, '--full']);
    if (orient.workspaces?.length !== 1 || orient.workspaces[0].id !== init.workspaceId || orient.routes?.length !== 0 || orient.bootstrapInspection?.status !== 'valid') throw new Error('tiinex.vsix.first-use.carrier-coverage-mismatch');
    const recovered = await host.preparePackageRuntime(carrier, process.execPath, orient.bootstrapInspection);
    try {
      const independent = await invoke(recovered.entrypoint, recovered.root, ['orient', carrier, '--full']);
      if (independent.workspaces?.length !== 1 || independent.workspaces[0].id !== init.workspaceId || independent.workspaces[0].archiveSha256 !== orient.workspaces[0].archiveSha256 || independent.routes?.length !== 0) throw new Error('tiinex.vsix.first-use.independent-orient-mismatch');
      const nested = await host.readExactZipEntryFromFile(carrier, independent.workspaces[0].archivePath);
      if (!(await host.readExactZipEntryFromBuffer(nested, 'README.md')).equals(product) || !(await host.readExactZipEntryFromBuffer(nested, init.path)).equals(await readFile(path.join(work, init.path)))) throw new Error('tiinex.vsix.first-use.work-product-mismatch');
      return { status: 'ready', agentAbi, init: 'ready', manufacture: 'ready', independentBootstrap: 'ready', workProduct: 'byte-identical', boundary: 'local extracted-package CLI smoke; not installed VS Code UI or LLM behavior acceptance' };
    } finally { await recovered.dispose(); }
  } finally { await rm(scratch, { recursive: true, force: true }); }
}

export async function verifyVsixFirstUse(bytes) {
  const zip = require('../dist/host/zip.js');
  const { qualifyInstalledCore } = require('../dist/host/corePackageBinding.js');
  const { preparePackageRuntime } = require('../dist/tiinex/bootstrap.js');
  const scratch = await mkdtemp(path.join(os.tmpdir(), 'tiinex-release-vsix-'));
  try {
    await zip.extractZipBuffer(bytes, scratch);
    const root = path.join(scratch, 'extension');
    const binding = await qualifyInstalledCore(root);
    qualifyVsixReleaseCoreBinding(binding, { release: true });
    // Do not accept a fallback resolution outside the extracted extension.
    if (path.resolve(binding.root) !== path.join(root, 'node_modules', '@tiinex', 'core')) throw new Error('tiinex.vsix.first-use.external-core-binding');
    return await probeInstalledFirstUse(root, binding.entrypoint, { ...zip, preparePackageRuntime });
  } finally { await rm(scratch, { recursive: true, force: true }); }
}
