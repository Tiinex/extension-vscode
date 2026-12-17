import { conversationLeaves, nearestConversationCarrier } from './core/conversationContinuation';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { FSWatcher, watch } from 'node:fs';
import { lstat, mkdir, mkdtemp, readFile, readdir, realpath, rm, stat } from 'node:fs/promises';
import * as vscode from 'vscode';
import { preferredNodeExecutable } from './host/nodeExecutable';
import { bindQualifiedCarrierWorkspaces, indexCarrierPackage, indexLocalWorkspace, indexLocalWorkspaceFiles, discoveryPackages, IndexedCarrierPackage, IndexedWorkspaceFile } from './carrierIndex';
import { alphabeticalWorkspaceIds, artifactFeedTime, artifactsByModifiedNewest, artifactsForLineageMode, IndexedArtifact, leafArtifactPathSet, logicalGroupForArtifact, normalizePath, schemaDisplayLabel, TreeLineageMode, TreeProjectionMode } from './core/artifactTree';
import { preferredRepositoryParent } from './core/receiveUx';
import { qualifiedRoutes, QualifiedRouteReceipt, receivedHandoffContext, receivedGroundingProjection } from './core/receivedHandoff';
import { mergeTransportRouteSelection, selectedTransportRouteIds, StoredTransportQueueItem, transportPrepared, transportPreparedKey, TransportPreparedRecord } from './core/transportQueue';
import { loadHandoffRouteChoicesForSource, loadLocalWorkspaceChoices, loadIncomingLocalWorkspaceChoices, loadQualifiedLocalWorkspaceChoices, clearPackageBuilderDiscoveryCache, buildHandoffPackageFromForm, announceBuiltCarrier, routeChoiceKeyForHandoff, IncomingPackageWorkspaceSource, PackageWorkspaceChoice, PackageWorkspaceSourceOverride, PackageRouteRouting, PackageParticipantProjection, PackageParticipantRole, projectHandoffPackageParticipants, qualifyLocalWorkspaceChoice } from './packageBuilder';
import { applyExactHandoffEndpointSelection, applyHandoffEndpointAuthoringSelection } from './core/handoffEndpointSelection';
import { ArtifactAuthoringCatalog, ArtifactDraftParent, clearArtifactAuthoringCaches, loadArtifactAuthoringCatalog, invalidateArtifactAuthoringCatalog, loadArtifactAuthoringModel, prepareArtifactDraft, PreparedArtifactDraft, qualifyArtifactDraftParent, qualifyPinnedHistoricalEvidenceParent, qualifyExistingHandoff, writePreparedArtifactDraft } from './authoring';
import { initializeWorkspaceDirectory } from './workspaceInitialization';

import { compareIncomingWorkspaceToLocalBatch, completeWorkspaceDelta, groundPackageForReview, GroundingResult, orientPackage, prepareBundledRuntime, prepareHostCoreRuntime, preparePackageRuntimeWithRecovery, projectHandoffCarrierMajorFrontier, projectHandoffCarrierMajorAllocation, projectHandoffCarrierTransportName, manufactureHandoffPackage, projectPackageTransport, projectTransportCompletion, TransportCompletionReceipt, projectWorkspaceCarrierEntry, projectWorkspacePartyCatalog, WorkspacePartyCatalogRequest, WorkspacePartyCatalogResult, projectTransitionNeighborhood, selectedBootstrapContentRoots } from './tiinex/bootstrap';
import { applyIncomingWorkspaces, IncomingApplyStrategy } from './incomingApply';
import { detectOutgoingSourcePreset, operatorMatchedWorkspaceIds, OUTGOING_SOURCE_PRESET_MODES, outgoingSourcePresetLabel, OutgoingSourcePresetMode, projectOutgoingSourcePreset, resolveExclusiveWorkspaceSourceSelection, resolvePrioritizedWorkspaceDuplicates } from './core/sourceSelection';
import { comparePackageRecency, rootOutgoingLabel, rootOutgoingPrefix } from './core/outgoingUx';
import { incomingReviewPresentation, incomingReviewReady, IncomingReviewDecision } from './core/incomingReview';
import { incomingSourceStatus, incomingSourceUnavailableMessage, copyQualifiedIncomingSnapshot } from './core/incomingSource';
import { waitForStableFile } from './core/stableFile';
import { artifactAuthoringCandidateCapability, partyReferenceAuthoringFillValue, partyReferenceCandidateSatisfiesAffordance } from './core/artifactAuthoringCandidateSource';
import { dedupeTransitionPresetCandidates, projectTransitionAuthoringPresets, selectCompletedTransitionPresetCandidates } from './core/artifactAuthoringPresets';
import { payloadCheckoutEligibility, qualifiedGitHubBlobReference, listDeletedTiinexArtifacts } from './host/git';
import { renderDeletedReductionSourceContext } from './core/reductionDeletionPrefill';
import { revealFileInNativeFolder } from './host/reveal';
import { existingCarrierFilenames } from './host/carrierPublish';
import { inspectDirtyWorkspaces, resetDirtyWorkspaces, stageAllWorkspaces } from './commit';
import { extractZipFile, readExactZipEntryFromFile, withZipFile, withZipEntryFile, sha256File } from './host/zip';
import { ArtifactAuthoringSubmission, openArtifactAuthoringPanel } from './artifactAuthoringPanel';
import { sameRepositoryRoot, repositoryContainsPath } from './core/repositoryPath';
import { localArtifactReference } from './core/artifactReferencePicker';
import { attachFileToOpenForm } from './vscode/attachFileToForm';
import { moveArtifactFromExplorer } from './vscode/lineageMaintenance';
import { compatibleTransitionSeed, manualOnlyTransitionSeed } from './core/transitionSourceSeed';
import { applyDeferredArtifactAndAssets } from './vscode/lineageMaintenance';
import { prepareDeferredFormTransaction } from './vscode/deferredFormTransaction';
import type { ArtifactAuthoringModel } from './core/artifactAuthoringModel';
import { safeRelativePath, safeTarget } from './core/paths';
import { artifactPrefersMarkdownPreview, artifactReferenceAvailable, markdownLinkTargets, materialTargetKey, resolveArtifactReference } from './core/artifactNavigation';
import { planWorkspaceSession, validateWorkspaceTargetMapping } from './core/workspaceSession';
import { routeChoiceKey } from './core/operatorModel';
import { bootstrapOnlyCarrierKind, nextBootstrapReplacementFilename, nextEmptyHandoffFilename } from './core/bootstrapReplacement';
import { consumeIncomingMultiRootResume, prepareIncomingMultiRootSession } from './vscode/incomingWorkspaceSession';
import { presentOperatorError } from './core/operatorError';
import { acceptCoreParticipantProjection, participantPresentation, selectAdditionalParticipantRoles } from './vscode/outgoingParticipantController';
import { groupPartyReferenceCandidates, presentPartyReferenceCandidates } from './vscode/partyReferencePresentation';
import { configureExtensionHostAcceptance, extensionHostAcceptanceEnabled, extensionHostAcceptanceEvents, extensionHostAcceptanceOutgoingFolder, extensionHostAcceptanceOutgoingParent, extensionHostAcceptanceOutgoingSourceKeys, recordExtensionHostAcceptanceEvent } from './vscode/extensionHostAcceptance';
import { pickOperatorParty, resolveOperatorParty, ResolvedOperatorParty } from './operatorParty';
import { incomingRestorationEntries } from './vscode/incomingRestoreEntries';
import { IncomingReviewScheduler } from './vscode/incomingReviewScheduler';
import { blockedCarrierHasNewSource, qualifyIncomingWithGrace } from './core/incomingAutoRetry';
import { latestPackageNames, packageDisplayName, sameCarrierPrefix, carrierDownloadName } from './core/carrierFilename';
import { pickIncomingWorkspaces } from './vscode/incomingWorkspacePicker';
import { showTransportCompletionTab } from './vscode/transportCompletionPresentation';
import { roleAllowsAssignment } from './core/roleAssignment';
import { latestToIncomingPolicy, hasQualifiedOperatorHandoff } from './core/autoIncoming';
import { WorkspaceDiscoveryTree, WorkspaceDiscoveryNode, WorkspaceDiscoveryRow, WorkspaceDiscoveryInspection } from './vscode/workspaceDiscoveryTree';
import { applyWorkspaceImportMerge, copyWorkspaceIntoNewChild, planWorkspaceImportMerge, workspaceImportChildName } from './host/workspaceImport';
import { packStandaloneWorkspaces, qualifiedStandaloneWorkspaces, qualifyStandaloneRoot } from './vscode/standaloneWorkspaceIntake';
import { standaloneWorkspaceCandidate, StandaloneWorkspaceCandidate, PreparedStandaloneWorkspace, withStandaloneWorkspaceRoots, verifyStandaloneArchiveCarrier } from './host/workspaceDiscovery';

export type OperatorSection = 'discovery' | 'incoming' | 'outgoing';

const STABLE_MAJOR_REASON = 'Checkpoint promoted to Major after acceptance assessment; material is considered stable.';



function progressHeartbeat(progress: vscode.Progress<{ message?: string; increment?: number }>): { report(message: string): void; dispose(): void } {
  const started = Date.now();
  let stage = '';
  const render = () => {
    if (!stage) return;
    const elapsed = Math.max(0, Math.floor((Date.now() - started) / 1000));
    progress.report({ message: `${stage} · ${elapsed}s` });
  };
  const timer = setInterval(render, 5000);
  return {
    report(message: string) { stage = String(message || '').trim(); render(); },
    dispose() { clearInterval(timer); }
  };
}

type NodeKind =
  | 'message'
  | 'package'
  | 'workspace'
  | 'workspaceArchive'
  | 'group'
  | 'directory'
  | 'artifact'
  | 'projectedFile'
  | 'file'
  | 'outgoing'
  | 'draft'
  | 'action';

interface OutgoingWorkspace {
  workspaceId: string;
  label: string;
  root: string;
  repository: string;
  ref: string;
  source: 'local' | 'incoming';
  sourceKey: string;
  sourceLabel: string;
  // Direct Incoming roots use existing local mechanics without being mounted.
  standaloneSource?: string;
  standaloneKind?: 'directory' | 'archive';
  packagePath?: string;
  archivePath?: string;
  payloadIncluded: boolean;
  checkoutRepository?: string;
  checkoutRef?: string;
  stagedRoot?: string;
  workspaceTargetPath?: string;
  sourceQualification: 'qualified' | 'invalid';
  sourceQualificationDetail?: string;
}

interface CarrierRoleParticipant {
  label: string;
  reference: string;
  workspaceId: string;
  path: string;
}

interface CarrierEndpointRoleBinding {
  party: 'from' | 'to';
  label: string;
  reference: string;
  workspaceId: string;
  path: string;
}

interface OutgoingDraft {
  id: string;
  draft: PreparedArtifactDraft;
  writtenPath: string;
  routeIncluded: boolean;
  participants: ReadonlyArray<CarrierRoleParticipant>;
  participantSelections: PackageParticipantRole[];
  endpointRoles: CarrierEndpointRoleBinding[];
  participantProjectionState: PackageParticipantProjection['state'];
  participantProjectionDetail: string;
  from: string;
  to: string;
  origin: 'created' | 'existing';
  sourceKey: string;
  artifactSha256: string;
}

function localOutgoingSourceKey(workspaceId: string, root: string, workspaceTargetPath = ''): string {
  return `local:${workspaceId}:${path.resolve(root)}:${normalizePath(workspaceTargetPath)}`;
}

function exactHandoffSha256(markdown: string): string {
  return createHash('sha256').update(markdown, 'utf8').digest('hex');
}

const ACTIVE_SPEAKER_NON_AUTHORITY = 'Active speaker labels are host-local presentation only and do not create Party identity, Role holding, holder binding, semantic participation, delegation or acceptance.';

interface OutgoingState {
  name: string;
  carrierPrefix: string;
  packageParentPath: string;
  packageParentDimension?: string;
  packageParentRoutePointer: string;
  packageParentRouteId: string;
  packageParentOrdinal: number;
  packageConsolidation: boolean;
  localMajorParent?: boolean;
  workspaces: OutgoingWorkspace[];
  drafts: OutgoingDraft[];
  packageMajorReason: string;
  conversationParent?: { workspaceId: string; sourceKey: string; path: string; digest: string };
  lastBuilt?: { outputPath: string; routes: PackageRouteRouting[] };
}

type OutgoingWorkspaceSeed =
  | { kind: 'local' }
  | { kind: 'incoming'; packagePath: string };

interface IncomingPendingState {
  packagePath: string;
  filename: string;
  mtimeMs: number;
  bytes: number;
  phase?: 'loading' | 'blocked';
  blockedSummary?: string;
  blockedDetail?: string;
  /** Presentation-only saved decision; not a substitute for new qualification. */
  reviewDecision?: IncomingReviewDecision;
}

interface IncomingState {
  index: IndexedCarrierPackage;
  orientation: any;
  appliedWorkspaceIds: Set<string>;
  reviewReady: boolean;
  reviewPerformed: boolean;
  reviewDecision: IncomingReviewDecision;
  reviewComparisonDetail?: string;
  bootstrapRecovery?: { state: string; detail: string };
  groundingByRouteId: Map<string, GroundingResult>;
}

interface StoredIncomingQueueItem {
  packagePath: string;
  reviewDecision?: IncomingReviewDecision;
}

interface PackageHandoffLink {
  workspaceId: string;
  handoffPath: string;
  pointerPath: string;
  from: string;
  to: string;
}

interface TransportRouteState {
  routeId: string;
  workspaceId: string;
  handoffPath: string;
  recipientLabel: string;
  transportText: string;
}

interface TransportPackageState {
  packagePath: string;
  filename: string;
  bytes: number;
  sha256: string;
  presentationLabel: string;
  genericTransportText: string;
  routes: TransportRouteState[];
  routeIds: string[] | null;
  addedAt: number;
}


type TransportNodeKind = 'message' | 'package' | 'route';
interface TransportNodeData {
  kind: TransportNodeKind;
  id: string;
  label: string;
  description?: string;
  tooltip?: string;
  contextValue?: string;
  packagePath?: string;
  routeId?: string;
}

interface WorkspaceDeltaView {
  state: 'exact' | 'changed' | 'local-missing' | 'unavailable';
  added: number;
  modified: number;
  removed: number;
  incomingPaths: Set<string>;
}

interface PackageDeltaView {
  workspaces: Map<string, WorkspaceDeltaView>;
}

interface OperatorNodeData {
  kind: NodeKind;
  section: OperatorSection;
  id: string;
  label: string;
  description?: string;
  tooltip?: string;
  contextValue?: string;
  collapsible?: vscode.TreeItemCollapsibleState;
  packagePath?: string;
  workspaceId?: string;
  artifact?: IndexedArtifact;
  draftId?: string;
  pointerKind?: 'participant' | 'handoff';
  pathPrefix?: string;
  groupName?: string;
  filePath?: string;
}

class OperatorNode extends vscode.TreeItem {
  readonly data: OperatorNodeData;

  constructor(data: OperatorNodeData) {
    super(data.label, data.collapsible ?? vscode.TreeItemCollapsibleState.None);
    this.data = data;
    this.id = data.id;
    this.description = data.description;
    this.tooltip = data.tooltip || data.description || data.label;
    this.contextValue = data.contextValue;
    if (data.kind === 'artifact' || data.kind === 'draft') {
      this.command = {
        command: data.kind === 'draft' ? 'tiinex.outgoing.previewDraft' : 'tiinex.tree.openArtifact',
        title: 'Open Artifact',
        arguments: [this]
      };
      this.iconPath = new vscode.ThemeIcon(data.kind === 'draft' ? 'edit' : (data.artifact ? artifactIcon(data.artifact) : 'markdown'));
    } else if (data.kind === 'workspace') {
      this.iconPath = new vscode.ThemeIcon('repo');
    } else if (data.kind === 'workspaceArchive') {
      this.iconPath = new vscode.ThemeIcon('file-zip');
    } else if (data.kind === 'package') {
      this.iconPath = new vscode.ThemeIcon('archive');
    } else if (data.kind === 'projectedFile') {
      this.iconPath = new vscode.ThemeIcon(data.label.toLocaleLowerCase().endsWith('.zip') ? 'file-zip' : 'markdown');
    } else if (data.kind === 'file') {
      this.iconPath = new vscode.ThemeIcon(fileTreeIcon(data.label));
      if (/\.md$/i.test(data.label)) {
        this.command = {
          command: 'tiinex.tree.openWorkspaceMarkdown',
          title: 'Open Artifact',
          arguments: [this]
        };
      }
    } else if (data.kind === 'directory' || data.kind === 'group') {
      this.iconPath = new vscode.ThemeIcon(treeFolderIcon(data.label));
    } else if (data.kind === 'outgoing') {
      // Keep Incoming and Outgoing package roots visually identical.
      this.iconPath = new vscode.ThemeIcon('archive');
    } else if (data.kind === 'action') {
      this.iconPath = new vscode.ThemeIcon('play');
    } else if (data.kind === 'message') {
      this.iconPath = new vscode.ThemeIcon('info');
    }
  }
}

class SectionProvider implements vscode.TreeDataProvider<OperatorNode> {
  private readonly changed = new vscode.EventEmitter<OperatorNode | undefined | void>();
  readonly onDidChangeTreeData = this.changed.event;

  constructor(private readonly controller: TiinexOperatorTrees, readonly section: OperatorSection) {}

  refresh(): void { this.changed.fire(); }
  getTreeItem(element: OperatorNode): vscode.TreeItem { return element; }
  getChildren(element?: OperatorNode): Thenable<OperatorNode[]> { return this.controller.children(this.section, element); }
  getParent(element: OperatorNode): vscode.ProviderResult<OperatorNode> { return this.controller.parent(this.section, element); }
  dispose(): void { this.changed.dispose(); }
}

class TransportNode extends vscode.TreeItem {
  readonly data: TransportNodeData;

  constructor(data: TransportNodeData, collapsible = vscode.TreeItemCollapsibleState.None) {
    super(data.label, collapsible);
    this.data = data;
    this.id = data.id;
    this.description = data.description;
    this.tooltip = data.tooltip || data.description || data.label;
    this.contextValue = data.contextValue;
  }
}

class TransportProvider implements vscode.TreeDataProvider<TransportNode>, vscode.Disposable {
  private readonly changed = new vscode.EventEmitter<TransportNode | undefined | void>();
  readonly onDidChangeTreeData = this.changed.event;

  constructor(private readonly controller: TiinexOperatorTrees) {}

  refresh(): void { this.changed.fire(); }
  getTreeItem(element: TransportNode): vscode.TreeItem { return element; }
  getChildren(element?: TransportNode): Thenable<TransportNode[]> { return this.controller.transportChildren(element); }
  dispose(): void { this.changed.dispose(); }
}

class PreviewProvider implements vscode.TextDocumentContentProvider, vscode.Disposable {
  private readonly changed = new vscode.EventEmitter<vscode.Uri>();
  readonly onDidChange = this.changed.event;
  private readonly values = new Map<string, string>();

  put(id: string, markdown: string): vscode.Uri {
    const safe = id.replace(/[^a-zA-Z0-9._/-]+/g, '-').replace(/^\/+/, '');
    const uri = vscode.Uri.from({ scheme: 'tiinex-preview', path: `/${safe.endsWith('.md') ? safe : `${safe}.trace.md`}` });
    this.values.set(uri.toString(), markdown);
    this.changed.fire(uri);
    return uri;
  }

  provideTextDocumentContent(uri: vscode.Uri): string { return this.values.get(uri.toString()) || '# Tiinex preview\n\nPreview content is no longer available.'; }
  dispose(): void { this.values.clear(); this.changed.dispose(); }
}

const MATERIAL_SCHEME = 'tiinex-material';
const MATERIAL_CARRIER_SCOPE = '@carrier';
const MATERIAL_WORKSPACE_ID = /^[A-Za-z0-9._-]+$/;

interface MaterialSourceSnapshot {
  key: string;
  index: IndexedCarrierPackage;
  outer: string;
  scratch: string;
  availableTargets: Set<string>;
}

class MaterialProvider implements vscode.TextDocumentContentProvider, vscode.DocumentLinkProvider, vscode.Disposable {
  private readonly sources = new Map<string, MaterialSourceSnapshot>();
  private readonly standaloneSources = new Map<string, { root: string; workspaceId: string; availableTargets: Set<string> }>();
  private disposed = false;

  async uriFor(index: IndexedCarrierPackage, workspaceId: string, filePath: string): Promise<vscode.Uri> {
    const source = await this.source(index);
    return this.targetUri(source.key, workspaceId || MATERIAL_CARRIER_SCOPE, filePath);
  }

  async uriForStandalone(root: string, workspaceId: string, filePath: string): Promise<vscode.Uri> {
    if (this.disposed) throw new Error('tiinex.material.source-unavailable');
    const key = `workspace-${createHash('sha256').update(root).digest('hex')}`;
    if (!this.standaloneSources.has(key)) {
      const availableTargets = new Set((await indexLocalWorkspaceFiles(root)).filter(file=>!file.directory).map(file=>materialTargetKey(workspaceId,file.path)));
      if (this.disposed) throw new Error('tiinex.material.source-unavailable');
      this.standaloneSources.set(key,{root,workspaceId,availableTargets});
    }
    return this.targetUri(key,workspaceId,filePath);
  }

  forgetStandalone(root: string): void { this.standaloneSources.delete(`workspace-${createHash('sha256').update(root).digest('hex')}`); }

  async provideTextDocumentContent(uri: vscode.Uri): Promise<string> {
    const target = this.parseUri(uri);
    const standalone = this.standaloneSources.get(target.sourceKey);
    if (standalone) {
      if (target.workspaceId !== standalone.workspaceId || !standalone.availableTargets.has(materialTargetKey(target.workspaceId,target.path))) throw new Error('tiinex.material.target-unavailable');
      const root = await realpath(standalone.root);
      const targetFile = await realpath(safeTarget(root,target.path));
      const relative = path.relative(root,targetFile);
      if (!relative || path.isAbsolute(relative) || relative === '..' || relative.startsWith(`..${path.sep}`)) throw new Error('tiinex.material.target-unavailable');
      return readFile(targetFile,'utf8');
    }
    const source = this.sources.get(target.sourceKey);
    if (!source) throw new Error(`tiinex.material.source-unavailable:${target.sourceKey}`);
    if (target.workspaceId === MATERIAL_CARRIER_SCOPE) {
      return (await readExactZipEntryFromFile(source.outer, target.path)).toString('utf8');
    }
    const workspace = source.index.workspaces.find((item) => item.workspaceId === target.workspaceId);
    if (!workspace?.archivePath) throw new Error(`tiinex.material.workspace-unavailable:${target.workspaceId}`);
    return withZipFile(source.outer, outer => withZipEntryFile(outer, workspace.archivePath, async archive => (await readExactZipEntryFromFile(archive, target.path)).toString('utf8')));
  }

  provideDocumentLinks(document: vscode.TextDocument): vscode.DocumentLink[] {
    let current: { sourceKey: string; workspaceId: string; path: string };
    try { current = this.parseUri(document.uri); }
    catch { return []; }
    const links: vscode.DocumentLink[] = [];
    for (const item of markdownLinkTargets(document.getText())) {
      const resolved = resolveArtifactReference(current.workspaceId, current.path, item.target);
      let target: vscode.Uri | undefined;
      if (resolved.kind === 'external' && resolved.external) {
        try { target = vscode.Uri.parse(resolved.external, true); } catch { target = undefined; }
      } else if (resolved.kind === 'fragment') {
        target = document.uri.with({ fragment: resolved.fragment || '' });
      } else if ((resolved.kind === 'relative' || resolved.kind === 'workspace') && resolved.workspaceId && resolved.path) {
        const source = this.sources.get(current.sourceKey) || this.standaloneSources.get(current.sourceKey);
        if (source && artifactReferenceAvailable(resolved, source.availableTargets)) {
          target = this.targetUri(current.sourceKey, resolved.workspaceId, resolved.path, resolved.fragment || '');
        }
      }
      if (!target) continue;
      const range = new vscode.Range(document.positionAt(item.start), document.positionAt(item.end));
      links.push(new vscode.DocumentLink(range, target));
    }
    return links;
  }

  dispose(): void { this.disposed = true; for (const source of this.sources.values()) void rm(source.scratch, { recursive: true, force: true }).catch(error => console.warn('Tiinex preview scratch cleanup failed', error)); this.sources.clear(); this.standaloneSources.clear(); }

  private async source(index: IndexedCarrierPackage): Promise<MaterialSourceSnapshot> {
    const resolved = path.resolve(index.packagePath);
    if (this.disposed) throw new Error('tiinex.material.source-unavailable');
    if (!/^[a-f0-9]{64}$/i.test(index.sourceSha256 || '') || await incomingSourceStatus(index, { verifyBytes: true }) !== 'current') throw new Error('tiinex.material.source-changed');
    const key = index.sourceSha256.toLowerCase();
    const existing = this.sources.get(key);
    if (existing) return existing;
    const scratch = await mkdtemp(path.join(os.tmpdir(), 'tiinex-preview-'));
    let outer: string;
    try { outer = await copyQualifiedIncomingSnapshot(index, path.join(scratch, 'carrier.zip')); }
    catch (error) { await rm(scratch, { recursive: true, force: true }); throw error; }
    // Concurrent document opens and disposal must not orphan a copied carrier.
    const prior = this.sources.get(key);
    if (prior || this.disposed) {
      await rm(scratch, { recursive: true, force: true });
      if (prior && !this.disposed) return prior;
      throw new Error('tiinex.material.source-unavailable');
    }
    const availableTargets = new Set<string>();
    for (const file of index.carrierFiles) if (!file.directory) availableTargets.add(materialTargetKey(MATERIAL_CARRIER_SCOPE, file.path));
    for (const workspace of index.workspaces) {
      for (const file of workspace.files) if (!file.directory) availableTargets.add(materialTargetKey(workspace.workspaceId, file.path));
    }
    const source = { key, index, outer, scratch, availableTargets };
    this.sources.set(key, source);
    return source;
  }

  private targetUri(sourceKey: string, workspaceId: string, filePath: string, fragment = ''): vscode.Uri {
    const normalized = normalizePath(filePath);
    if (!sourceKey || !workspaceId || !normalized) throw new Error('tiinex.material.target-invalid');
    if (workspaceId !== MATERIAL_CARRIER_SCOPE && (!MATERIAL_WORKSPACE_ID.test(workspaceId) || workspaceId === '.' || workspaceId === '..')) {
      throw new Error('tiinex.material.workspace-id-invalid');
    }
    const scope = workspaceId === MATERIAL_CARRIER_SCOPE ? 'carrier' : `workspace/${workspaceId}`;
    return vscode.Uri.from({ scheme: MATERIAL_SCHEME, authority: sourceKey, path: `/${scope}/${normalized}`, fragment });
  }

  private parseUri(uri: vscode.Uri): { sourceKey: string; workspaceId: string; path: string } {
    if (uri.scheme !== MATERIAL_SCHEME || !uri.authority) throw new Error('tiinex.material.uri-invalid');
    const segments = normalizePath(uri.path).split('/');
    if (segments[0] === 'carrier' && segments.length > 1) {
      return { sourceKey: uri.authority, workspaceId: MATERIAL_CARRIER_SCOPE, path: segments.slice(1).join('/') };
    }
    if (segments[0] === 'workspace' && segments.length > 2 && MATERIAL_WORKSPACE_ID.test(segments[1]) && segments[1] !== '.' && segments[1] !== '..') {
      return { sourceKey: uri.authority, workspaceId: segments[1], path: segments.slice(2).join('/') };
    }
    throw new Error('tiinex.material.uri-invalid');
  }
}


class LocalArtifactLinkProvider implements vscode.DocumentLinkProvider {
  constructor(private readonly extensionPath: string) {}

  async provideDocumentLinks(document: vscode.TextDocument): Promise<vscode.DocumentLink[]> {
    const candidates = markdownLinkTargets(document.getText())
      .map((item) => ({ item, resolved: resolveArtifactReference('', 'artifact.md', item.target) }))
      .filter((entry) => entry.resolved.kind === 'workspace' && entry.resolved.workspaceId && entry.resolved.path);
    if (!candidates.length) return [];

    let choices: PackageWorkspaceChoice[] = [];
    try { choices = await loadLocalWorkspaceChoices(this.extensionPath); }
    catch { return []; }

    const links: vscode.DocumentLink[] = [];
    for (const { item, resolved } of candidates) {
      const matches = choices.filter((choice) => choice.workspaceId === resolved.workspaceId && choice.root);
      if (matches.length !== 1) continue;
      try {
        const absolute = safeTarget(path.resolve(matches[0].root), resolved.path!);
        const info = await stat(absolute);
        if (!info.isFile()) continue;
        const range = new vscode.Range(document.positionAt(item.start), document.positionAt(item.end));
        links.push(new vscode.DocumentLink(range, vscode.Uri.file(absolute).with({ fragment: resolved.fragment || '' })));
      } catch { /* exact qualified target is unavailable; do not guess */ }
    }
    return links;
  }
}


export class TiinexOperatorTrees implements vscode.Disposable {
  private readonly discoveryProvider = new SectionProvider(this, 'discovery');
  private readonly workspaceDiscoveryQualificationCache = new Map<string,string>();
  private readonly workspaceDiscoveryProvider = new WorkspaceDiscoveryTree(() => this.workspaceDiscoveryFolder(), folder => qualifiedStandaloneWorkspaces(this.extensionPath, folder, this.workspaceDiscoveryQualificationCache), () => this.workspaceDiscoveryDisplayOptions(), candidate => this.inspectDiscoveredWorkspace(candidate), (candidate, inspection, parent) => this.projectDiscoveredWorkspace(candidate, inspection, parent));
  private readonly workspaceDiscoveryView: vscode.TreeView<WorkspaceDiscoveryRow>;
  private standaloneWorkspaceBusy = false;
  private readonly standaloneIncoming = new Map<string, { candidate: StandaloneWorkspaceCandidate; choice: PackageWorkspaceChoice; scratch: string; archiveFiles?: PreparedStandaloneWorkspace['archiveFiles'] }>();
  private readonly incomingProvider = new SectionProvider(this, 'incoming');
  private readonly outgoingProvider = new SectionProvider(this, 'outgoing');
  private readonly transportProvider = new TransportProvider(this);
  private readonly previewProvider = new PreviewProvider();
  private readonly materialProvider = new MaterialProvider();
  private readonly localArtifactLinkProvider: LocalArtifactLinkProvider;
  private readonly discoveryView: vscode.TreeView<OperatorNode>;
  private readonly incomingView: vscode.TreeView<OperatorNode>;
  private readonly outgoingView: vscode.TreeView<OperatorNode>;
  private readonly transportView: vscode.TreeView<TransportNode>;
  private watcher: FSWatcher | null = null;
  private watcherTimer: NodeJS.Timeout | null = null;
  private workspaceWatcher: vscode.FileSystemWatcher[] = [];
  private workspaceWatcherTimer: NodeJS.Timeout | null = null;
  private discovered: Array<{ path: string; filename: string; mtimeMs: number; bytes: number }> = [];
  private readonly carrierCache = new Map<string, IndexedCarrierPackage>();
  private readonly deltaCache = new Map<string, Promise<PackageDeltaView>>();
  private readonly localLeafContextCache = new Map<string, { at: number; value: Promise<{ choice: PackageWorkspaceChoice; byPath: Map<string, IndexedArtifact>; leaves: Set<string> } | null> }>();
  private localWorkspaceChoicesCache: { at: number; value: Promise<PackageWorkspaceChoice[]> } | null = null;
  private readonly parentNodes: Record<OperatorSection, Map<string, OperatorNode>> = {
    discovery: new Map(),
    incoming: new Map(),
    outgoing: new Map()
  };
  private incoming: IncomingState[] = [];
  private readonly outgoingRetainedCarriers = new Map<string, IncomingState>();
  private readonly incomingPending = new Map<string, IncomingPendingState>();
  private incomingRestoreEpoch = 0;
  private readonly incomingReviewScheduler = new IncomingReviewScheduler();
  private readonly incomingReviewGeneration = new Map<string, number>();
  private readonly incomingWorkspacePickBusy = new Set<string>();
  /** One in-flight New Artifact interaction per host. Repeated clicks do not start new Core discovery. */
  private artifactAuthoringOpening = false;
  /** One interactive Role selection per host; repeated clicks must not spawn Core work. */
  private operatorPartyOpening = false;
  private readonly incomingReviewActions = new Set<string>();
  /** Presentation retry only; never qualified carrier truth or a review decision. */
  private readonly incomingPreviewRetryPaths = new Set<string>();
  private outgoing: OutgoingState | null = null;
  private outgoingFolderSelection = '';
  private outgoingLoading = false;
  private outgoingPreviewRevision = 0;
  private outgoingPreview: { revision: number; index: IndexedCarrierPackage } | null = null;
  private transport: TransportPackageState[] = [];
  private transportLoading = new Set<string>();
  private transportPreparedState: Record<string, TransportPreparedRecord> = {};
  private bootstrapCarrierBuildPending = false;
  private discoveryStartupLatestIdentity = '';
  private discoveryCutoffMs = 0;
  private readonly discoverySuppressedPaths = new Set<string>();
  private readonly authoringPanels = new Map<any, { workspaceId: string; root: string; schemaId: string; model: ArtifactAuthoringModel; targetDirectory: string; isLocal?: boolean; pendingAttachments?: import('./core/deferredFormAttachment').DeferredFormAttachment[]; post(type: string, payload: any): Promise<void> }>();

  constructor(private readonly context: vscode.ExtensionContext, private readonly extensionPath: string) {
    this.localArtifactLinkProvider = new LocalArtifactLinkProvider(extensionPath);
    this.discoveryView = vscode.window.createTreeView('tiinex.discovery', { treeDataProvider: this.discoveryProvider, showCollapseAll: true });
    this.workspaceDiscoveryView = vscode.window.createTreeView('tiinex.discoveryWorkspaces', { treeDataProvider: this.workspaceDiscoveryProvider, canSelectMany: true, showCollapseAll: true });
    this.incomingView = vscode.window.createTreeView('tiinex.incoming', { treeDataProvider: this.incomingProvider, showCollapseAll: true });
    this.outgoingView = vscode.window.createTreeView('tiinex.outgoing', { treeDataProvider: this.outgoingProvider, showCollapseAll: true });
    this.transportView = vscode.window.createTreeView('tiinex.transport', { treeDataProvider: this.transportProvider, showCollapseAll: true });
    context.subscriptions.push(this.workspaceDiscoveryView, this.workspaceDiscoveryProvider, this.discoveryView, this.incomingView, this.outgoingView, this.transportView, this.discoveryProvider, this.incomingProvider, this.outgoingProvider, this.transportProvider, this.previewProvider, this.materialProvider);
    context.subscriptions.push(vscode.workspace.registerTextDocumentContentProvider('tiinex-preview', this.previewProvider));
    context.subscriptions.push(vscode.workspace.registerTextDocumentContentProvider(MATERIAL_SCHEME, this.materialProvider));
    context.subscriptions.push(vscode.languages.registerDocumentLinkProvider({ scheme: MATERIAL_SCHEME }, this.materialProvider));
    context.subscriptions.push(vscode.languages.registerDocumentLinkProvider({ scheme: 'file', language: 'markdown' }, this.localArtifactLinkProvider));

    context.subscriptions.push(this.discoveryView.onDidChangeVisibility((event: { visible: boolean }) => {
      if (event.visible) void this.ensureDiscoveryFolderOnExpand();
    }));
    context.subscriptions.push(vscode.workspace.onDidChangeConfiguration((event: { affectsConfiguration(value: string): boolean }) => {
      if (event.affectsConfiguration('tiinex.discovery')) void this.restartDiscovery();
      if (event.affectsConfiguration('tiinex.workspaceDiscovery')) this.restartWorkspaceDiscovery();
    }));
    context.subscriptions.push(vscode.workspace.onDidChangeWorkspaceFolders(() => { this.invalidateSemanticDiscovery(); this.incomingProvider.refresh(); this.workspaceDiscoveryProvider.refresh(); }));
    context.subscriptions.push(vscode.workspace.onDidCreateFiles((event: { files: readonly vscode.Uri[] }) => { if (event.files.some((uri) => this.isTopicsUri(uri))) this.invalidateSemanticDiscovery(); }));
    context.subscriptions.push(vscode.workspace.onDidDeleteFiles((event: { files: readonly vscode.Uri[] }) => { if (event.files.some((uri) => this.isTopicsUri(uri))) this.invalidateSemanticDiscovery(); }));
    context.subscriptions.push(vscode.workspace.onDidRenameFiles((event: { files: readonly { oldUri: vscode.Uri; newUri: vscode.Uri }[] }) => { if (event.files.some((item) => this.isTopicsUri(item.oldUri) || this.isTopicsUri(item.newUri))) this.invalidateSemanticDiscovery(); }));
    context.subscriptions.push(vscode.workspace.onDidSaveTextDocument((document: vscode.TextDocument) => { if (this.isTopicsUri(document.uri)) this.invalidateSemanticDiscovery(); }));
    this.registerCommands();
  }

  private isTopicsUri(uri: vscode.Uri | undefined): boolean {
    if (!uri || uri.scheme !== 'file') return false;
    const normalized = uri.fsPath.replace(/\\/g, '/');
    return /(?:^|\/)\.topics(?:\/|$)/.test(normalized);
  }

  private invalidateSemanticDiscovery(): void {
    this.workspaceDiscoveryQualificationCache.clear();
    clearPackageBuilderDiscoveryCache();
    clearArtifactAuthoringCaches();
    this.localWorkspaceChoicesCache = null;
    this.localLeafContextCache.clear();
  }

  async start(): Promise<void> {
    await this.ensureTreePreferenceDefaults();
    // Clear the existing qualified Workspace rows once at startup, using the
    // same dismissal semantics as the manual Clear action. No source mutation.
    const autoClear = this.shouldAutoClearDiscovery();
    this.discoveryCutoffMs = autoClear ? Date.now() : 0;
    if (autoClear) await this.clearWorkspaceDiscovery();
    this.restartWorkspaceDiscovery();
    // Start the reusable Core-qualified Workspace projection before restoring
    // stored carriers, which may perform slow independent Core orientation.
    // This overlaps independent read-only work but does not skip qualification.
    // Cache invalidation still follows .topics and Workspace change events.
    void this.localWorkspaceChoices().catch(() => undefined);
    void loadArtifactAuthoringModel(this.extensionPath, 'tiinex.handoff.v1', 'continue-from-record').catch(() => undefined);
    await this.restoreTransportQueue();
    // A stored Incoming path is not qualified package truth. Display a Loading
    // card immediately and restore via Core after the rest of the host starts.
    this.primeIncomingRestore();
    void this.restoreIncomingQueue().catch((error) => {
      console.error('Tiinex Incoming startup restore blocked:', shortMessage(error));
    });
    await this.refreshDiscovery(false, false);
    this.discoveryStartupLatestIdentity = discoveryIdentity(this.discovered[0]);
    await this.restartDiscovery();
    await this.updateUiContexts();
    await this.resumeIncomingMultiRootSession();
  }

  async openIncoming(packagePath: string): Promise<void> { await this.setIncoming(packagePath); }

  async focus(section: OperatorSection): Promise<void> { await vscode.commands.executeCommand(`tiinex.${section}.focus`); }

  async beginHandoffAuthoring(): Promise<void> {
    await this.revealOutgoingPanel();
    if (!this.outgoing) {
      await this.newOutgoing();
      if (!this.outgoing) return;
    }
    if (!this.outgoing.workspaces.length && !await this.selectOutgoingWorkspaces()) return;
    const choices = this.outgoing.workspaces.map((workspace) => ({
      label: workspace.label || workspace.workspaceId,
      description: workspace.sourceLabel || workspace.workspaceId,
      workspaceId: workspace.workspaceId
    }));
    const selected = choices.length === 1
      ? choices[0]
      : await vscode.window.showQuickPick(choices, { title: 'New Handoff · Choose Workspace', canPickMany: false, ignoreFocusOut: true });
    if (selected) await this.newOutgoingHandoff(selected.workspaceId);
  }

  async initializeWorkspace(resource?: vscode.Uri): Promise<void> {
    try {
      if (!resource || resource.scheme !== 'file') throw new Error('tiinex.workspace-init.file-resource-required');
      const selected = await stat(resource.fsPath);
      const root = selected.isDirectory() ? resource.fsPath : path.dirname(resource.fsPath);
      const candidateRoots = (vscode.workspace.workspaceFolders || []).map((folder: vscode.WorkspaceFolder) => folder.uri.fsPath);
      const result = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Tiinex initializing Workspace', cancellable: false }, () => initializeWorkspaceDirectory(this.extensionPath, root, candidateRoots));
      if (result.status !== 'ready' || !result.writeReceipt?.path) {
        const detail = (result.findings || []).map((item) => `${item.code || 'finding'}: ${item.message || ''}`).join('\n');
        throw new Error(`tiinex.workspace-init.blocked:${result.status}${detail ? `\n${detail}` : ''}`);
      }
      await this.refreshDiscovery(false, false);
      const uri = vscode.Uri.file(result.writeReceipt.path);
      await vscode.window.showTextDocument(uri, { preview: false });
      await vscode.window.showInformationMessage(`Tiinex Workspace initialized: ${result.writeReceipt.workspaceRelativePath || result.path || path.basename(result.writeReceipt.path)}`);
    } catch (error) {
      await vscode.window.showErrorMessage(`Tiinex Workspace initialization blocked: ${shortMessage(error)}`);
    }
  }

  private async parentArtifactForResource(
    choice: PackageWorkspaceChoice,
    catalog: ArtifactAuthoringCatalog,
    resource?: vscode.Uri
  ): Promise<ArtifactDraftParent | null | undefined> {
    const root = choice.root;
    if (!resource || resource.scheme !== 'file') return this.pickArtifactParent(choice.workspaceId, catalog);
    const info = await stat(resource.fsPath);
    if (info.isDirectory()) return this.pickArtifactParent(choice.workspaceId, catalog);
    if (!info.isFile() || !/\.trace\.md$/i.test(path.basename(resource.fsPath))) return this.pickArtifactParent(choice.workspaceId, catalog);
    const relative = normalizePath(path.relative(root, resource.fsPath));
    if (!relative || relative.startsWith('../')) throw new Error('tiinex.authoring.selected-parent-outside-workspace');
    // A prior Core Parent catalog can predate a newly authored Evidence. The
    // host writes via Node fs, which does not necessarily emit VS Code's
    // onDidCreateFiles event. Reproject once on a miss: Core still decides
    // candidacy, and the selected Parent is independently audited before use.
    let exact = catalog.parents.find((item) => normalizePath(item.path) === relative);
    if (!exact) {
      invalidateArtifactAuthoringCatalog(this.extensionPath, root);
      const refreshed = await loadArtifactAuthoringCatalog(this.extensionPath, root);
      exact = refreshed.parents.find((item) => normalizePath(item.path) === relative);
    }
    if (!exact) throw new Error(`tiinex.authoring.selected-parent-unqualified:${relative}`);
    // Carry the exact selected bytes into the authoring session. Core Parent
    // qualification runs alongside the cached schema model in showArtifactAuthoring,
    // avoiding a serial pre-panel subprocess without weakening the same fail-closed gate.
    return { path: relative, markdown: await readFile(safeTarget(root, relative), 'utf8'), schemaId: exact.schemaId, workspaceId: choice.workspaceId, root, reference: relative };
  }

  private async targetDirectoryForResource(root: string, resource?: vscode.Uri): Promise<string> {
    if (!resource || resource.scheme !== 'file') return '';
    const info = await stat(resource.fsPath);
    const targetPath = info.isDirectory() ? resource.fsPath : path.dirname(resource.fsPath);
    const relative = normalizePath(path.relative(root, targetPath));
    if (relative.startsWith('../')) throw new Error('tiinex.authoring.target-directory-outside-workspace');
    return relative && relative !== '.' ? safeRelativePath(relative) : '.';
  }

  private async authoringPartyFieldAssists(
    workspace: OutgoingWorkspace,
    model: any,
    sourceRoots: Array<{ workspaceId: string; root: string }> = []
  ): Promise<any[]> {
    const affordances = (model?.sections || []).flatMap((section: any) => section.fields || [])
      .map((field: any) => field?.affordance ? { field, affordance: field.affordance } : null)
      .filter(Boolean);
    const needsPartyReferences = affordances.some((item: any) => artifactAuthoringCandidateCapability(item.affordance?.candidateSource) === 'party-reference');
    let endpoints: Array<{ label: string; authoringLabel: string; kind: 'role' | 'party' | 'unknown'; reference: string; workspaceId: string; path: string; schemaId: string; qualification: string }> = [];
    let endpointWorkspaces: Array<{ workspaceId: string; title?: string }> = [];
    if (needsPartyReferences) {
      // Party-reference authoring is Workspace-discovered identity/Role material,
      // not an Outgoing-source subset. Core owns current Role leaf / Identity
      // qualification; VS Code only supplies the same Workspace presentation used
      // by Outgoing and groups the already-qualified candidates for readability.
      const catalog = await this.outgoingPartyCatalog(true, { workspaceId: workspace.workspaceId, root: workspace.stagedRoot || workspace.root || sourceRoots.find(source => source.workspaceId === workspace.workspaceId)?.root || '' });
      endpointWorkspaces = catalog.workspaces;
      endpoints = catalog.endpointCandidates
        .map(item => ({ label: item.label, authoringLabel: item.authoringLabel || item.label, kind: item.kind, reference: item.reference || '', workspaceId: item.workspaceId, path: item.artifactPath, schemaId: item.schemaId, qualification: item.qualification }));
    }
    const modelFields = new Map<string, { required: boolean; allowedValues: string[] }>();
    for (const section of model?.sections || []) for (const field of section.fields || []) {
      const key = String(field?.key || '').trim();
      if (key && !modelFields.has(key)) modelFields.set(key, { required: field?.required === true, allowedValues: Array.isArray(field?.allowedValues) ? field.allowedValues.map(String) : [] });
    }
    return affordances
      .filter((item: any) => artifactAuthoringCandidateCapability(item.affordance?.candidateSource) === 'party-reference')
      .map((item: any) => {
        const selectionKey = String(item.affordance.selectionKey || item.field.key || '').trim();
        const compatible = endpoints.filter((endpoint) => partyReferenceCandidateSatisfiesAffordance(item.affordance.fills, endpoint, modelFields));
        const suggestions = presentPartyReferenceCandidates(compatible, endpointWorkspaces)
          .map((presented) => {
            const endpoint = presented.candidate;
            return {
              label: presented.label,
              value: endpoint.authoringLabel || endpoint.label,
              description: presented.description,
              groupLabel: presented.groupLabel,
              qualification: endpoint.qualification,
              schemaId: endpoint.schemaId,
              fills: Object.fromEntries(Object.entries(item.affordance.fills || {}).map(([target, source]) => [target, partyReferenceAuthoringFillValue(source, endpoint, modelFields.get(target))])),
              kind: endpoint.kind,
              reference: endpoint.reference || '',
              workspaceId: endpoint.workspaceId,
              path: endpoint.path
            };
          });
        return { field: selectionKey, suggestions };
      });
  }

  private transitionAuthoringPresentation(
    transitionDefinitions: Array<{ representationKey?: string; canonicalIdentifier: string; version?: string; label: string; purpose?: string; sourcePath?: string; identityQualification?: string; authoringProfile?: { state?: string; defaults?: Record<string, unknown>; boundary?: { explicitSelectionRequired?: boolean; recommendation?: string; executionAuthorized?: boolean } } }>
  ): { templates: any[]; selectedTemplateId: string; templateLabel: string } {
    return projectTransitionAuthoringPresets(transitionDefinitions);
  }

  async beginArtifactAuthoring(resource?: vscode.Uri, preselectedSchemaId = ''): Promise<void> {
    if (this.artifactAuthoringOpening) return;
    this.artifactAuthoringOpening = true;
    try { await this.beginArtifactAuthoringInternal(resource, preselectedSchemaId); }
    finally { this.artifactAuthoringOpening = false; }
  }

  private async beginArtifactAuthoringInternal(resource?: vscode.Uri, preselectedSchemaId = ''): Promise<void> {
    const started = Date.now();
    try {
      // Immediately show a host-owned progress signal. Core remains responsible for
      // Workspace and schema qualification; this only prevents a silent initial wait.
      const choice = await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: 'Tiinex · Preparing New Artifact', cancellable: false },
        async (progress) => {
          progress.report({ message: 'Qualifying local Workspace choices…' });
          return resource ? this.localWorkspaceForResource(resource) : this.pickLocalAuthoringWorkspace();
        }
      );
      console.info(`Tiinex New Artifact: Workspace choice ${Date.now() - started} ms`);
      if (!choice) return;
      const workspace = this.localOutgoingWorkspaceForChoice(choice) || this.workspaceFromLocalChoice(choice);
      const root = await this.ensureOutgoingAuthoringRoot(workspace);
      const likelyContinuation = Boolean(resource?.scheme === 'file' && /\.trace\.md$/i.test(path.basename(resource.fsPath)));
      const modelPrefetch = preselectedSchemaId
        ? loadArtifactAuthoringModel(this.extensionPath, preselectedSchemaId, likelyContinuation ? 'continue-from-record' : 'create-artifact').catch(() => undefined)
        : Promise.resolve(undefined);
      const targetDirectoryPromise = this.targetDirectoryForResource(root, resource);
      const catalogStarted = Date.now();
      const catalog = await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: 'Tiinex · Preparing New Artifact', cancellable: false },
        async (progress) => {
          progress.report({ message: 'Projecting Core-qualified schemas and Parents…' });
          return loadArtifactAuthoringCatalog(this.extensionPath, root);
        }
      );
      console.info(`Tiinex New Artifact: Core catalog ${Date.now() - catalogStarted} ms; elapsed ${Date.now() - started} ms`);
      let parentArtifact: ArtifactDraftParent | null | undefined;
      let schema = await this.pickArtifactSchema(catalog, preselectedSchemaId);
      if (!schema && preselectedSchemaId) {
        // Some schemas are qualified only as continuations because their exact
        // inherited creation shape requires an explicit Parent. Resolve that
        // Parent first, then ask Core for the continuation contract instead of
        // pretending the root-creation catalog is authoritative for this host action.
        parentArtifact = await this.parentArtifactForResource(choice, catalog, resource);
        if (parentArtifact === undefined) return;
        if (parentArtifact) {
          try {
            const continuationModel = await loadArtifactAuthoringModel(this.extensionPath, preselectedSchemaId, 'continue-from-record');
            if (continuationModel.status === 'ready') schema = { schemaId: preselectedSchemaId, label: continuationModel.label };
          } catch { /* fall through to the bounded Core-unqualified notice below */ }
        }
      }
      if (!schema) {
        if (preselectedSchemaId) await vscode.window.showWarningMessage(`Tiinex ${preselectedSchemaId} authoring is not currently qualified by Core for the selected context. No artifact was written.`);
        return;
      }
      // This is an authoring convenience AFTER deletion, never a pre-delete eligibility gate.
      // The three-way choice is displayed only for the qualified Reduction schema.
      const reductionSeed = schema.schemaId === 'tiinex.reduction.v1'
        ? await this.reductionSourceContextSeed(choice)
        : {};
      if (reductionSeed === null) return;
      if (parentArtifact === undefined) parentArtifact = await this.parentArtifactForResource(choice, catalog, resource);
      if (parentArtifact === undefined) return;
      await modelPrefetch;
      const targetDirectory = await targetDirectoryPromise;
      await this.showArtifactAuthoring(workspace, schema.schemaId, parentArtifact, {
        targetDirectory,
        seedValues: reductionSeed,
        attachAvailable: schema.schemaId === 'tiinex.handoff.v1' && Boolean(this.localOutgoingWorkspaceForChoice(choice)),
        attachDefault: false
      });
      console.info(`Tiinex New Artifact: panel ready after ${Date.now() - started} ms`);
    } catch (error) {
      const detail = shortMessage(error);
      if (detail.includes('tiinex.authoring.selected-parent-unqualified:')) {
        const choice = await vscode.window.showWarningMessage(
          'The selected file is not currently a Core-qualified Parent. Nothing was created. Choose a qualified Parent through the directory authoring flow, or repair the selected artifact first.',
          'Choose qualified Parent', 'Show Problems'
        );
        if (choice === 'Choose qualified Parent' && resource?.scheme === 'file') await this.beginArtifactAuthoringInternal(vscode.Uri.file(path.dirname(resource.fsPath)), preselectedSchemaId);
        else if (choice === 'Show Problems') await vscode.commands.executeCommand('workbench.actions.view.problems');
        return;
      }
      if (detail.includes('tiinex.authoring.parent-blocked:')) {
        const action = await vscode.window.showWarningMessage(
          `Selected Parent is not qualified for continuation. Core kept authoring fail-closed. Choose another Parent, or use Tiinex: Repair Artifact when Core exposes a deterministic repair.\n\n${detail.replace(/^tiinex\.authoring\.parent-blocked:[^\n]*/, '').trim()}`,
          'Show Problems'
        );
        if (action === 'Show Problems') await vscode.commands.executeCommand('workbench.actions.view.problems');
        return;
      }
      await vscode.window.showErrorMessage(`Tiinex artifact authoring blocked: ${detail}`);
    }
  }

  dispose(): void {
    this.incomingRestoreEpoch += 1;
    this.stopWatcher();
    this.stopWorkspaceWatcher();
    this.authoringPanels.clear();
    for (const item of this.standaloneIncoming.values()) if (item.scratch) void rm(item.scratch,{recursive:true,force:true}).catch(error=>console.warn(error));
    this.standaloneIncoming.clear();
  }

  async transportChildren(node?: TransportNode): Promise<TransportNode[]> {
    if (!node) {
      if (!this.transport.length && !this.transportLoading.size) return [transportMessageNode('No prepared carriers')];
      const roots = this.transport.map((item) => this.transportPackageNode(item));
      for (const packagePath of this.transportLoading) roots.unshift(new TransportNode({
        kind: 'message', id: `transport:loading:${packagePath}`, label: `Qualifying ${path.basename(packagePath)}…`,
        description: 'Core transport projection', tooltip: packagePath
      }));
      return roots;
    }
    if (node.data.kind !== 'package' || !node.data.packagePath) return [];
    const item = this.transport.find((entry) => path.resolve(entry.packagePath) === path.resolve(node.data.packagePath!));
    if (!item) return [];
    return this.visibleTransportRoutes(item).map((route) => this.transportRouteNode(item, route));
  }

  async children(section: OperatorSection, node?: OperatorNode): Promise<OperatorNode[]> {
    const children = section === 'discovery'
      ? await this.discoveryChildren(node)
      : section === 'incoming'
        ? await this.incomingChildren(node)
        : await this.outgoingChildren(node);
    const parents = this.parentNodes[section];
    if (!node) parents.clear();
    for (const child of children) {
      if (node) parents.set(child.id || child.data.id, node);
      else parents.delete(child.id || child.data.id);
    }
    return children;
  }

  parent(section: OperatorSection, node: OperatorNode): OperatorNode | undefined {
    return this.parentNodes[section].get(node.id || node.data.id);
  }

  private registerCommands(): void {
    const register = (id: string, fn: (...args: any[]) => any) => this.context.subscriptions.push(vscode.commands.registerCommand(id, fn));
    register('tiinex.operator.pickParty', () => this.pickOperatorParty());
    register('tiinex.discovery.selectFolder', () => this.selectDiscoveryFolder());
    register('tiinex.discoveryWorkspaces.selectFolder', () => this.selectWorkspaceDiscoveryFolder());
    register('tiinex.discoveryWorkspaces.refresh', () => this.refreshWorkspaceDiscovery());
    register('tiinex.discoveryWorkspaces.displayOptions', () => this.showWorkspaceDiscoveryDisplayOptions());
    register('tiinex.discoveryWorkspaces.clear', () => this.clearWorkspaceDiscovery());
    register('tiinex.discoveryWorkspaces.pack', (node?: WorkspaceDiscoveryRow) => this.packDiscoveredWorkspaces(node instanceof WorkspaceDiscoveryNode ? node : undefined));
    register('tiinex.discoveryWorkspaces.close', async (node?: WorkspaceDiscoveryRow) => {
      if (!(node instanceof WorkspaceDiscoveryNode)) return;
      try { await this.workspaceDiscoveryProvider.close(node); }
      catch (error) { await vscode.window.showWarningMessage(`Tiinex could not close Workspace Discovery row: ${shortMessage(error)}`); }
    });
    register('tiinex.discoveryWorkspaces.setIncoming', (node?: WorkspaceDiscoveryRow) => node instanceof WorkspaceDiscoveryNode && !node.projection ? this.receiveStandaloneWorkspace(node.candidate) : undefined);
    register('tiinex.discoveryWorkspaces.preview', (candidate: StandaloneWorkspaceCandidate, filePath: string) => this.previewDiscoveredWorkspace(candidate, filePath));
    register('tiinex.incoming.receiveWorkspace', () => this.receiveStandaloneWorkspace());
    register('tiinex.discovery.clear', () => this.clearDiscovery());
    register('tiinex.discovery.close', (node?: OperatorNode) => this.closeDiscovery(node?.data.packagePath || ''));
    register('tiinex.discovery.refresh', () => this.refreshDiscovery(true));
    register('tiinex.discovery.displayOptions', () => this.showDisplayOptions('discovery'));
    register('tiinex.discovery.toggleProjection', () => this.toggleProjection('discovery'));
    register('tiinex.discovery.toggleLineage', () => this.toggleLineage('discovery'));
    register('tiinex.discovery.toggleDelta', () => this.toggleDelta('discovery'));
    register('tiinex.discovery.setIncoming', (node?: OperatorNode) => this.setIncoming(node?.data.packagePath || ''));
    register('tiinex.incoming.refresh', () => this.refreshIncoming());
    register('tiinex.incoming.groundHandoff', (node?: OperatorNode) => this.groundIncomingHandoff(node));
    register('tiinex.incoming.openWorkspaceFolder', (node?: OperatorNode) => this.openIncomingWorkspaceFolder(node));
    register('tiinex.incoming.importWorkspace', (node?: OperatorNode) => this.importIncomingWorkspace(node));
    register('tiinex.incoming.convertWorkspace', (node?: OperatorNode) => this.convertConversationWorkspace(node));
    register('tiinex.incoming.close', (node?: OperatorNode) => this.closeIncoming(node?.data.packagePath || ''));
    register('tiinex.incoming.displayOptions', () => this.showDisplayOptions('incoming'));
    register('tiinex.incoming.toggleProjection', () => this.toggleProjection('incoming'));
    register('tiinex.incoming.toggleLineage', () => this.toggleLineage('incoming'));
    register('tiinex.incoming.toggleDelta', () => this.toggleDelta('incoming'));
    register('tiinex.incoming.mergeReplace', (node?: OperatorNode) => this.mergeReplaceIncoming(node));
    register('tiinex.incoming.merge', (node?: OperatorNode) => this.mergeReplaceIncoming(node, 'merge'));
    register('tiinex.incoming.replace', (node?: OperatorNode) => this.mergeReplaceIncoming(node, 'replace'));
    register('tiinex.incoming.accept', (node?: OperatorNode) => this.decideIncoming(node, 'accepted'));
    register('tiinex.incoming.reject', (node?: OperatorNode) => this.decideIncoming(node, 'rejected'));
    register('tiinex.transport.send', (node?: OperatorNode) => this.sendNodeToTransport(node));
    register('tiinex.transport.refresh', () => this.refreshTransportQueue(true));
    register('tiinex.transport.buildBootstrapReplacement', () => this.buildBootstrapCarrier('replacement'));
    register('tiinex.transport.buildEmptyHandoff', () => this.buildBootstrapCarrier('empty'));
    register('tiinex.transport.copyPackage', (node?: TransportNode) => this.revealTransportPackage(node));
    register('tiinex.transport.copyText', (node?: TransportNode) => this.copyTransportText(node));
    register('tiinex.transport.guidedEntry', (node?: TransportNode) => this.guidedEntryTransport(node));
    register('tiinex.transport.close', (node?: TransportNode) => this.closeTransport(node));
    register('tiinex.outgoing.new', () => this.newOutgoing());
    register('tiinex.outgoing.selectWorkspaces', () => this.selectOutgoingWorkspaces());
    register('tiinex.outgoing.refresh', () => this.refreshOutgoing());
    register('tiinex.outgoing.selectFolder', () => this.selectOutgoingFolder(this.outgoingFolder() || this.discoveryFolder() || undefined));
    register('tiinex.outgoing.close', () => this.closeOutgoing());
    register('tiinex.outgoing.bumpMajor', () => this.bumpOutgoingMajor());
    register('tiinex.outgoing.clearMajor', () => this.clearOutgoingMajor());
    register('tiinex.outgoing.displayOptions', () => this.showDisplayOptions('outgoing'));
    register('tiinex.outgoing.toggleProjection', () => this.toggleProjection('outgoing'));
    register('tiinex.outgoing.toggleLineage', () => this.toggleLineage('outgoing'));
    register('tiinex.outgoing.newHandoff', (node?: OperatorNode) => node?.data.section === 'incoming' ? this.newStandaloneHandoff(node) : this.newOutgoingHandoff(node?.data.workspaceId || ''));
    register('tiinex.outgoing.newHandoffFromArtifact', (node?: OperatorNode) => this.newOutgoingHandoffFromArtifact(node));
    register('tiinex.outgoing.previewDraft', (node?: OperatorNode) => this.previewDraft(node?.data.draftId || ''));
    register('tiinex.outgoing.writeDraft', (node?: OperatorNode) => this.writeDraft(node?.data.draftId || ''));
    register('tiinex.outgoing.includeRoute', (node?: OperatorNode) => this.setDraftRoute(node?.data.draftId || '', true));
    register('tiinex.outgoing.excludeRoute', (node?: OperatorNode) => this.setDraftRoute(node?.data.draftId || '', false));
    register('tiinex.outgoing.attachHandoff', (node?: OperatorNode) => this.attachOutgoingHandoffNode(node));
    register('tiinex.outgoing.attachHandoffFromWorkspace', (node?: OperatorNode) => this.attachHandoffFromWorkspace(node?.data.workspaceId || ''));
    register('tiinex.outgoing.detachHandoff', (node?: OperatorNode) => this.detachOutgoingHandoffNode(node));
    register('tiinex.outgoing.removeHandoffPointer', (node?: OperatorNode) => this.removeOutgoingHandoffPointer(node));
    register('tiinex.outgoing.copyTransportText', (node?: OperatorNode) => this.copyOutgoingTransportText(node));
    register('tiinex.outgoing.package', () => this.packageOutgoing());
    register('tiinex.outgoing.omitWorkspacePayload', (node?: OperatorNode) => this.setOutgoingWorkspacePayload(node?.data.workspaceId || '', false));
    register('tiinex.outgoing.embedWorkspacePayload', (node?: OperatorNode) => this.setOutgoingWorkspacePayload(node?.data.workspaceId || '', true));
    register('tiinex.outgoing.omitBootstrapPayload', () => this.setOutgoingBootstrapPayload(false));
    register('tiinex.outgoing.embedBootstrapPayload', () => this.setOutgoingBootstrapPayload(true));
    register('tiinex.tree.openArtifact', (node: OperatorNode) => this.openArtifactNode(node));
    register('tiinex.tree.openWorkspaceMarkdown', (node: OperatorNode) => this.openWorkspaceMarkdownNode(node));
    register('tiinex.workspace.initialize', (resource?: vscode.Uri) => this.initializeWorkspace(resource));
    register('tiinex.artifact.new', (resource?: vscode.Uri) => this.beginArtifactAuthoring(resource));
    register('tiinex.artifact.attachToForm', async (resource?: vscode.Uri) => {
      try { await attachFileToOpenForm(resource, [...this.authoringPanels].map(([panel, item]) => ({ panel, ...item })), this.extensionPath); }
      catch (error) { await vscode.window.showWarningMessage(`Tiinex Attach to Form blocked: ${shortMessage(error)}`); }
    });
    register('tiinex.artifact.moveRebase', async (resource?: vscode.Uri) => {
      try { await moveArtifactFromExplorer(this.extensionPath, resource, await this.localWorkspaceChoices()); }
      catch (error) { await vscode.window.showWarningMessage(`Tiinex Move/Rebase blocked: ${shortMessage(error)}`); }
    });
    register('tiinex.artifact.newFeedback', (resource?: vscode.Uri) => this.beginArtifactAuthoring(resource, 'tiinex.feedback.v1'));
    register('tiinex.artifact.newHandoff', (resource?: vscode.Uri) => this.beginArtifactAuthoring(resource, 'tiinex.handoff.v1'));
    register('tiinex.artifact.attachHandoff', (resource?: vscode.Uri) => this.attachHandoffFromExplorer(resource));
    if (extensionHostAcceptanceEnabled()) {
      register('tiinex.acceptance.configure', (value?: any) => configureExtensionHostAcceptance(value || {}));
      register('tiinex.acceptance.snapshot', () => this.extensionHostAcceptanceSnapshot());
      register('tiinex.acceptance.endpointCatalog', () => this.extensionHostAcceptanceEndpointCatalog());
      register('tiinex.acceptance.workspaceCatalog', () => this.extensionHostAcceptanceWorkspaceCatalog());
      register('tiinex.acceptance.authorHandoff', (value?: any) => this.extensionHostAcceptanceAuthorHandoff(value || {}));
      register('tiinex.acceptance.corruptParticipantSnapshot', () => this.corruptExtensionHostAcceptanceParticipantSnapshot());
    }

    // Compatibility-only command ids from the preparatory iteration. They stay hidden.
    register('tiinex.incoming.clear', () => this.clearIncoming());
    register('tiinex.incoming.mergeSelected', () => this.mergeReplaceIncoming(this.latestIncomingRootNode()));
    register('tiinex.incoming.mergeWorkspace', (node?: OperatorNode) => this.mergeReplaceIncoming(node));
    register('tiinex.outgoing.newBlank', () => this.newOutgoing());
    register('tiinex.outgoing.newFromIncoming', async () => { await this.newOutgoing(); if (this.outgoing) await this.selectOutgoingWorkspaces(); });
    register('tiinex.outgoing.addWorkspace', () => this.selectOutgoingWorkspaces());
  }

  private extensionHostAcceptanceSnapshot(): any {
    if (!extensionHostAcceptanceEnabled()) throw new Error('tiinex.extension-host.acceptance-disabled');
    return {
      incoming: this.incoming.map((item) => ({
        packagePath: item.index.packagePath,
        workspaceIds: item.index.workspaces.map((workspace) => workspace.workspaceId),
        routeCount: qualifiedRoutes(item.orientation).length,
        routes: qualifiedRoutes(item.orientation).map((route) => ({
          routeId: route.id,
          workspaceId: route.workspaceId,
          handoffPath: route.workspaceRelativeHandoffPath,
          pointerPath: route.pointerPath,
          from: route.from,
          to: route.to,
          grounding: item.groundingByRouteId.has(route.id)
            ? receivedGroundingProjection(item.groundingByRouteId.get(route.id))
            : null
        })),
        appliedWorkspaceIds: [...item.appliedWorkspaceIds].sort()
      })),
      outgoing: this.outgoing ? {
        packageParentPath: this.outgoing.packageParentPath,
        workspaces: this.outgoing.workspaces.map((item) => ({
          workspaceId: item.workspaceId,
          source: item.source,
          root: item.root,
          packagePath: item.packagePath || '',
          workspaceTargetPath: item.workspaceTargetPath || '',
          sourceQualification: item.sourceQualification,
          sourceQualificationDetail: item.sourceQualificationDetail || ''
        })),
        drafts: this.outgoing.drafts.map((item) => ({
          workspaceId: item.draft.workspaceId,
          path: item.draft.path,
          routeIncluded: item.routeIncluded,
          sourceKey: item.sourceKey,
          artifactSha256: item.artifactSha256,
          participantProjectionState: item.participantProjectionState,
          participantSelections: item.participantSelections.map((role) => ({ label: role.label, reference: role.reference, workspaceId: role.workspaceId, path: role.path })),
          participants: item.participants.map((role) => ({ label: role.label, reference: role.reference, workspaceId: role.workspaceId, path: role.path }))
        }))
      } : null,
      transport: this.transport.map((item) => ({
        packagePath: item.packagePath,
        filename: item.filename,
        sha256: item.sha256,
        genericTransportText: item.genericTransportText,
        routes: item.routes.map((route) => ({ ...route }))
      })),
      events: [...extensionHostAcceptanceEvents()]
    };
  }

  private async extensionHostAcceptanceWorkspaceCatalog(): Promise<any[]> {
    if (!extensionHostAcceptanceEnabled()) throw new Error('tiinex.extension-host.acceptance-disabled');
    const catalog = await loadLocalWorkspaceChoices(this.extensionPath);
    recordExtensionHostAcceptanceEvent('workspace-catalog', {
      count: catalog.length,
      candidates: catalog.map((item) => ({ workspaceId: item.workspaceId, root: item.root, workspaceTargetPath: item.workspaceTargetPath }))
    });
    return catalog;
  }

  private async extensionHostAcceptanceEndpointCatalog(): Promise<any[]> {
    if (!extensionHostAcceptanceEnabled()) throw new Error('tiinex.extension-host.acceptance-disabled');
    const workspace = this.outgoing?.workspaces?.[0];
    if (!workspace) throw new Error('tiinex.extension-host.outgoing-required');
    const catalog = await this.endpointCatalog(workspace);
    recordExtensionHostAcceptanceEvent('endpoint-catalog', {
      count: catalog.length,
      candidates: catalog.map((item) => ({ label: item.label, authoringLabel: item.authoringLabel, kind: item.kind, workspaceId: item.workspaceId, path: item.path, reference: item.reference }))
    });
    return catalog;
  }

  private async extensionHostAcceptanceAuthorHandoff(value: any = {}): Promise<any> {
    if (!extensionHostAcceptanceEnabled()) throw new Error('tiinex.extension-host.acceptance-disabled');
    if (!this.outgoing) throw new Error('tiinex.extension-host.outgoing-required');
    const workspaceId = String(value.workspaceId || this.outgoing.workspaces[0]?.workspaceId || '').trim();
    const workspace = this.outgoing.workspaces.find((item) => item.workspaceId === workspaceId);
    if (!workspace) throw new Error(`tiinex.extension-host.outgoing-workspace-required:${workspaceId}`);
    const root = await this.ensureOutgoingAuthoringRoot(workspace);
    const parentPath = normalizePath(String(value.parentPath || '.topics/tasks/extension-host-acceptance.trace.md').trim());
    const parentArtifact: ArtifactDraftParent = {
      path: parentPath,
      markdown: await readFile(safeTarget(root, parentPath), 'utf8'),
      workspaceId,
      root,
      reference: parentPath
    };
    parentArtifact.qualifiedRecord = await qualifyArtifactDraftParent(this.extensionPath, parentArtifact);
    const endpoints = await this.endpointCatalog(workspace);
    const fromLabel = String(value.fromLabel || 'Anchor').trim();
    const toLabel = String(value.toLabel || 'Kodax').trim();
    const returnToLabel = String(value.returnToLabel || 'Anchor').trim();
    const exactEndpoint = (label: string) => {
      const matches = endpoints.filter((item) => item.kind === 'role' && (item.authoringLabel === label || item.label === label) && item.reference);
      if (matches.length !== 1) throw new Error(`tiinex.extension-host.endpoint-not-exact:${label}:${matches.length}`);
      const item = matches[0];
      return { label: item.label, value: item.authoringLabel || item.label, kind: item.kind, reference: item.reference, workspaceId: item.workspaceId, path: item.path };
    };
    const fromEndpoint = exactEndpoint(fromLabel);
    const toEndpoint = exactEndpoint(toLabel);
    const returnToEndpoint = exactEndpoint(returnToLabel);
    const submission: ArtifactAuthoringSubmission = {
      workspaceId,
      title: String(value.title || 'Extension Host Authored Handoff').trim(),
      templateId: 'work',
      values: {
        Purpose: 'Exercise the production VS Code Handoff authoring, Attach, and Pack path in the real Extension Host.',
        From: fromEndpoint.label,
        'From Kind': fromEndpoint.kind,
        To: toEndpoint.label,
        'To Kind': toEndpoint.kind,
        Transfers: [{ name: 'host-authored-work', fields: { 'Transfer Kind': 'work-and-responsibility', Description: 'Exercise the bounded real-host authoring path with exact Core-projected endpoint reference authority.' } }],
        'Required Context': 'none',
        'Reference Context': 'none',
        'Retained Responsibilities': 'none',
        'Exclusions And Dependencies': 'none',
        'Signal Kind': 'return',
        'Signal Meaning': 'Return the bounded Extension Host acceptance result.',
        'Return To': returnToEndpoint.label,
        'Does Not Mean': 'This acceptance Handoff does not grant authority beyond the fixture.',
        'Must Not Be Used To Claim': 'Do not infer endpoint Role reference authority from labels alone.'
      },
      endpointSelections: { From: fromEndpoint, To: toEndpoint, 'Return To': returnToEndpoint },
      attachToOutgoing: true,
      closeWhenDone: true
    };
    const result = await this.createAuthoredArtifact(workspace, 'tiinex.handoff.v1', submission, parentArtifact, '', true);
    if (result.followUpError) throw new Error(`tiinex.extension-host.authored-handoff-follow-up:${result.followUpError}`);
    if (!result.attachedToOutgoing) throw new Error('tiinex.extension-host.authored-handoff-not-attached');
    recordExtensionHostAcceptanceEvent('handoff-authored', { workspaceId, path: result.draft.path, fromReference: fromEndpoint.reference, toReference: toEndpoint.reference, returnToReference: returnToEndpoint.reference });
    return { workspaceId, path: result.draft.path, title: result.draft.title, fromReference: fromEndpoint.reference, toReference: toEndpoint.reference, returnToReference: returnToEndpoint.reference };
  }

  private corruptExtensionHostAcceptanceParticipantSnapshot(): any {
    if (!extensionHostAcceptanceEnabled()) throw new Error('tiinex.extension-host.acceptance-disabled');
    if (!this.outgoing) throw new Error('tiinex.extension-host.outgoing-required');
    for (const item of this.outgoing.drafts) item.participants = [];
    recordExtensionHostAcceptanceEvent('participant-snapshot-corrupted', { routeCount: this.outgoing.drafts.length });
    this.outgoingProvider.refresh();
    return this.extensionHostAcceptanceSnapshot();
  }

  private async sendNodeToTransport(node?: OperatorNode): Promise<void> {
    const packagePath = String(node?.data.packagePath || '').trim();
    if (!packagePath) return;
    let routeSelector = '';
    const contextValue = String(node?.data.contextValue || '');
    if (node?.data.workspaceId && /ResolvedHandoff(?:Unavailable)?$/.test(contextValue)) {
      const pointerPath = String(node.data.groupName || '').replace(/^resolved-handoff:/, '');
      const link = this.packageHandoffLinks(node.data.section, node.data.workspaceId, packagePath)
        .find((item) => normalizePath(item.pointerPath) === normalizePath(pointerPath));
      if (link?.handoffPath) routeSelector = `${link.workspaceId}:${link.handoffPath}`;
    }
    await this.queueTransportPackage(packagePath, routeSelector, true);
  }

  private async buildBootstrapCarrier(kind: 'replacement' | 'empty'): Promise<void> {
    if (this.bootstrapCarrierBuildPending) return;
    this.bootstrapCarrierBuildPending = true;
    await this.updateUiContexts();
    try {
      const folder = this.outgoingFolder() || await this.selectOutgoingFolder(this.discoveryFolder() || undefined);
      if (!folder) return;
      await mkdir(folder, { recursive: true });
      const names = await readdir(folder);
      const filename = kind === 'replacement' ? nextBootstrapReplacementFilename(names) : nextEmptyHandoffFilename(names);
      const roots = (vscode.workspace.workspaceFolders || []).map((item: vscode.WorkspaceFolder) => item.uri.fsPath);
      const runtime = await prepareHostCoreRuntime(this.extensionPath, roots, nodeExecutable());
      try {
        const sourceRoot = String(runtime.compositionRoot || runtime.root || '').trim();
        if (!sourceRoot) throw new Error('tiinex.transport.bootstrap-carrier.runtime-root-unavailable');
        const bootstrapContentRoots = await selectedBootstrapContentRoots(this.extensionPath);
        const receipt = await manufactureHandoffPackage(runtime, [
          sourceRoot,
          '--carrier-mode', 'bootstrap',
          // Bootstrap-only carriers carry only dependency-mode registered reusable
          // content. Open project/business Workspace roots remain host context and
          // must never leak into a reusable cold-start bootstrap by being open.
          '--content-sources', bootstrapContentRoots.join(','),
          '--projected-filename', filename,
          '--output-dir', folder,
          ...(kind === 'replacement' ? ['--bootstrap-replacement'] : [])
        ]);
        const rawOutputPath = String(receipt?.primaryOutput?.path || '').trim();
        const outputPath = rawOutputPath ? path.resolve(rawOutputPath) : '';
        const transportText = String(receipt?.humanOutput?.normalInlineRouting?.content || '').trim();
        if (String(receipt?.status || '') !== 'ready' || String(receipt?.primaryOutput?.status || '') !== 'written' || !outputPath || !transportText) {
          throw new Error(`tiinex.transport.bootstrap-carrier.manufacture-blocked:${String(receipt?.status || 'unknown')}`);
        }
        if (path.dirname(outputPath) !== path.resolve(folder) || path.basename(outputPath) !== filename) throw new Error('tiinex.transport.bootstrap-carrier.output-identity-mismatch');
        const queueWarning = await this.queueBuiltTransportPackage(outputPath, false);
        const suffix = queueWarning ? ` Package built, but Transport queue qualification reported: ${queueWarning}` : '';
        await this.showPreparedTransportTab(outputPath, 'not-copied');
        if (suffix) await vscode.window.showWarningMessage(suffix);
      } finally { await runtime.dispose(); }
    } finally {
      this.bootstrapCarrierBuildPending = false;
      await this.updateUiContexts();
    }
  }

  private async restoreTransportQueue(): Promise<void> {
    this.transportPreparedState = this.context.workspaceState.get<Record<string, TransportPreparedRecord>>('tiinex.transport.prepared.v1', {}) || {};
    const stored = this.context.workspaceState.get<StoredTransportQueueItem[]>('tiinex.transport.queue.v1', []) || [];
    const restored: TransportPackageState[] = [];
    for (const record of stored) {
      const packagePath = String(record?.packagePath || '').trim();
      if (!packagePath) continue;
      try {
        restored.push(await this.qualifyTransportPackage(packagePath, Array.isArray(record.routeIds) ? record.routeIds : null, Number(record.addedAt || 0) || Date.now(), 'restore'));
      } catch {
        // Queue bookkeeping is presentation state only. Missing or no-longer-
        // qualified bytes are not retained as semantic package truth.
      }
    }
    this.transport = restored.sort((a, b) => b.addedAt - a.addedAt || a.filename.localeCompare(b.filename));
    await this.persistTransportQueue();
    this.transportProvider.refresh();
  }

  private primeIncomingRestore(): void {
    const stored = this.context.workspaceState.get<StoredIncomingQueueItem[]>('tiinex.incoming.queue.v1', []) || [];
    for (const record of incomingRestorationEntries(stored)) {
      const resolved = record.packagePath;
      if (!this.incomingPending.has(resolved)) this.incomingPending.set(resolved, {
        packagePath: resolved, filename: path.basename(resolved), mtimeMs: 0, bytes: 0, phase: 'loading',
        reviewDecision: record.reviewDecision
      });
    }
    this.incomingProvider.refresh();
  }

  private async restoreIncomingQueue(): Promise<void> {
    const epoch = this.incomingRestoreEpoch;
    const stored = this.context.workspaceState.get<StoredIncomingQueueItem[]>('tiinex.incoming.queue.v1', []) || [];
    for (const record of incomingRestorationEntries(stored)) {
      const packagePath = record.packagePath;
      if (epoch !== this.incomingRestoreEpoch) return;
      if (!this.incomingPending.has(packagePath)) continue; // closed during restoration
      try {
        const state = await this.qualifyIncoming(packagePath);
        if (epoch !== this.incomingRestoreEpoch) return;
        if (!this.incomingPending.has(packagePath)) continue;
        const decision = String(record?.reviewDecision || '') as IncomingReviewDecision;
        if (decision === 'accepted' || decision === 'rejected') state.reviewDecision = decision;
        this.incomingPending.delete(packagePath);
        this.incoming = [state, ...this.incoming.filter((item) => path.resolve(item.index.packagePath) !== packagePath)];
        this.sortIncomingByDiscoveryOrder();
        this.queueIncomingReviewReadiness(state);
      } catch (error) {
        if (epoch !== this.incomingRestoreEpoch) return;
        if (!this.incomingPending.has(packagePath)) continue;
        try {
          const info = await stat(packagePath);
          if (!info.isFile()) throw new Error('not a file');
          const presentation = presentOperatorError(error);
          this.incomingPending.set(packagePath, {
            packagePath, filename: path.basename(packagePath), mtimeMs: info.mtimeMs, bytes: info.size,
            phase: 'blocked', blockedSummary: presentation.summary, blockedDetail: incomingBlockedDetail(error, presentation.detail)
          });
        } catch {
          // The queue card remains closeable even if its Discovery source was
          // deleted while VS Code was closed. No old orientation is restored.
          this.incomingPending.set(packagePath, {
            packagePath, filename: path.basename(packagePath), mtimeMs: 0, bytes: 0,
            phase: 'blocked', blockedSummary: incomingSourceUnavailableMessage('missing'),
            blockedDetail: incomingSourceUnavailableMessage('missing')
          });
        }
      }
      if (epoch !== this.incomingRestoreEpoch) return;
      await this.persistIncomingQueue();
      this.incomingProvider.refresh();
      this.discoveryProvider.refresh();
      await this.updateUiContexts();
    }
  }

  private async persistIncomingQueue(): Promise<void> {
    const records = new Map<string, StoredIncomingQueueItem>();
    for (const state of this.incoming) records.set(path.resolve(state.index.packagePath), {
      packagePath: state.index.packagePath,
      ...(state.reviewDecision ? { reviewDecision: state.reviewDecision } : {})
    });
    for (const pending of this.incomingPending.values()) {
      const resolved = path.resolve(pending.packagePath);
      if (!records.has(resolved)) records.set(resolved, {
        packagePath: pending.packagePath,
        ...(pending.reviewDecision ? { reviewDecision: pending.reviewDecision } : {})
      });
    }
    await this.context.workspaceState.update('tiinex.incoming.queue.v1', [...records.values()]);
  }

  private async refreshTransportQueue(interactive = false): Promise<void> {
    const records = this.transport.map((item) => ({ packagePath: item.packagePath, routeIds: item.routeIds, addedAt: item.addedAt }));
    const refreshed: TransportPackageState[] = [];
    const failures: string[] = [];
    for (const record of records) {
      try { refreshed.push(await this.qualifyTransportPackage(record.packagePath, record.routeIds, record.addedAt, 'refresh')); }
      catch (error) { failures.push(`${path.basename(record.packagePath)}: ${shortMessage(error)}`); }
    }
    this.transport = refreshed.sort((a, b) => b.addedAt - a.addedAt || a.filename.localeCompare(b.filename));
    await this.persistTransportQueue();
    this.transportProvider.refresh();
    await this.updateUiContexts();
    if (interactive && failures.length) await vscode.window.showWarningMessage(`Tiinex Transport removed unqualified or unavailable queue items:\n${failures.join('\n')}`);
  }

  private async queueBuiltTransportPackage(packagePath: string, focus = false): Promise<string> {
    try {
      // A freshly manufactured package is still re-opened through Core before
      // Transport accepts it. Persisted host receipts are never semantic authority.
      await this.queueTransportPackage(packagePath, '', focus);
      return '';
    } catch (error) {
      return shortMessage(error);
    }
  }

  private async queueTransportPackage(packagePath: string, routeSelector = '', focus = false): Promise<void> {
    const resolved = path.resolve(String(packagePath || '').trim());
    if (!packagePath) throw new Error('tiinex.transport.package-path-required');
    this.transportLoading.add(resolved);
    this.transportProvider.refresh();
    try {
      const existing = this.transport.find((item) => path.resolve(item.packagePath) === resolved);
      const qualified = await this.qualifyTransportPackage(resolved, existing?.routeIds ?? null, existing?.addedAt || Date.now(), 'queue');
      if (routeSelector) {
        const route = this.transportRouteForSelector(qualified, routeSelector);
        if (!route) throw new Error(`tiinex.transport.route-unqualified:${routeSelector}`);
        qualified.routeIds = mergeTransportRouteSelection(existing?.routeIds, route.routeId);
      } else {
        qualified.routeIds = null;
      }
      this.transport = [qualified, ...this.transport.filter((item) => path.resolve(item.packagePath) !== resolved)]
        .sort((a, b) => b.addedAt - a.addedAt || a.filename.localeCompare(b.filename));
      await this.persistTransportQueue();
      this.transportProvider.refresh();
      await this.updateUiContexts();
      if (focus) await vscode.commands.executeCommand('tiinex.transport.focus');
    } finally {
      this.transportLoading.delete(resolved);
      this.transportProvider.refresh();
    }
  }

  private async qualifyTransportPackage(packagePath: string, routeIds: string[] | null, addedAt: number, source: 'queue' | 'refresh' | 'restore' = 'queue'): Promise<TransportPackageState> {
    const resolved = path.resolve(packagePath);
    const info = await stat(resolved);
    if (!info.isFile()) throw new Error('tiinex.transport.package-not-file');
    const sha256 = await sha256File(resolved);
    const afterHash = await stat(resolved);
    if (afterHash.size !== info.size || afterHash.mtimeMs !== info.mtimeMs || afterHash.ctimeMs !== info.ctimeMs) throw new Error('tiinex.transport.source-changed');
    const prepared = await preparePackageRuntimeWithRecovery(resolved, this.extensionPath, nodeExecutable());
    const runtime = prepared.runtime;
    try {
      const orientation = prepared.orientation;
      const orientationRoutes = qualifiedRoutes(orientation);
      const routes: TransportRouteState[] = [];
      let genericTransportText = '';
      let presentationLabel = '';

      if (!orientationRoutes.length) {
        // Pointerless/bootstrap carriers still have a Core-owned transport
        // projection. The host presents that exact generic text and never
        // invents Continue From or recipient semantics.
        const projection = await projectPackageTransport(runtime, resolved);
        if (projection.status !== 'ready') {
          const codes = [...(projection.findings || []), ...(projection.humanOutput?.findings || []), ...(projection.carrierInspection?.findings || [])]
            .map((finding) => String(finding?.code || '').trim()).filter(Boolean);
          throw new Error(`tiinex.transport.pointerless-projection-${projection.status || 'blocked'}${codes.length ? `;findings=${[...new Set(codes)].join(',')}` : ''}`);
        }
        genericTransportText = String(projection.humanOutput?.normalInlineRouting?.content || '');
        presentationLabel = String(projection.humanOutput?.presentation?.label || projection.humanOutput?.primary?.kind || '').trim();
        if (!genericTransportText) throw new Error('tiinex.transport.pointerless-output-incomplete');
      } else {
        // Orientation already qualifies the exact carried routes. Project each
        // explicit route directly. An unselected package-wide Handoff projection
        // may legitimately be blocked/ambiguous for multi-route carriers and must
        // not prevent Send to Transport from qualifying the exact route set.
        for (const item of orientationRoutes) {
          const workspaceId = String(item.workspaceId || '').trim();
          const handoffPath = normalizePath(String(item.workspaceRelativeHandoffPath || ''));
          const pointerPath = normalizePath(String(item.pointerPath || ''));
          if (!workspaceId || !handoffPath || !pointerPath) throw new Error('tiinex.transport.route-selector-unavailable');
          // Core orientation already owns the exact route coordinate. Reuse its
          // qualified Pointer path verbatim instead of synthesizing a host route id.
          const projection = await projectPackageTransport(runtime, resolved, pointerPath);
          if (projection.status !== 'ready') {
            const codes = [...(projection.findings || []), ...(projection.humanOutput?.findings || []), ...(projection.carrierInspection?.findings || [])]
              .map((finding) => String(finding?.code || '').trim()).filter(Boolean);
            throw new Error(`tiinex.transport.route-projection-${projection.status || 'blocked'}:${workspaceId}:${handoffPath}${codes.length ? `;findings=${[...new Set(codes)].join(',')}` : ''}`);
          }
          const selected = projection.humanOutput?.selectedRoute;
          const routeId = String(selected?.id || projection.humanOutput?.primary?.routeId || '').trim();
          const transportText = String(projection.humanOutput?.normalInlineRouting?.content || '');
          const recipientLabel = String(projection.humanOutput?.presentation?.recipientLabel || selected?.parties?.to || '').trim();
          if (!routeId || !transportText) throw new Error(`tiinex.transport.route-output-incomplete:${workspaceId}:${handoffPath}`);
          if (!presentationLabel) presentationLabel = String(projection.humanOutput?.primary?.kind || '').trim();
          routes.push({ routeId, workspaceId, handoffPath, recipientLabel, transportText });
        }
      }

      const qualifiedIds = new Set(routes.map((item) => item.routeId));
      const retainedRouteIds = routeIds === null ? null : (routeIds || []).filter((item) => qualifiedIds.has(item));
      recordExtensionHostAcceptanceEvent('transport-qualified', { source, packagePath: resolved, sha256, routeCount: routes.length });
      return {
        packagePath: resolved,
        filename: path.basename(resolved),
        bytes: info.size,
        sha256,
        presentationLabel: presentationLabel || 'qualified carrier',
        genericTransportText,
        routes,
        routeIds: retainedRouteIds,
        addedAt
      };
    } finally { await runtime.dispose(); }
  }

  private transportRouteForSelector(item: TransportPackageState, selector: string): TransportRouteState | undefined {
    const value = String(selector || '').trim();
    return item.routes.find((route) => route.routeId === value || `${route.workspaceId}:${normalizePath(route.handoffPath)}` === value);
  }

  private visibleTransportRoutes(item: TransportPackageState): TransportRouteState[] {
    const ids = selectedTransportRouteIds(item.routes.map((route) => route.routeId), item.routeIds);
    const visible = new Set(ids);
    return item.routes.filter((route) => visible.has(route.routeId));
  }

  private transportPackageNode(item: TransportPackageState): TransportNode {
    const routes = this.visibleTransportRoutes(item);
    const routeLess = item.routes.length === 0;
    const prepared = routeLess
      ? this.transportPrepared(item, '')
      : Boolean(routes.length && routes.every((route) => this.transportPrepared(item, route.routeId)));
    const description = routeLess
      ? `${item.presentationLabel}${prepared ? ' · prepared' : ''}`
      : `${item.presentationLabel} · ${routes.length} route${routes.length === 1 ? '' : 's'}${prepared ? ' · prepared' : ''}`;
    const node = new TransportNode({
      kind: 'package', id: `transport:package:${item.sha256}:${item.packagePath}`, label: item.filename,
      description, tooltip: `${item.packagePath}\nSHA-256 ${item.sha256}`, contextValue: bootstrapOnlyCarrierKind(item.filename) === 'replacement' ? 'tiinex.transportPackageBootstrapReplacement' : bootstrapOnlyCarrierKind(item.filename) === 'empty' ? 'tiinex.transportPackageBootstrapOnly' : routeLess ? 'tiinex.transportPackagePointerless' : 'tiinex.transportPackage', packagePath: item.packagePath
    }, routes.length ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.None);
    node.iconPath = prepared
      ? new vscode.ThemeIcon('pass-filled', new vscode.ThemeColor('testing.iconPassed'))
      : new vscode.ThemeIcon('archive');
    return node;
  }

  private transportRouteNode(item: TransportPackageState, route: TransportRouteState): TransportNode {
    const prepared = this.transportPrepared(item, route.routeId);
    const recipient = route.recipientLabel ? `To ${route.recipientLabel}` : 'Qualified route';
    const node = new TransportNode({
      kind: 'route', id: `transport:route:${item.sha256}:${route.routeId}`, label: recipient,
      description: prepared ? 'prepared' : route.workspaceId,
      tooltip: `${route.workspaceId}:${route.handoffPath}`, contextValue: 'tiinex.transportRoute', packagePath: item.packagePath, routeId: route.routeId
    });
    node.iconPath = prepared
      ? new vscode.ThemeIcon('pass-filled', new vscode.ThemeColor('testing.iconPassed'))
      : new vscode.ThemeIcon('send');
    return node;
  }

  private transportPrepared(item: TransportPackageState, routeId: string): boolean {
    const textRequired = Boolean(item.routes.length || item.genericTransportText);
    return transportPrepared(this.transportPreparedState[transportPreparedKey(item.sha256, routeId)], textRequired);
  }

  private async markTransportPrepared(item: TransportPackageState, routeId: string, field: keyof TransportPreparedRecord): Promise<void> {
    const routeIds = item.routes.length
      ? (routeId ? [routeId] : this.visibleTransportRoutes(item).map((route) => route.routeId))
      : [''];
    for (const id of routeIds) {
      const key = transportPreparedKey(item.sha256, id);
      const current = this.transportPreparedState[key] || { packagePrepared: false, textPrepared: false };
      this.transportPreparedState[key] = { ...current, [field]: true };
    }
    await this.context.workspaceState.update('tiinex.transport.prepared.v1', this.transportPreparedState);
    this.transportProvider.refresh();
  }

  private async revealTransportPackage(node?: TransportNode): Promise<void> {
    const item = this.transportItemForNode(node);
    if (!item) return;
    const routeId = node?.data.kind === 'route' ? String(node.data.routeId || '') : '';
    const target = path.resolve(item.packagePath);
    try {
      // Match the existing notification-level Open Folder behavior: open the
      // native containing folder and select the exact carrier file. The
      // Transport tree is a transport surface, not a second VS Code Explorer.
      await revealFileInNativeFolder(target);
      await this.markTransportPrepared(item, routeId, 'packagePrepared');
    } catch (error) {
      await vscode.window.showWarningMessage(`Tiinex could not reveal ${item.filename}: ${shortMessage(error)}`);
    }
  }

  private async guidedEntryTransport(node?: TransportNode): Promise<void> {
    const item = this.transportItemForNode(node);
    if (!item) return;
    // A package-level Guided Entry is independent of carried Handoff Pointers.
    // Even a single qualified Pointer cannot silently become a session route.
    const receipt = await this.guidedEntryTransportText(item);
    if (!receipt) return;
    if (receipt.status !== 'ready' || !receipt.clipboardText) throw new Error('tiinex.transport.independent-entry-qualification-mismatch');
    await vscode.env.clipboard.writeText(receipt.clipboardText);
    await this.markTransportPrepared(item, '', 'textPrepared');
    await showTransportCompletionTab(receipt, { clipboard: 'copied', expectedCarrierFilename: item.filename, expectedClipboardText: receipt.clipboardText });
  }

  private async copyTransportText(node?: TransportNode): Promise<void> {
    const item = this.transportItemForNode(node);
    if (!item) return;
    let routeId = node?.data.kind === 'route' ? String(node.data.routeId || '') : '';
    if (item.routes.length) {
      const visible = this.visibleTransportRoutes(item);
      let route = routeId ? visible.find((entry) => entry.routeId === routeId) : undefined;
      if (!route && visible.length === 1) route = visible[0];
      if (!route && visible.length > 1) {
        const selected = await vscode.window.showQuickPick(visible.map((entry) => ({
          label: entry.recipientLabel ? `To ${entry.recipientLabel}` : 'Qualified route',
          description: entry.workspaceId, detail: entry.handoffPath, route: entry
        })), { title: 'Guided Handoff · Choose Handoff route', canPickMany: false, ignoreFocusOut: true });
        route = selected?.route;
      }
      if (!route) return;
      routeId = route.routeId;
    }
    // Formal Handoffs already qualify What and Who/With via their pointer.
    // Only Where is selected here; no new purpose Entry or recipient authority.
    const isBootstrapOnly = !item.routes.length && Boolean(bootstrapOnlyCarrierKind(item.filename));
    const receipt = isBootstrapOnly
      ? await this.projectTransportReceipt(item.packagePath, {})
      : item.routes.length
        ? await this.guidedHandoffTransportText(item, routeId)
        : await this.guidedEntryTransportText(item);
    if (!receipt) return;
    if (receipt.status !== 'ready' || !receipt.clipboardText) throw new Error('tiinex.transport.exact-clipboard-qualification-mismatch');
    await vscode.env.clipboard.writeText(receipt.clipboardText);
    await this.markTransportPrepared(item, routeId, 'textPrepared');
    await showTransportCompletionTab(receipt, { clipboard: 'copied', expectedCarrierFilename: item.filename, expectedClipboardText: receipt.clipboardText });
  }

  private async projectTransportReceipt(
    packagePath: string,
    selection: {route?:string; entryId?:string; targetEntryId?:string; customInstruction?:string; primaryRole?:unknown; participants?:unknown[]} = {}
  ): Promise<TransportCompletionReceipt> {
    const roots = (vscode.workspace.workspaceFolders || []).map((folder: vscode.WorkspaceFolder) => folder.uri.fsPath);
    const runtime = await prepareHostCoreRuntime(this.extensionPath, roots, nodeExecutable());
    try { return await projectTransportCompletion(runtime, packagePath, selection); }
    finally { await runtime.dispose(); }
  }

  private async showPreparedTransportTab(packagePath: string, _clipboard: 'copied' | 'not-copied' | 'unknown' = 'unknown'): Promise<void> {
    // Packaging is not an explicit transport action. Never surprise the user
    // with a Preview/QuickPick when a long-running package build completes.
    // Guided Handoff / Guided Entry remain the only ways to open transport Preview.
    if (extensionHostAcceptanceEnabled()) {
      recordExtensionHostAcceptanceEvent('carrier-built-announcement', { outputPath:packagePath, label:'Transport ready', note:'No automatic transport preview' });
    }
  }

  private async guidedHandoffTransportText(item: TransportPackageState, routeId: string): Promise<TransportCompletionReceipt | null> {
    const roots = (vscode.workspace.workspaceFolders || []).map((folder: vscode.WorkspaceFolder) => folder.uri.fsPath);
    const runtime = await prepareHostCoreRuntime(this.extensionPath, roots, nodeExecutable());
    try {
      const catalog = await projectWorkspaceCarrierEntry(runtime, item.packagePath, '', '', null, [], routeId);
      if (catalog.status !== 'ready' || catalog.state !== 'catalog') throw new Error(`tiinex.transport.handoff-target-catalog-${catalog.reasonCode || catalog.status || 'blocked'}`);
      const targets = catalog.targets || [];
      // Keep the QuickPick selection structurally typed: otherwise TypeScript
      // may resolve the multi-selection overload and infer `selected` as an array.
      type HandoffTargetPick = vscode.QuickPickItem & { id: string; targetKind: string };
      const choices: HandoffTargetPick[] = targets.map((target) => ({
        label: String(target.label || target.canonicalTargetIdentifier || target.id || ''),
        description: String(target.targetKind || '').toLowerCase() === 'none' ? 'No environment-specific Target' :
          [String(target.provider || '').trim(), String(target.host || '').trim()].filter(Boolean).join(' · ') || String(target.sourceKind || ''),
        detail: String(target.summary || ''),
        id: String(target.id || ''), targetKind: String(target.targetKind || '')
      }));
      const selected = await vscode.window.showQuickPick<HandoffTargetPick>(choices, {
        title: 'Guided Handoff · Where',
        placeHolder: 'Choose the receiving environment; the Handoff Pointer already defines What and Who/With',
        canPickMany: false, ignoreFocusOut: true
      });
      if (!selected) return null;
      const targetEntryId = selected.targetKind.toLowerCase() === 'none' || selected.id.toUpperCase() === 'NONE' ? '' : selected.id;
      const receipt = await projectTransportCompletion(runtime, item.packagePath, { route: routeId, targetEntryId });
      if (receipt.status !== 'ready' || !receipt.clipboardText) throw new Error(`tiinex.transport.handoff-receipt-${receipt.reasonCode || receipt.status || 'blocked'}`);
      return receipt;
    } finally { await runtime.dispose(); }
  }

  private async guidedEntryTransportText(item: TransportPackageState): Promise<TransportCompletionReceipt | null> {
    const roots = (vscode.workspace.workspaceFolders || []).map((folder: vscode.WorkspaceFolder) => folder.uri.fsPath);
    const runtime = await prepareHostCoreRuntime(this.extensionPath, roots, nodeExecutable());
    try {
      const catalog = await projectWorkspaceCarrierEntry(runtime, item.packagePath, '', '', null, [], '', '', undefined, item.routes.length > 0);
      if (catalog.status !== 'ready' || !catalog.modes?.length) throw new Error(`tiinex.transport.guided-entry-catalog-${catalog.reasonCode || catalog.status || 'blocked'}`);
      const showBuiltInEntries = vscode.workspace.getConfiguration('tiinex').get<boolean>('guidedEntry.showBuiltInEntries', true);
      const visibleEntries = catalog.modes.filter((mode) => showBuiltInEntries || String(mode.sourceKind || '') !== 'native');
      const modeSelection = await vscode.window.showQuickPick(visibleEntries.map((mode) => ({
        label: String(mode.label || mode.id || ''),
        description: mode.requiresInstruction
          ? 'Custom operator instruction'
          : String(mode.sourceKind || '') === 'native'
            ? 'Built-in Entry'
            : String(mode.sourceKind || '') === 'carried'
              ? `Carried Entry · ${String(mode.workspaceId || 'Workspace')}`
              : '',
        detail: String(mode.summary || ''),
        mode: String(mode.id || '')
      })), {
        title: 'Guided Entry · What',
        placeHolder: 'Choose how the cold-started Role should enter the carried context',
        canPickMany: false,
        ignoreFocusOut: true
      });
      if (!modeSelection) return null;

      let customInstruction = '';
      if (modeSelection.mode === 'CUSTOM') {
        const entered = await vscode.window.showInputBox({
          title: 'Guided Entry · Custom instruction',
          prompt: 'Describe what the cold-started session should do after bootstrap.',
          placeHolder: 'Session intent…',
          ignoreFocusOut: true
        });
        if (!entered?.trim()) return null;
        customInstruction = entered.trim();
      }

      const targetProjection = await projectWorkspaceCarrierEntry(runtime, item.packagePath, modeSelection.mode, customInstruction, null, [], '', '', undefined, item.routes.length > 0);
      if (targetProjection.status !== 'ready') throw new Error(`tiinex.transport.guided-entry-target-catalog-${targetProjection.reasonCode || targetProjection.status || 'blocked'}`);
      const targetOptions = targetProjection.targetOptions || [];
      let targetEntryId = '';
      // Always show WHERE for a bootstrap-only Entry, even when the currently
      // qualified content sources expose only Generic/no target. Never invent
      // provider targets just because the operator is using a certain host.
      if (targetOptions.length) {
        const targetSelection = await vscode.window.showQuickPick(targetOptions.map((target) => ({
          label: String(target.label || target.canonicalTargetIdentifier || target.id || ''),
          description: String(target.targetKind || '').toLocaleLowerCase() === 'none'
            ? 'No environment-specific Target Entry'
            : [String(target.provider || '').trim(), String(target.host || '').trim()].filter(Boolean).join(' · ') || String(target.sourceKind || ''),
          detail: String(target.summary || ''),
          targetEntryId: String(target.id || ''),
          targetKind: String(target.targetKind || '')
        })), {
          title: 'Guided Entry · Where (optional)',
          placeHolder: `Choose the execution target for ${String(modeSelection.label || modeSelection.mode || 'this Entry')}`,
          canPickMany: false,
          ignoreFocusOut: true
        });
        if (!targetSelection) return null;
        if (targetSelection.targetKind.toLocaleLowerCase() !== 'none' && targetSelection.targetEntryId.toLocaleUpperCase() !== 'NONE') targetEntryId = targetSelection.targetEntryId;
      }

      const partyCatalog = await this.qualifiedPartyCatalog(runtime, {
        localSources: roots.map(root => ({ root })),
        carrierSources: [{ packagePath: item.packagePath }]
      });
      const roleWorkspaces = partyCatalog.workspaces;
      const candidates = partyCatalog.roleCandidates.map(candidate => ({
        label: candidate.label,
        authoringLabel: candidate.authoringLabel || candidate.label,
        kind: 'role' as const,
        reference: candidate.reference,
        workspaceId: candidate.workspaceId,
        path: candidate.artifactPath,
        root: candidate.sourceKind === 'local' ? candidate.sourceCoordinate : '',
        sourceKind: candidate.sourceKind,
        assignmentQualification: candidate.assignmentQualification,
        assignmentModes: candidate.assignmentModes
      }));

      // Core's Role catalogue exposes readable material, not automatic holder
      // authority. New runtimes also project the canonical assignment modes.
      // An older runtime's missing projection is left to final Core validation.
      const primaryCandidates = candidates.filter(candidate => roleAllowsAssignment(candidate, 'explicit-session'));
      const primaryRoleGroups = groupPartyReferenceCandidates(primaryCandidates, roleWorkspaces);
      const primaryItems: Array<vscode.QuickPickItem & { candidate: typeof candidates[number] | null }> = [
        { label: 'None', description: 'No Session Role binding', candidate: null }
      ];
      for (const group of primaryRoleGroups) {
        primaryItems.push({ label: group.label, kind: vscode.QuickPickItemKind.Separator, candidate: null });
        for (const item of group.items) primaryItems.push({ label: item.label, description: item.description, candidate: item.candidate });
      }
      const primarySelection = await vscode.window.showQuickPick(primaryItems, {
        title: 'Guided Entry · Primary Role (optional)',
        placeHolder: 'Optional Role the receiving LLM session should operate as',
        canPickMany: false,
        ignoreFocusOut: true
      });
      if (!primarySelection) return null;
      const primary = primarySelection.candidate || null;
      const operatorParty = await resolveOperatorParty(this.extensionPath, undefined, () => this.localWorkspaceChoices());
      const selectedParticipants: Array<{ label: string; reference: string; workspaceId: string; path: string }> = [];
      const excluded = new Set([roleCandidateKey(primary)].filter(Boolean));
      for (;;) {
        const available = candidates.filter((candidate) => !excluded.has(roleCandidateKey(candidate)) && !selectedParticipants.some((item) => roleCandidateKey(item) === roleCandidateKey(candidate)));
        if (!available.length) break;
        const operatorParticipant = operatorParty.state === 'resolved' && operatorParty.kind === 'role'
          ? available.find((candidate) => candidate.workspaceId === operatorParty.workspaceId && normalizePath(candidate.path) === normalizePath(operatorParty.artifactPath))
          : undefined;
        const participantItems: Array<vscode.QuickPickItem & { candidate: typeof candidates[number] | null }> = [
          { label: 'No more participants', description: 'Finish participant selection', candidate: null }
        ];
        for (const group of groupPartyReferenceCandidates(available, roleWorkspaces)) {
          participantItems.push({ label: group.label, kind: vscode.QuickPickItemKind.Separator, candidate: null });
          for (const item of group.items) participantItems.push({
            label: item.label,
            description: item.description,
            detail: item.candidate === operatorParticipant ? 'Suggested by tiinex.operator.party' : undefined,
            candidate: item.candidate
          });
        }
        const participantSelection = await vscode.window.showQuickPick(participantItems, {
          title: 'Guided Entry · Participants',
          placeHolder: 'Add another Role or choose No more participants',
          canPickMany: false,
          ignoreFocusOut: true
        });
        if (!participantSelection || !participantSelection.candidate) break;
        selectedParticipants.push({
          label: participantSelection.candidate.label,
          reference: participantSelection.candidate.reference,
          workspaceId: participantSelection.candidate.workspaceId,
          path: participantSelection.candidate.path
        });
        excluded.add(roleCandidateKey(participantSelection.candidate));
      }

      // A participant selection by itself is grounding-only. Explicitly ask
      // whether the operator personally exercises one selected Role; never
      // infer that from the number of participants or the VS Code account.
      let operatorParticipantKey = '';
      const operatorAssignable = selectedParticipants.filter(participant => {
        const candidate = candidates.find(item => roleCandidateKey(item) === roleCandidateKey(participant));
        return candidate && roleAllowsAssignment(candidate, 'explicit-participation');
      });
      if (operatorAssignable.length) {
        const operatorChoices: Array<vscode.QuickPickItem & { roleKey: string }> = [
          { label: 'None — context only', description: 'Do not assign a participant Role to the chat operator', roleKey: '' },
          ...operatorAssignable.map((participant) => ({ label: participant.label, description: 'I personally participate as this Role in the receiving chat', roleKey: roleCandidateKey(participant) }))
        ];
        const operatorChoice = await vscode.window.showQuickPick(operatorChoices, {
          title: 'Guided Entry · Chat operator participation',
          placeHolder: 'Optional explicit participant Role for the receiving chat operator',
          canPickMany: false,
          ignoreFocusOut: true
        });
        if (!operatorChoice) return null;
        operatorParticipantKey = operatorChoice.roleKey;
      }

      const primaryInput = primary ? { label: primary.label, authoringLabel: primary.authoringLabel || primary.label, reference: primary.reference, workspaceId: primary.workspaceId, path: primary.path } : null;
      const participantInputs = selectedParticipants.map((participant) => ({ label: participant.label, reference: participant.reference, workspaceId: participant.workspaceId, path: participant.path, operatorParticipant: Boolean(operatorParticipantKey && roleCandidateKey(participant) === operatorParticipantKey) }));
      let qualifiedPrimaryInput = primaryInput;
      let qualifiedParticipantInputs = participantInputs;
      let rendered = await projectWorkspaceCarrierEntry(runtime, item.packagePath, modeSelection.mode, customInstruction, primaryInput, participantInputs, '', targetEntryId, undefined, item.routes.length > 0);
      if (rendered.status !== 'ready' && ['session-role-material-unresolved', 'participant-role-material-unresolved'].includes(String(rendered.reasonCode || ''))) {
        const selected = [
          ...(primary ? [primary] : []),
          ...selectedParticipants
        ];
        const pinnedByIdentity = new Map<string, string>();
        for (const role of selected) {
          const key = roleCandidateKey(role);
          if (!key || pinnedByIdentity.has(key)) continue;
          const candidate = candidates.find((item) => roleCandidateKey(item) === key);
          if (!candidate) throw new Error(`tiinex.transport.guided-entry.role-candidate-unavailable:${role.label}`);
          if (candidate.sourceKind !== 'local' || !candidate.root) continue;
          const reference = await qualifiedGitHubBlobReference(candidate.root, candidate.path);
          pinnedByIdentity.set(key, reference);
        }
        const pinnedPrimary = primary ? { ...primaryInput!, reference: pinnedByIdentity.get(roleCandidateKey(primary)) || primary.reference } : null;
        const pinnedParticipants = participantInputs.map((participant) => ({ ...participant, reference: pinnedByIdentity.get(roleCandidateKey(participant)) || participant.reference }));
        rendered = await projectWorkspaceCarrierEntry(runtime, item.packagePath, modeSelection.mode, customInstruction, pinnedPrimary, pinnedParticipants, '', targetEntryId, undefined, item.routes.length > 0);
        qualifiedPrimaryInput = pinnedPrimary;
        qualifiedParticipantInputs = pinnedParticipants;
      }
      if (rendered.status !== 'ready' || !rendered.transportText) throw new Error(`tiinex.transport.guided-entry-render-${rendered.reasonCode || rendered.status || 'blocked'}`);
      const receipt = await projectTransportCompletion(runtime, item.packagePath, {
        independentEntry: item.routes.length > 0, entryId: modeSelection.mode, targetEntryId, customInstruction,
        primaryRole: qualifiedPrimaryInput,
        participants: qualifiedParticipantInputs
      });
      if (receipt.status !== 'ready' || !receipt.clipboardText) throw new Error(`tiinex.transport.guided-entry-receipt-${receipt.reasonCode || receipt.status || 'blocked'}`);
      return receipt;
    } finally { await runtime.dispose(); }
  }

  private closeTransport(node?: TransportNode): void {
    const item = this.transportItemForNode(node);
    if (!item) return;
    this.transport = this.transport.filter((entry) => path.resolve(entry.packagePath) !== path.resolve(item.packagePath));
    void this.persistTransportQueue().then(() => this.updateUiContexts());
    this.transportProvider.refresh();
  }

  private transportItemForNode(node?: TransportNode): TransportPackageState | undefined {
    const packagePath = String(node?.data.packagePath || '').trim();
    if (!packagePath) return undefined;
    return this.transport.find((item) => path.resolve(item.packagePath) === path.resolve(packagePath));
  }

  private async persistTransportQueue(): Promise<void> {
    const records: StoredTransportQueueItem[] = this.transport.map((item) => ({ packagePath: item.packagePath, routeIds: item.routeIds, addedAt: item.addedAt }));
    await this.context.workspaceState.update('tiinex.transport.queue.v1', records);
  }

  private config(): vscode.WorkspaceConfiguration { return vscode.workspace.getConfiguration('tiinex'); }
  private discoveryFolder(): string { return String(this.config().get('discovery.folder', '') || '').trim(); }
  private outgoingFolder(): string { return String(this.outgoingFolderSelection || this.config().get('outgoing.folder', '') || '').trim(); }
  private projection(section: OperatorSection): TreeProjectionMode { return this.context.workspaceState.get<TreeProjectionMode>(`tiinex.tree.${section}.projection`, 'files'); }
  private lineage(section: OperatorSection): TreeLineageMode { return this.context.workspaceState.get<TreeLineageMode>(`tiinex.tree.${section}.lineage`, 'lineage'); }
  private delta(section: OperatorSection): boolean { return section !== 'outgoing' && this.context.workspaceState.get<boolean>(`tiinex.tree.${section}.delta`, false); }

  private latestPackagesOnly(): boolean { return this.context.workspaceState.get<boolean>('tiinex.tree.discovery.latestPackagesOnly', false); }
  private hidePackageSuffix(): boolean { return this.context.workspaceState.get<boolean>('tiinex.tree.discovery.hidePackageSuffix', false); }

  private async ensureTreePreferenceDefaults(): Promise<void> {
    const version = this.context.workspaceState.get<number>('tiinex.tree.preferenceVersion', 0);
    if (version >= 2) return;
    for (const section of ['discovery', 'incoming', 'outgoing'] as OperatorSection[]) {
      await this.context.workspaceState.update(`tiinex.tree.${section}.projection`, 'files');
      await this.context.workspaceState.update(`tiinex.tree.${section}.lineage`, 'lineage');
      if (section !== 'outgoing') await this.context.workspaceState.update(`tiinex.tree.${section}.delta`, false);
    }
    await this.context.workspaceState.update('tiinex.tree.preferenceVersion', 2);
  }

  private modeLabel(section: OperatorSection): string {
    const projection = this.projection(section) === 'files' ? 'Files' : 'Logical';
    const lineage = this.lineage(section) === 'lineage' ? 'Lineage' : 'Leaves';
    const delta = this.delta(section) ? ' · Delta' : '';
    return `${projection} · ${lineage}${delta}`;
  }

  private async showDisplayOptions(section: OperatorSection): Promise<void> {
    type DisplayOption = vscode.QuickPickItem & { key: 'files' | 'lineage' | 'delta' | 'latestPackages' | 'hidePackageSuffix' };
    const currentFiles = this.projection(section) === 'files';
    const currentLineage = this.lineage(section) === 'lineage';
    const currentDelta = this.delta(section);
    const items: DisplayOption[] = [
      { key: 'files', label: '$(list-tree) Files projection', description: currentFiles ? 'On' : 'Off', detail: 'Unchecked shows the compact Logical projection.', picked: currentFiles },
      { key: 'lineage', label: '$(references) Full lineage', description: currentLineage ? 'On' : 'Off', detail: 'Unchecked shows lineage leaves only.', picked: currentLineage }
    ];
    if (section !== 'outgoing') items.push({ key: 'delta', label: '$(diff) Delta only', description: currentDelta ? 'On' : 'Off', detail: 'Unchecked shows every qualified carried Workspace/artifact.', picked: currentDelta });
    if (section === 'discovery') items.push(
      { key: 'latestPackages', label: '$(filter) Latest packages only', description: this.latestPackagesOnly() ? 'On' : 'Off', detail: 'Show terminal carrier branches of the latest Major per filename prefix.', picked: this.latestPackagesOnly() },
      { key: 'hidePackageSuffix', label: '$(symbol-file) Hide package suffix', description: this.hidePackageSuffix() ? 'On' : 'Off', detail: 'Hide .handoff-package.zip in display labels only.', picked: this.hidePackageSuffix() }
    );
    const selected = await vscode.window.showQuickPick(items, {
      title: `${section === 'discovery' ? 'Discovery: Packages' : section[0].toUpperCase() + section.slice(1)} Display Options`,
      placeHolder: 'Toggle view options, then press Enter',
      canPickMany: true,
      ignoreFocusOut: true
    });
    if (!selected) return;
    const enabled = new Set(selected.map((item) => item.key));
    const nextProjection: TreeProjectionMode = enabled.has('files') ? 'files' : 'logical';
    const nextLineage: TreeLineageMode = enabled.has('lineage') ? 'lineage' : 'leaves';
    const nextDelta = section !== 'outgoing' && enabled.has('delta');
    const deltaChanged = section !== 'outgoing' && nextDelta !== currentDelta;
    await this.context.workspaceState.update(`tiinex.tree.${section}.projection`, nextProjection);
    await this.context.workspaceState.update(`tiinex.tree.${section}.lineage`, nextLineage);
    if (section !== 'outgoing') await this.context.workspaceState.update(`tiinex.tree.${section}.delta`, nextDelta);
    if (section === 'discovery') {
      await this.context.workspaceState.update('tiinex.tree.discovery.latestPackagesOnly', enabled.has('latestPackages'));
      await this.context.workspaceState.update('tiinex.tree.discovery.hidePackageSuffix', enabled.has('hidePackageSuffix'));
    }
    if (deltaChanged) this.deltaCache.clear();
    this.refresh(section);
    await this.updateUiContexts();
  }

  private async toggleDelta(section: 'discovery' | 'incoming'): Promise<void> {
    await this.context.workspaceState.update(`tiinex.tree.${section}.delta`, !this.delta(section));
    this.deltaCache.clear();
    (section === 'discovery' ? this.discoveryProvider : this.incomingProvider).refresh();
    await this.updateUiContexts();
  }

  private async toggleProjection(section: OperatorSection): Promise<void> {
    const next: TreeProjectionMode = this.projection(section) === 'logical' ? 'files' : 'logical';
    await this.context.workspaceState.update(`tiinex.tree.${section}.projection`, next);
    this.refresh(section);
    await this.updateUiContexts();
  }

  private async toggleLineage(section: OperatorSection): Promise<void> {
    const next: TreeLineageMode = this.lineage(section) === 'leaves' ? 'lineage' : 'leaves';
    await this.context.workspaceState.update(`tiinex.tree.${section}.lineage`, next);
    this.refresh(section);
    await this.updateUiContexts();
  }

  private refresh(section?: OperatorSection): void {
    if (!section || section === 'discovery') this.discoveryProvider.refresh();
    if (!section || section === 'incoming') this.incomingProvider.refresh();
    if (!section || section === 'outgoing') this.outgoingProvider.refresh();
  }

  private async updateUiContexts(): Promise<void> {
    const hasIncoming = this.incoming.length > 0 || this.incomingPending.size > 0 || this.standaloneIncoming.size > 0;
    const hasOutgoing = Boolean(this.outgoing);
    const canPackage = Boolean(this.outgoing && this.outgoing.workspaces.length && this.outgoing.drafts.some((item) => item.writtenPath && item.routeIncluded));
    const canBumpMajor = Boolean(this.outgoing && !this.outgoing.packageMajorReason);
    const majorSelected = Boolean(this.outgoing?.packageMajorReason);
    const pairs: Array<[string, boolean | string]> = [
      ['tiinex.discovery.hasFolder', Boolean(this.discoveryFolder())],
      ['tiinex.discovery.hasPackages', this.visibleDiscoveredPackages().length > 0],
      ['tiinex.incoming.hasPackage', hasIncoming],
      ['tiinex.outgoing.hasContext', hasOutgoing],
      ['tiinex.outgoing.canPackage', canPackage],
      ['tiinex.outgoing.canBumpMajor', canBumpMajor],
      ['tiinex.outgoing.majorSelected', majorSelected],
      ['tiinex.transport.bootstrapCarrierBuilding', this.bootstrapCarrierBuildPending],
      ['tiinex.incoming.reviewActionPending', this.incomingReviewActions.size > 0],
      ['tiinex.discovery.projection', this.projection('discovery')],
      ['tiinex.discovery.lineage', this.lineage('discovery')],
      ['tiinex.discovery.delta', this.delta('discovery')],
      ['tiinex.incoming.projection', this.projection('incoming')],
      ['tiinex.incoming.lineage', this.lineage('incoming')],
      ['tiinex.incoming.delta', this.delta('incoming')],
      ['tiinex.outgoing.projection', this.projection('outgoing')],
      ['tiinex.outgoing.lineage', this.lineage('outgoing')]
    ];
    await Promise.all(pairs.map(([key, value]) => vscode.commands.executeCommand('setContext', key, value)));
    this.discoveryView.description = this.modeLabel('discovery');
    this.incomingView.description = this.modeLabel('incoming');
    this.outgoingView.description = this.modeLabel('outgoing');
    this.transportView.description = this.transport.length
      ? `${this.transport.length} package${this.transport.length === 1 ? '' : 's'}`
      : '';
    await this.refreshOpenAuthoringHostStates();
  }

  private async ensureDiscoveryFolderOnExpand(): Promise<void> {
    if (this.discoveryFolder()) return;
    await this.selectDiscoveryFolder(false);
  }

  private async selectDiscoveryFolder(refresh = true): Promise<void> {
    const selected = await vscode.window.showOpenDialog({ canSelectFiles: false, canSelectFolders: true, canSelectMany: false, title: 'Select Discovery: Packages folder', defaultUri: this.discoveryFolder() ? vscode.Uri.file(this.discoveryFolder()) : undefined });
    if (!selected?.length) return;
    const before = this.discoveryFolder();
    await this.config().update('discovery.folder', selected[0].fsPath, vscode.ConfigurationTarget.Global);
    if (refresh && path.resolve(before || '.') === path.resolve(selected[0].fsPath)) await this.restartDiscovery();
    else await this.updateUiContexts();
  }

  private workspaceDiscoveryDisplayOptions(): { latestOnly: boolean; hideSuffix: boolean } {
    return {
      latestOnly: this.context.workspaceState.get<boolean>('tiinex.tree.discoveryWorkspaces.latestOnly', false),
      hideSuffix: this.context.workspaceState.get<boolean>('tiinex.tree.discoveryWorkspaces.hideSuffix', false)
    };
  }

  private async showWorkspaceDiscoveryDisplayOptions(): Promise<void> {
    const current = this.workspaceDiscoveryDisplayOptions();
    const selected = await vscode.window.showQuickPick([
      { key: 'latestOnly', label: '$(filter) Latest Workspaces only', description: current.latestOnly ? 'On' : 'Off', detail: 'Show terminal branches of the latest Major per Workspace filename prefix.', picked: current.latestOnly },
      { key: 'hideSuffix', label: '$(symbol-file) Hide ZIP suffix', description: current.hideSuffix ? 'On' : 'Off', detail: 'Hide .workspace.zip or .zip in archive labels only.', picked: current.hideSuffix }
    ], { title: 'Discovery: Workspaces Display Options', placeHolder: 'Toggle view options, then press Enter', canPickMany: true, ignoreFocusOut: true });
    if (!selected) return;
    await this.context.workspaceState.update('tiinex.tree.discoveryWorkspaces.latestOnly', selected.some(item => item.key === 'latestOnly'));
    await this.context.workspaceState.update('tiinex.tree.discoveryWorkspaces.hideSuffix', selected.some(item => item.key === 'hideSuffix'));
    this.workspaceDiscoveryProvider.refresh();
  }

  private workspaceDiscoveryFolder(): string { return String(this.config().get('workspaceDiscovery.folder', '') || '').trim(); }

  private refreshWorkspaceDiscovery(incremental = false): void {
    if (!incremental) this.workspaceDiscoveryQualificationCache.clear();
    const folder = this.workspaceDiscoveryFolder();
    this.workspaceDiscoveryView.description = folder ? path.basename(folder) : '';
    this.workspaceDiscoveryView.message = folder ? undefined : 'Select a folder to discover Workspaces.';
    this.workspaceDiscoveryProvider.refresh();
  }

  private async clearWorkspaceDiscovery(): Promise<void> {
    try { await this.workspaceDiscoveryProvider.clear(); }
    catch (error) { await vscode.window.showWarningMessage(`Tiinex could not clear every Workspace Discovery row: ${shortMessage(error)}`); }
  }

  private stopWorkspaceWatcher(): void {
    for (const watcher of this.workspaceWatcher) watcher.dispose();
    this.workspaceWatcher = [];
    if (this.workspaceWatcherTimer) clearTimeout(this.workspaceWatcherTimer);
    this.workspaceWatcherTimer = null;
  }

  private restartWorkspaceDiscovery(): void {
    this.stopWorkspaceWatcher();
    this.refreshWorkspaceDiscovery();
    const folder = this.workspaceDiscoveryFolder();
    if (!folder || !this.config().get<boolean>('workspaceDiscovery.autoRefresh', true)) return;
    try {
      // Watch direct entries and their descriptor surfaces: a directory can
      // arrive before its descriptor. No recursive project-file monitoring.
      const refresh = () => {
        if (this.workspaceWatcherTimer) clearTimeout(this.workspaceWatcherTimer);
        this.workspaceWatcherTimer = setTimeout(() => this.refreshWorkspaceDiscovery(true), 700);
      };
      for (const pattern of ['*', '.topics/.workspaces/*.workspace.md', '*/.topics/.workspaces/*.workspace.md']) {
        const watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(vscode.Uri.file(folder), pattern));
        this.workspaceWatcher.push(watcher);
        watcher.onDidCreate(refresh); watcher.onDidChange(refresh); watcher.onDidDelete(refresh);
      }
      const nested = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(vscode.Uri.file(folder), '**/*'));
      this.workspaceWatcher.push(nested);
      const changed = (uri: vscode.Uri) => { if (this.workspaceDiscoveryProvider.affectsClosedDirectory(uri.fsPath)) refresh(); };
      nested.onDidCreate(changed); nested.onDidChange(changed); nested.onDidDelete(changed);
    } catch { this.stopWorkspaceWatcher(); }
  }

  private async selectWorkspaceDiscoveryFolder(): Promise<void> {
    const current = this.workspaceDiscoveryFolder();
    const selected = await vscode.window.showOpenDialog({ canSelectFiles: false, canSelectFolders: true, canSelectMany: false,
      title: 'Select Discovery: Workspaces folder', defaultUri: current ? vscode.Uri.file(current) : undefined });
    if (!selected?.length) return;
    await this.config().update('workspaceDiscovery.folder', selected[0].fsPath, vscode.ConfigurationTarget.Global);
    if (current === selected[0].fsPath) this.restartWorkspaceDiscovery();
  }

  private async inspectDiscoveredWorkspace(candidate: StandaloneWorkspaceCandidate): Promise<WorkspaceDiscoveryInspection> {
    return withStandaloneWorkspaceRoots([candidate], async ([source]) => {
      const runtime = await prepareHostCoreRuntime(this.extensionPath, (vscode.workspace.workspaceFolders || []).map(folder => folder.uri.fsPath));
      try {
        const choice = await qualifyStandaloneRoot(runtime, source.root);
        const indexed = await indexLocalWorkspace(source.root, choice.workspaceId);
        return { workspaceId: choice.workspaceId, artifacts: indexed.artifacts, files: await indexLocalWorkspaceFiles(source.root) };
      } finally { await runtime.dispose(); }
    });
  }

  private projectDiscoveredWorkspace(candidate: StandaloneWorkspaceCandidate, inspection: WorkspaceDiscoveryInspection, parent?: vscode.TreeItem): vscode.TreeItem[] {
    const { workspaceId, artifacts, files } = inspection;
    const source = candidate.source;
    if (!parent) return [
      ...(artifacts.length ? [logicalWorkspaceGroupNode('discovery', workspaceId, source, 'feed', 'Feed')] : []),
      logicalWorkspaceGroupNode('discovery', workspaceId, source, 'files', 'Files'),
      ...(artifacts.length ? [logicalWorkspaceGroupNode('discovery', workspaceId, source, 'lineage', 'Lineage')] : [])
    ];
    if (!(parent instanceof OperatorNode)) return [];
    const group = parseLogicalWorkspaceGroup(parent.data.groupName || '');
    const prefix = parent.data.pathPrefix || '';
    let rows: OperatorNode[] = [];
    if (group?.kind === 'files' || prefix.startsWith('logical-files:')) rows = workspaceFileTreeChildren('discovery', workspaceId, files, prefix.slice('logical-files:'.length), source);
    else if (group?.kind === 'lineage' || prefix.startsWith('logical-lineage:')) rows = logicalLineageChildren('discovery', workspaceId, artifacts, prefix.slice('logical-lineage:'.length), source);
    else if (group?.kind === 'feed') rows = artifactsByModifiedNewest(artifacts).map(artifact => feedArtifactNode('discovery', artifact, source));
    // These are inspection rows, never carrier routes or authoring actions.
    for (const row of rows) {
      const file = row.data.artifact?.path || row.data.filePath;
      if (row.data.kind === 'artifact') row.collapsibleState = vscode.TreeItemCollapsibleState.None;
      row.command = file && /\.md$/i.test(file) ? { command: 'tiinex.discoveryWorkspaces.preview', title: 'Preview Workspace material', arguments: [candidate, file] } : undefined;
    }
    return rows;
  }

  private async previewDiscoveredWorkspace(candidate: StandaloneWorkspaceCandidate, filePath: string): Promise<void> {
    try {
      await withStandaloneWorkspaceRoots([candidate], async ([source]) => {
        const target = safeTarget(source.root, filePath);
        const root = await realpath(source.root), actual = await realpath(target);
        const relative = path.relative(root, actual);
        if (!relative || path.isAbsolute(relative) || relative === '..' || relative.startsWith(`..${path.sep}`) || !(await lstat(target)).isFile() || !/\.md$/i.test(filePath)) throw new Error('tiinex.material.target-unavailable');
        await this.openVirtualMarkdown(`workspace-discovery/${createHash('sha256').update(candidate.source).digest('hex')}/${filePath}`, await readFile(actual, 'utf8'));
      });
    } catch (error) { await vscode.window.showWarningMessage(`Tiinex Workspace preview: ${shortMessage(error)}`); }
  }

  private async packDiscoveredWorkspaces(node?: WorkspaceDiscoveryNode): Promise<void> {
    if (this.standaloneWorkspaceBusy) return;
    this.standaloneWorkspaceBusy = true;
    try {
      const available = await this.workspaceDiscoveryProvider.visibleRoots();
      if (!available.length) { await vscode.window.showInformationMessage('No Workspaces found'); return; }
      const selectedPaths = new Set((node && !this.workspaceDiscoveryView.selection.includes(node) ? [node] : this.workspaceDiscoveryView.selection).filter((item): item is WorkspaceDiscoveryNode => item instanceof WorkspaceDiscoveryNode && !item.projection).map(item => item.candidate.source));
      const selected = await vscode.window.showQuickPick(available.map(item => ({ label: item.candidate.name, description: item.description as string, detail: item.candidate.source,
        picked: selectedPaths.has(item.candidate.source), candidate: item.candidate })), { title: 'Pack Workspaces', placeHolder: 'Choose one or more Workspaces for a package without a Handoff', canPickMany: true });
      if (!selected?.length) return;
      const output = this.outgoingFolder() || await this.selectOutgoingFolder(this.discoveryFolder() || undefined);
      if (!output) return;
      const result = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Tiinex packing Workspaces', cancellable: false }, progress =>
        packStandaloneWorkspaces(this.extensionPath, selected.map(item => item.candidate), output, message => progress.report({ message })));
      await this.queueTransportPackage(result.outputPath, '', true);
      await this.refreshDiscovery(false, false);
      await announceBuiltCarrier(result.outputPath, 'Workspace package');
    } catch (error) { void vscode.window.showErrorMessage(`Tiinex Workspace Pack: ${shortMessage(error)}`); }
    finally { this.standaloneWorkspaceBusy = false; }
  }

  private async receiveStandaloneWorkspace(candidate?: StandaloneWorkspaceCandidate): Promise<void> {
    if (this.standaloneWorkspaceBusy) return;
    this.standaloneWorkspaceBusy = true;
    let privateOutput = '';
    let retained = false;
    try {
      if (!candidate) {
        const kind = await vscode.window.showQuickPick(['Directory', 'ZIP archive'], { title: 'Receive standalone Workspace' });
        if (!kind) return;
        const selected = await vscode.window.showOpenDialog({ canSelectFiles: kind === 'ZIP archive', canSelectFolders: kind === 'Directory', canSelectMany: false,
          title: `Select Workspace ${kind}`, defaultUri: this.workspaceDiscoveryFolder() ? vscode.Uri.file(this.workspaceDiscoveryFolder()) : undefined,
          ...(kind === 'ZIP archive' ? { filters: { 'ZIP archives': ['zip', 'docx'] } } : {}) });
        if (!selected?.length) return;
        candidate = await standaloneWorkspaceCandidate(selected[0].fsPath);
      }
      const source = candidate;
      if (this.standaloneIncoming.has(source.source)) return;
      if (source.kind === 'archive') privateOutput = await mkdtemp(path.join(os.tmpdir(), 'tiinex-direct-incoming-'));
      let archiveFiles: PreparedStandaloneWorkspace['archiveFiles'];
      const choice = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Tiinex qualifying ${source.name}`, cancellable: false }, () =>
        withStandaloneWorkspaceRoots([source], async ([prepared]) => {
          const runtime = await prepareHostCoreRuntime(this.extensionPath, (vscode.workspace.workspaceFolders || []).map(folder => folder.uri.fsPath));
          try {
            const original = await qualifyStandaloneRoot(runtime, prepared.root);
            // A directory already is material. Keep it as a live, read-only
            // source instead of duplicating its repository/ignored contents.
            if (source.kind === 'directory') return original;
            archiveFiles = prepared.archiveFiles;
            const root = await copyWorkspaceIntoNewChild(prepared.root, privateOutput, 'material');
            const copied = await qualifyStandaloneRoot(runtime, root);
            if (copied.workspaceId !== original.workspaceId || copied.workspaceTargetPath !== original.workspaceTargetPath) throw new Error('tiinex.workspace-import.identity-changed');
            return copied;
          } finally { await runtime.dispose(); }
        }));
      this.standaloneIncoming.set(source.source, { candidate: source, choice, scratch: privateOutput, archiveFiles });
      retained = true;
      this.incomingProvider.refresh();
      await this.updateUiContexts();
      void vscode.window.showInformationMessage(`Tiinex: ${choice.workspaceId} opened as a qualified Workspace. No Handoff package created. Original unchanged.`);
      await vscode.commands.executeCommand('tiinex.incoming.focus');
    } catch (error) { void vscode.window.showErrorMessage(`Tiinex Workspace Incoming: ${shortMessage(error)}`); }
    finally {
      if (privateOutput && !retained) await rm(privateOutput, { recursive: true, force: true }).catch(() => undefined);
      this.standaloneWorkspaceBusy = false;
    }
  }

  private async selectOutgoingFolder(defaultFolder?: string, persist = true): Promise<string> {
    const acceptanceFolder = extensionHostAcceptanceOutgoingFolder();
    if (acceptanceFolder !== undefined) {
      await mkdir(acceptanceFolder, { recursive: true });
      this.outgoingFolderSelection = acceptanceFolder;
      this.outgoingProvider.refresh();
      return acceptanceFolder;
    }
    const selected = await vscode.window.showOpenDialog({
      canSelectFiles: false,
      canSelectFolders: true,
      canSelectMany: false,
      title: 'Select Tiinex outgoing folder',
      defaultUri: defaultFolder ? vscode.Uri.file(path.resolve(defaultFolder)) : undefined
    });
    if (!selected?.length) return '';
    if (persist) {
      this.outgoingFolderSelection = selected[0].fsPath;
      await this.config().update('outgoing.folder', selected[0].fsPath, vscode.ConfigurationTarget.Global);
    }
    this.outgoingProvider.refresh();
    return selected[0].fsPath;
  }

  private async restartDiscovery(): Promise<void> {
    this.stopWatcher();
    if (this.shouldAutoClearDiscovery() && !this.discoveryCutoffMs) this.discoveryCutoffMs = Date.now();
    await this.refreshDiscovery(false);
    if (this.config().get<boolean>('discovery.autoRefresh', false) && this.discoveryFolder()) this.startWatcher();
    await this.updateUiContexts();
  }

  private stopWatcher(): void {
    this.watcher?.close();
    this.watcher = null;
    if (this.watcherTimer) clearTimeout(this.watcherTimer);
    this.watcherTimer = null;
  }

  private startWatcher(): void {
    const folder = this.discoveryFolder();
    if (!folder) return;
    try {
      this.watcher = watch(folder, { persistent: false }, (_event, filename) => {
        if (!filename || !carrierDownloadName(String(filename))) return;
        const resolved = path.resolve(folder, String(filename));
        if (this.discoverySuppressedPaths.has(resolved)) {
          return;
        }
        if (this.watcherTimer) clearTimeout(this.watcherTimer);
        this.watcherTimer = setTimeout(() => void this.refreshDiscovery(false), 700);
      });
      this.watcher.on('error', () => { this.stopWatcher(); });
    } catch {
      this.stopWatcher();
    }
  }

  private async refreshDiscovery(showError: boolean, autoOpenLatest = true): Promise<void> {
    const folder = this.discoveryFolder();
    if (!folder) {
      this.discovered = [];
      this.discoveryProvider.refresh();
      await this.updateUiContexts();
      return;
    }
    try {
      const before = discoveryIdentity(this.discovered[0]);
      this.discovered = (await discoveryPackages(folder)).filter((item) => item.mtimeMs > this.discoveryCutoffMs && !this.discoverySuppressedPaths.has(path.resolve(item.path)));
      this.discoveryProvider.refresh();
      const latest = this.discovered[0];
      const latestIdentity = discoveryIdentity(latest);
      const blocked = latest && this.incomingPending.get(path.resolve(latest.path));
      const blockedBytesChanged = blockedCarrierHasNewSource(blocked, latest);
      if (autoOpenLatest && latest && latestIdentity !== this.discoveryStartupLatestIdentity &&
          latestToIncomingPolicy(this.config().get('discovery.latestToIncoming')) !== 'never' &&
          (latestIdentity !== before || blockedBytesChanged)) {
        // A watcher can see an incomplete carrier; its first qualification may
        // fail while a copy is still growing. Retry only when newly observed
        // source identity differs from the *blocked* bytes, and requalify those
        // bytes through Core. Never treat the old blocked result as trusted.
        const stable = await waitForStableFile(latest.path, { stableSamples: 3, intervalMs: 350, maxSamples: 60 });
        if (stable && discoveryIdentity(this.discovered[0]) === latestIdentity) {
          if (blockedBytesChanged && this.incomingPending.get(path.resolve(latest.path)) === blocked) {
            this.incomingPending.delete(path.resolve(latest.path));
            this.carrierCache.delete(path.resolve(latest.path));
          }
          const policy = latestToIncomingPolicy(this.config().get('discovery.latestToIncoming'));
          if (policy === 'always') await this.setIncoming(latest.path);
          else if (policy === 'operator-handoff') {
            // Do not move a nonmatching carrier into Incoming even temporarily.
            // The preview/landing flow retains its own independent qualification.
            try {
              const operator = await resolveOperatorParty(this.extensionPath, undefined, () => this.localWorkspaceChoices());
              const qualified = await this.qualifyIncoming(latest.path);
              if (latestToIncomingPolicy(this.config().get('discovery.latestToIncoming')) === 'operator-handoff' &&
                  discoveryIdentity(this.discovered[0]) === latestIdentity &&
                  hasQualifiedOperatorHandoff(qualified.orientation, operator) &&
                  await incomingSourceStatus(qualified.index, { verifyBytes: true }) === 'current') {
                await this.setIncoming(latest.path, operator, qualified);
              }
            } catch (error) {
              // Remain in Discovery; an explicit Open still exposes diagnostic qualification.
              console.info(`Tiinex Operator Handoff auto Incoming deferred: ${shortMessage(error)}`);
            }
          }
        } else console.info(`Tiinex Auto Incoming deferred: carrier not stable yet (${latest.filename})`);
      }
      await this.updateUiContexts();
    } catch (error) {
      this.discovered = [];
      this.discoveryProvider.refresh();
      if (showError) await vscode.window.showErrorMessage(`Tiinex Discovery: ${shortMessage(error)}`);
      await this.updateUiContexts();
    }
  }

  private visibleDiscoveredPackages(): Array<{ path: string; filename: string; mtimeMs: number; bytes: number }> {
    const incomingPaths = new Set([
      ...this.incoming.map((item) => path.resolve(item.index.packagePath)),
      ...[...this.incomingPending.keys()]
    ]);
    const latest = this.latestPackagesOnly() ? latestPackageNames(this.discovered.map(item => item.filename)) : null;
    return this.discovered.filter((item) => !incomingPaths.has(path.resolve(item.path)) && !this.discoverySuppressedPaths.has(path.resolve(item.path)) && (!latest || latest.has(item.filename)));
  }

  private async discoveryChildren(node?: OperatorNode): Promise<OperatorNode[]> {
    if (!node) {
      if (!this.discoveryFolder()) return [messageNode('discovery', 'You need to select a discovery folder')];
      if (!this.discovered.length) return [messageNode('discovery', 'No Handoff packages found')];
      const visible = this.visibleDiscoveredPackages();
      if (!visible.length) return [messageNode('discovery', this.latestPackagesOnly() ? 'No packages match the current display options' : 'All discovered Handoff packages are open in Incoming')];
      return visible.map((item) => new OperatorNode({
        kind: 'package', section: 'discovery', id: `discovery:package:${item.path}`, label: packageDisplayName(item.filename, this.hidePackageSuffix()),
        description: `${timestamp(item.mtimeMs)} · ${this.modeLabel('discovery')}`, tooltip: item.path, packagePath: item.path,
        contextValue: 'tiinex.discoveryPackage', collapsible: vscode.TreeItemCollapsibleState.Collapsed
      }));
    }
    if (node.data.kind === 'package') {
      const index = await this.carrier(node.data.packagePath || '');
      return this.delta('discovery') ? this.deltaPackageProjection('discovery', index) : this.packageProjection('discovery', index);
    }
    const index = node.data.packagePath ? await this.carrier(node.data.packagePath) : null;
    if (index) {
      const pointerChildren = await this.pointerTargetChildren('discovery', node, index);
      if (pointerChildren) return pointerChildren;
    }
    if (index && node.data.kind === 'workspaceArchive') {
      const workspace = index.workspaces.find((item) => item.workspaceId === node.data.workspaceId);
      const rawArtifacts = await this.filterDeltaArtifacts('discovery', index, workspace?.workspaceId || '', workspace?.artifacts || []);
      const artifacts = artifactsForLineageMode(rawArtifacts, this.lineage('discovery'));
      return this.decoratePortableLeafNodes('discovery', this.fileArtifactRoots('discovery', workspace?.workspaceId || '', artifacts, index.packagePath), workspace?.workspaceId || '', index.packagePath, rawArtifacts);
    }
    if (index && node.data.kind === 'directory' && node.data.pathPrefix?.startsWith('outer:')) {
      return this.outerCarrierFileChildren('discovery', index, node.data.pathPrefix.slice('outer:'.length));
    }
    const logical = await this.logicalWorkspaceProjectionChildren('discovery', node);
    if (logical) return logical;
    const sourceArtifacts = await this.artifactsForNode('discovery', node);
    const projected = this.artifactProjectionChildren('discovery', node, sourceArtifacts);
    return node.data.workspaceId ? this.decoratePortableLeafNodes('discovery', projected, node.data.workspaceId, node.data.packagePath || '', await this.rawWorkspaceArtifacts('discovery', node.data.workspaceId, node.data.packagePath || '')) : projected;
  }

  private incomingState(packagePath = ''): IncomingState | null {
    if (!this.incoming.length) return null;
    if (!packagePath) return this.incoming[0];
    const resolved = path.resolve(packagePath);
    return this.incoming.find((item) => path.resolve(item.index.packagePath) === resolved) || null;
  }

  private latestIncomingRootNode(): OperatorNode | undefined {
    const state = this.incoming[0];
    if (!state) return undefined;
    return new OperatorNode({
      kind: 'package', section: 'incoming', id: `incoming:package:${state.index.packagePath}`, label: packageDisplayName(state.index.filename, false),
      tooltip: state.index.packagePath,
      packagePath: state.index.packagePath, contextValue: 'tiinex.incomingPackage', collapsible: vscode.TreeItemCollapsibleState.Expanded
    });
  }

  private async qualifyIncoming(packagePath: string, appliedWorkspaceIds = new Set<string>()): Promise<IncomingState> {
    const started = Date.now();
    const rawIndex = await this.carrier(packagePath, false);
    console.info(`Tiinex Incoming index: ${Date.now() - started} ms for ${rawIndex.filename}`);
    const prepared = await preparePackageRuntimeWithRecovery(packagePath, this.extensionPath, nodeExecutable());
    console.info(`Tiinex Incoming Core orientation: ${Date.now() - started} ms cumulative for ${rawIndex.filename}`);
    try {
      const orientation = prepared.orientation;
      const ready = String(orientation.status || '').toLowerCase() === 'ready' || orientation.ready === true;
      const recovered = prepared.recovery.state === 'host-bootstrap-recovery';
      if (!ready && !recovered) throw new Error(`package orientation is ${String(orientation.status || 'not ready')}`);
      const index = await bindQualifiedCarrierWorkspaces(rawIndex, orientation.workspaces || []);
      this.carrierCache.set(path.resolve(packagePath), index);
      return { index, orientation, appliedWorkspaceIds, reviewReady: false, reviewPerformed: false, reviewDecision: '', bootstrapRecovery: prepared.recovery, groundingByRouteId: new Map() };
    } finally { await prepared.runtime.dispose(); }
  }

  private sortIncomingByDiscoveryOrder(): void {
    this.incoming.sort((a, b) => comparePackageRecency(a.index, b.index));
  }

  private async guardIncomingSource(state: IncomingState): Promise<boolean> {
    const source = await incomingSourceStatus(state.index, { verifyBytes: true });
    if (source === 'current') return true;
    // Keep the fail-closed source guard, but make sporadic refresh requests
    // diagnosable: an unchanged filename is not unchanged carrier bytes.
    let observed = 'unavailable';
    try {
      const info = await stat(state.index.packagePath);
      observed = `bytes=${info.size} mtimeMs=${info.mtimeMs}`;
    } catch { /* source may have been removed */ }
    console.warn(`Tiinex Incoming source drift at action: ${source}; qualified bytes=${state.index.bytes} mtimeMs=${state.index.mtimeMs}; observed ${observed}`);
    const resolved = path.resolve(state.index.packagePath);
    const message = incomingSourceUnavailableMessage(source);
    this.incoming = this.incoming.filter((item) => path.resolve(item.index.packagePath) !== resolved);
    this.deltaCache.clear();
    this.carrierCache.delete(resolved);
    this.incomingPending.set(resolved, {
      packagePath: resolved, filename: state.index.filename, mtimeMs: state.index.mtimeMs, bytes: state.index.bytes,
      phase: 'blocked', blockedSummary: message, blockedDetail: message
    });
    await this.persistIncomingQueue();
    this.incomingProvider.refresh();
    this.discoveryProvider.refresh();
    await this.updateUiContexts();
    await vscode.window.showWarningMessage(`Tiinex Incoming source unavailable: ${message}`);
    return false;
  }

  private async setIncoming(packagePath: string, autoOperator?: ResolvedOperatorParty, prequalified?: IncomingState): Promise<void> {
    if (!packagePath) return;
    const resolved = path.resolve(packagePath);
    // A package behaves like a moved card while it is in Incoming. Re-opening the
    // same path must not create a second loading/ready root.
    if (this.incomingState(resolved) || this.incomingPending.has(resolved)) return;
    const discovered = this.discovered.find((item) => path.resolve(item.path) === resolved);
    let metadata: IncomingPendingState;
    try {
      const info = discovered ? null : await stat(resolved);
      metadata = {
        packagePath: resolved,
        filename: discovered?.filename || path.basename(resolved),
        mtimeMs: discovered?.mtimeMs ?? info?.mtimeMs ?? Date.now(),
        bytes: discovered?.bytes ?? info?.size ?? 0,
        phase: 'loading'
      };
    } catch {
      metadata = { packagePath: resolved, filename: path.basename(resolved), mtimeMs: Date.now(), bytes: 0, phase: 'loading' };
    }

    // Move first, qualify second: the package immediately leaves Discovery and
    // appears in Incoming as a lightweight loading root. No carrier bytes are
    // trusted or projected until qualification completes.
    this.incomingPending.set(resolved, metadata);
    await this.persistIncomingQueue();
    this.incomingProvider.refresh();
    this.discoveryProvider.refresh();
    await this.updateUiContexts();

    try {
      // Recipient identity is a separate, Core-qualified local Workspace input.
      // Start it concurrently with package orientation so the first Handoff
      // preview does not pay both cold waits sequentially. Promise rejection is
      // captured immediately, including when the package is closed/blocked.
      const lookup = this.config().get<'no' | 'ask' | 'yes'>('incoming.autoShowPartyHandoff', 'ask') === 'no' ? undefined
        : resolveOperatorParty(this.extensionPath, undefined, () => this.localWorkspaceChoices()).then(
          (operator) => ({ ok: true as const, operator }),
          (error: unknown) => ({ ok: false as const, error })
        );
      let state!: IncomingState;
      const started = Date.now();
      await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Tiinex qualifying Incoming Handoff package', cancellable: false }, async () => {
        const existing = this.incomingState(packagePath);
        state = prequalified || await qualifyIncomingWithGrace(
          () => this.qualifyIncoming(resolved, existing?.appliedWorkspaceIds || new Set()),
          async () => {
            this.carrierCache.delete(resolved);
            await waitForStableFile(resolved, { stableSamples: 3, intervalMs: 350, maxSamples: 9 });
          },
          () => this.incomingPending.get(resolved) === metadata
        );
      });
      console.info(`Tiinex Incoming carrier qualification: ${Date.now() - started} ms for ${metadata.filename}`);
      // Close may have been invoked while qualification was running. In that case
      // the dry loading root has already been cancelled and must not reappear.
      if (this.incomingPending.get(resolved) !== metadata) return;
      if (autoOperator) {
        const currentOperator = await resolveOperatorParty(this.extensionPath, undefined, () => this.localWorkspaceChoices());
        if (latestToIncomingPolicy(this.config().get('discovery.latestToIncoming')) !== 'operator-handoff' || currentOperator.setting !== autoOperator.setting || !hasQualifiedOperatorHandoff(state.orientation, currentOperator) || await incomingSourceStatus(state.index, { verifyBytes: true }) !== 'current') {
          this.incomingPending.delete(resolved);
          await this.persistIncomingQueue();
          this.incomingProvider.refresh(); this.discoveryProvider.refresh(); await this.updateUiContexts();
          return;
        }
      }
      if (this.incomingPending.get(resolved) !== metadata) return;
      this.incomingPending.delete(resolved);
      // Close only already open qualified packages, after the new source has
      // qualified. Discovery history and standalone Workspaces remain intact.
      if (this.config().get<boolean>('incoming.closePreviousPackagesWithSamePrefix', false)) {
        const filename = path.basename(resolved);
        for (const previous of this.incoming) {
          const previousPath = path.resolve(previous.index.packagePath);
          if (previousPath !== resolved && sameCarrierPrefix(filename, path.basename(previousPath))) {
            if (this.outgoing && (this.outgoing.packageParentPath === previousPath || this.outgoing.workspaces.some(w => w.packagePath === previousPath))) this.outgoingRetainedCarriers.set(previousPath, previous);
            this.incomingPreviewRetryPaths.delete(previousPath);
          }
        }
        this.incoming = this.incoming.filter(item => !sameCarrierPrefix(filename, path.basename(item.index.packagePath)));
      }
      this.incoming = [state, ...this.incoming.filter((item) => path.resolve(item.index.packagePath) !== resolved)];
      this.sortIncomingByDiscoveryOrder();
      await this.persistIncomingQueue();
      this.incomingProvider.refresh();
      this.discoveryProvider.refresh();
      await this.updateUiContexts();
      // A recipient can read the qualified Handoff without first comparing all
      // local Workspaces. Review readiness remains false until the separately
      // scheduled Core comparison settles (Accept/Reject rechecks it exactly).
      try {
        await this.autoShowIncomingPartyHandoff(state, lookup);
        this.incomingPreviewRetryPaths.delete(resolved);
      } catch (previewError) {
        // The carrier can finish arriving after orientation but before the
        // virtual Markdown provider reads it. Never preview stale bytes:
        // reindex and reorient new bytes, then retry that *qualified* state once.
        if (String(shortMessage(previewError)).includes('tiinex.material.source-changed') && this.incomingState(resolved) === state) {
          try {
            const stable = await waitForStableFile(resolved, { stableSamples: 3, intervalMs: 350, maxSamples: 60 });
            if (stable && this.incomingState(resolved) === state) {
              this.carrierCache.delete(resolved);
              const fresh = await this.qualifyIncoming(resolved, state.appliedWorkspaceIds);
              if (await incomingSourceStatus(fresh.index) !== 'current') throw new Error('tiinex.material.source-changed');
              if (autoOperator && !hasQualifiedOperatorHandoff(fresh.orientation, await resolveOperatorParty(this.extensionPath, undefined, () => this.localWorkspaceChoices()))) throw new Error('tiinex.material.source-changed');
              state = fresh;
              this.incoming = [fresh, ...this.incoming.filter((item) => path.resolve(item.index.packagePath) !== resolved)];
              this.sortIncomingByDiscoveryOrder();
              await this.persistIncomingQueue();
              this.incomingProvider.refresh();
              await this.autoShowIncomingPartyHandoff(state, lookup);
              this.incomingPreviewRetryPaths.delete(resolved);
              previewError = undefined;
            }
          } catch (retryError) { previewError = retryError; }
        }
        if (previewError && this.incomingState(resolved) === state) {
          this.incomingPreviewRetryPaths.add(resolved);
          // A changed source invalidates the previously qualified bytes. The
          // carrier must remain Blocked until new bytes are qualified; never
          // leave a stale Ready card after a failed recovery.
          const source = await incomingSourceStatus(state.index);
          if (source !== 'current' && this.incomingState(resolved) === state) await this.guardIncomingSource(state);
          else void vscode.window.showWarningMessage(`Tiinex Incoming is ready, but its Handoff preview could not open: ${shortMessage(previewError)}`);
        }
      } finally {
        if (this.incomingState(resolved) === state) this.queueIncomingReviewReadiness(state);
      }
    } catch (error) {
      // Never replace an already promoted, qualified Incoming state with a
      // blocked duplicate because of a subsequent UI/persistence operation.
      if (this.incomingState(resolved)) {
        this.incomingPending.delete(resolved);
        this.incomingProvider.refresh();
        await vscode.window.showWarningMessage(`Tiinex Incoming is qualified but a follow-up presentation step failed: ${shortMessage(error)}`);
        return;
      }
      if (this.incomingPending.get(resolved) !== metadata) return;
      if (autoOperator) { this.incomingPending.delete(resolved); await this.persistIncomingQueue(); this.incomingProvider.refresh(); this.discoveryProvider.refresh(); await this.updateUiContexts(); return; }
      const presentation = presentOperatorError(error);
      // Keep the rejected carrier visible in Incoming. Qualification failure is
      // useful operator state, not a reason to silently move the card back to
      // Discovery or dump an implementation stack into a modal dialog.
      this.incomingPending.set(resolved, {
        ...metadata,
        phase: 'blocked',
        blockedSummary: presentation.summary,
        blockedDetail: incomingBlockedDetail(error, presentation.detail)
      });
      await this.persistIncomingQueue();
      this.incomingProvider.refresh();
      this.discoveryProvider.refresh();
      await this.updateUiContexts();
      await vscode.window.showErrorMessage(`Tiinex Incoming blocked: ${presentation.summary}`, 'Show Details').then(async (choice: string | undefined) => {
        if (choice === 'Show Details') await vscode.window.showErrorMessage(incomingBlockedDetail(error, presentation.detail), { modal: true });
      });
    }
  }

  private async groundIncomingHandoff(node?: OperatorNode): Promise<void> {
    const packagePath = String(node?.data.packagePath || '').trim();
    const groupName = String(node?.data.groupName || '');
    const pointerPath = groupName.startsWith('resolved-handoff:') ? normalizePath(groupName.slice('resolved-handoff:'.length)) : '';
    if (!packagePath || !pointerPath) return;
    const state = this.incomingState(packagePath);
    if (!state) throw new Error('tiinex.incoming.grounding-package-unavailable');
    const matches = qualifiedRoutes(state.orientation).filter((route) => normalizePath(route.pointerPath) === pointerPath);
    if (matches.length !== 1) throw new Error(matches.length ? 'tiinex.incoming.grounding-route-ambiguous' : 'tiinex.incoming.grounding-route-unresolved');
    const route = matches[0];
    const prepared = await preparePackageRuntimeWithRecovery(packagePath, this.extensionPath, nodeExecutable());
    try {
      const grounding = await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: `Tiinex grounding ${route.from || 'unknown'} → ${route.to || 'unknown'}`, cancellable: false },
        () => groundPackageForReview(prepared.runtime, packagePath, route.pointerPath)
      );
      receivedHandoffContext(packagePath, state.orientation, grounding, route.id);
      state.groundingByRouteId.set(route.id, grounding);
      this.incomingProvider.refresh();
      const projected = receivedGroundingProjection(grounding);
      recordExtensionHostAcceptanceEvent('incoming-grounded', {
        packagePath: path.resolve(packagePath),
        routeId: route.id,
        workspaceId: route.workspaceId,
        pointerPath: route.pointerPath,
        readiness: projected.readiness,
        completion: projected.completion,
        returnTransition: projected.returnTransition,
        returnTiming: projected.returnTiming
      });
      const details = [
        projected.readiness && `readiness ${projected.readiness}`,
        projected.completion && `completion ${projected.completion}`,
        projected.returnTransition && `return ${projected.returnTransition}`
      ].filter(Boolean).join(' · ');
      await vscode.window.showInformationMessage(`Tiinex grounded ${route.from || 'unknown'} → ${route.to || 'unknown'}${details ? ` · ${details}` : ''}`);
    } catch (error) {
      const presentation = presentOperatorError(error);
      await vscode.window.showErrorMessage(`Tiinex grounding blocked: ${presentation.summary}`);
    } finally {
      await prepared.runtime.dispose();
    }
  }

  private async clearIncoming(): Promise<void> {
    this.incomingRestoreEpoch += 1;
    for (const item of this.standaloneIncoming.values()) { this.materialProvider.forgetStandalone(item.choice.root); if (item.scratch) await rm(item.scratch, {recursive:true,force:true}); }
    this.standaloneIncoming.clear();
    this.incoming = [];
    this.incomingPending.clear();
    await this.persistIncomingQueue();
    this.incomingProvider.refresh();
    this.discoveryProvider.refresh();
    await this.updateUiContexts();
  }

  private async closeIncoming(packagePath: string): Promise<void> {
    if (!packagePath) return;
    const resolved = path.resolve(packagePath);
    const standalone = this.standaloneIncoming.get(resolved);
    if (standalone) { this.standaloneIncoming.delete(resolved); this.materialProvider.forgetStandalone(standalone.choice.root); if (standalone.scratch) await rm(standalone.scratch, {recursive:true,force:true}); }
    this.incoming = this.incoming.filter((item) => path.resolve(item.index.packagePath) !== resolved);
    this.incomingPending.delete(resolved);
    this.incomingPreviewRetryPaths.delete(resolved);
    await this.persistIncomingQueue();
    this.incomingProvider.refresh();
    this.discoveryProvider.refresh();
    await this.updateUiContexts();
  }

  private async refreshIncoming(): Promise<void> {
    this.incomingRestoreEpoch += 1;
    this.deltaCache.clear();
    const known = new Map<string, { packagePath: string; appliedWorkspaceIds: Set<string>; decision: IncomingReviewDecision; performed: boolean }>();
    for (const state of this.incoming) known.set(path.resolve(state.index.packagePath), {
      packagePath: state.index.packagePath, appliedWorkspaceIds: state.appliedWorkspaceIds,
      decision: state.reviewDecision, performed: state.reviewPerformed
    });
    for (const pending of this.incomingPending.values()) {
      const key = path.resolve(pending.packagePath);
      if (!known.has(key)) known.set(key, { packagePath: key, appliedWorkspaceIds: new Set(), decision: '', performed: false });
    }
    if (!known.size) { this.incomingProvider.refresh(); return; }
    await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Tiinex refreshing Incoming packages', cancellable: false }, async () => {
      const refreshed: IncomingState[] = [];
      const blocked = new Map<string, IncomingPendingState>();
      for (const record of known.values()) {
        const key = path.resolve(record.packagePath);
        this.carrierCache.delete(key);
        try {
          const next = await this.qualifyIncoming(record.packagePath, record.appliedWorkspaceIds);
          next.reviewDecision = record.decision;
          next.reviewPerformed = record.performed;
          // Qualification is the publication gate. Local review comparison is
          // independent and must not delay all following Incoming packages.
          next.reviewReady = false;
          refreshed.push(next);
        } catch (error) {
          const presentation = presentOperatorError(error);
          let fileInfo: { mtimeMs: number; size: number } | null = null;
          try { fileInfo = await stat(key); } catch { /* Keep missing file closeable. */ }
          blocked.set(key, {
            packagePath: key, filename: path.basename(key), mtimeMs: fileInfo?.mtimeMs || 0, bytes: fileInfo?.size || 0,
            phase: 'blocked', blockedSummary: fileInfo ? presentation.summary : incomingSourceUnavailableMessage('missing'),
            blockedDetail: fileInfo ? incomingBlockedDetail(error, presentation.detail) : incomingSourceUnavailableMessage('missing')
          });
        }
      }
      this.incoming = refreshed;
      this.incomingPending.clear();
      for (const [key, value] of blocked) this.incomingPending.set(key, value);
      this.sortIncomingByDiscoveryOrder();
      await this.persistIncomingQueue();
    });
    this.incomingProvider.refresh();
    this.discoveryProvider.refresh();
    await this.updateUiContexts();
    // Reuse the existing serial background scheduler; stale card identities are
    // automatically skipped if Close or another Refresh supersedes them.
    for (const state of this.incoming) this.queueIncomingReviewReadiness(state);
    // A successful Refresh must also restore the preview that previously
    // failed; showing the tree alone is not a complete recovery.
    for (const state of this.incoming) {
      const key = path.resolve(state.index.packagePath);
      if (!this.incomingPreviewRetryPaths.has(key)) continue;
      try {
        if (await incomingSourceStatus(state.index) !== 'current') continue;
        await this.autoShowIncomingPartyHandoff(state);
        this.incomingPreviewRetryPaths.delete(key);
      } catch (error) {
        console.warn(`Tiinex Incoming refreshed Handoff preview still blocked: ${shortMessage(error)}`);
      }
    }
  }

  private queueIncomingReviewReadiness(state: IncomingState): void {
    const packagePath = path.resolve(state.index.packagePath);
    const generation = (this.incomingReviewGeneration.get(packagePath) || 0) + 1;
    this.incomingReviewGeneration.set(packagePath, generation);
    const current = () => this.incomingState(packagePath) === state && this.incomingReviewGeneration.get(packagePath) === generation;
    this.incomingReviewScheduler.enqueue(
      current,
      async () => {
        const started = Date.now();
        await this.refreshIncomingReviewReadiness(state, current);
        console.info(`Tiinex Incoming local review comparison: ${Date.now() - started} ms for ${state.index.filename}`);
      },
      () => this.incomingProvider.refresh(),
      (error) => console.warn('Tiinex Incoming local review comparison blocked:', shortMessage(error))
    );
  }

  private async refreshIncomingReviewReadiness(state: IncomingState, current: () => boolean = () => true): Promise<void> {
    if (!current()) return;
    this.deltaCache.clear();
    state.reviewReady = false;
    state.reviewComparisonDetail = undefined;
    try {
      const sourceState = await incomingSourceStatus(state.index);
      if (sourceState !== 'current') throw new Error(`tiinex.incoming.source-${sourceState}: ${incomingSourceUnavailableMessage(sourceState)}`);
      const delta = await this.packageDeltaView(state.index);
      // A previous comparison may finish after a new Replace/Refresh started.
      // Its result must never grant readiness to that newer local state.
      if (!current()) return;
      state.reviewReady = incomingReviewReady(
        state.reviewPerformed,
        state.index.workspaces.map((workspace) => ({
          workspaceId: workspace.workspaceId,
          state: delta.workspaces.get(workspace.workspaceId)?.state || 'unavailable'
        }))
      );
    } catch (error) {
      // A failure is not an exact match, even when Core reports unavailable.
      if (!current()) return;
      state.reviewComparisonDetail = shortMessage(error);
      state.reviewReady = false;
    }
  }

  private async decideIncoming(node: OperatorNode | undefined, decision: Exclude<IncomingReviewDecision, ''>): Promise<void> {
    const state = this.incomingState(node?.data.packagePath || '');
    if (!state) return;
    if (!(await this.guardIncomingSource(state))) return;
    const packageKey = path.resolve(state.index.packagePath);
    // Single-flight the complete local decision interaction. The set is updated
    // synchronously before the first await so rapid Reject/Accept clicks cannot
    // create competing dialogs or concurrent readiness checks.
    if (this.incomingReviewActions.has(packageKey)) return;
    this.incomingReviewActions.add(packageKey);
    this.incomingProvider.refresh();
    await this.updateUiContexts();
    try {
      // The visible Reject action already represents cached reviewReady=true.
      // Ask the human first; the potentially expensive exact-byte recheck belongs
      // after confirmation, not on the latency-critical path to the modal.
      if (decision === 'rejected') {
        const confirmed = await vscode.window.showWarningMessage(
          `Reject local review of ${state.index.filename} and discard all uncommitted changes in every dirty Git workspace in this window?\n\nThis is a host-local review action. It resets dirty Git workspaces to HEAD and does not create Tiinex semantic Handoff rejection authority.`,
          { modal: true },
          'Reject and Reset'
        );
        if (confirmed !== 'Reject and Reset') return;
      }
      await this.refreshIncomingReviewReadiness(state);
      if (!state.reviewReady) {
        await vscode.window.showInformationMessage('Tiinex Incoming review is not decision-ready. Every carried Workspace must compare exact before Accept or Reject.');
        return;
      }
      if (decision === 'accepted') {
        try {
          await vscode.window.withProgress(
            { location: vscode.ProgressLocation.Notification, title: 'Tiinex staging accepted Incoming changes', cancellable: false },
            () => stageAllWorkspaces()
          );
        } catch (error) {
          await vscode.window.showErrorMessage(`Tiinex Incoming Accept could not Stage All Workspaces: ${shortMessage(error)}`);
          return;
        }
      } else {
        try {
          await vscode.window.withProgress(
            { location: vscode.ProgressLocation.Notification, title: 'Tiinex resetting dirty Workspaces after Reject', cancellable: false },
            async () => {
              const inspected = await inspectDirtyWorkspaces();
              if (inspected.dirtyRoots.length) await resetDirtyWorkspaces(inspected.dirtyRoots, inspected.roots.length);
            }
          );
        } catch (error) {
          await vscode.window.showErrorMessage(`Tiinex Incoming Reject could not Reset All Dirty Workspaces: ${shortMessage(error)}`);
          return;
        }
      }
      state.reviewDecision = decision;
      recordExtensionHostAcceptanceEvent(`incoming-review-${decision}`, { packagePath: packageKey });
      if (decision === 'rejected') await this.refreshIncoming();
      else {
        await this.persistIncomingQueue();
        await this.updateUiContexts();
      }
      void vscode.window.showInformationMessage(`Tiinex Incoming local review ${decision}.`);
    } finally {
      this.incomingReviewActions.delete(packageKey);
      this.incomingProvider.refresh();
      await this.updateUiContexts();
    }
  }

  private async incomingChildren(node?: OperatorNode): Promise<OperatorNode[]> {
    if (!this.incoming.length && !this.incomingPending.size && !this.standaloneIncoming.size) return [messageNode('incoming', 'No Incoming packages or Workspaces')];
    if (!node) {
      const ready: Array<IncomingPendingState & { state: IncomingState }> = this.incoming.map((state) => ({
        packagePath: state.index.packagePath, filename: state.index.filename, mtimeMs: state.index.mtimeMs, bytes: state.index.bytes, state
      }));
      const pending: Array<IncomingPendingState & { state: null }> = [...this.incomingPending.values()].map((item) => ({ ...item, state: null }));
      const roots: Array<IncomingPendingState & { state: IncomingState | null }> = [...ready, ...pending].sort(comparePackageRecency);
      const locals = this.standaloneIncoming.size ? await this.localWorkspaceChoices().catch(() => [] as PackageWorkspaceChoice[]) : [];
      const standaloneRoots = [...this.standaloneIncoming.values()].map(item => {
        const local = locals.find(candidate => candidate.workspaceId === item.choice.workspaceId);
        const same = local && sameRepositoryRoot(local.root,item.choice.root);
        const context = same ? 'tiinex.incomingStandaloneOpen' : local ? 'tiinex.incomingStandaloneMatched' : item.candidate.kind === 'directory' ? 'tiinex.incomingStandaloneDirectory' : 'tiinex.incomingStandaloneWorkspace';
        return new OperatorNode({kind:'workspace',section:'incoming',id:`incoming:standalone:${item.candidate.source}`,label:item.choice.title || item.choice.workspaceId,description:same ? 'Workspace · open' : local ? 'Workspace · matching local identity' : item.candidate.kind === 'directory' ? 'Workspace · live directory' : 'Workspace · qualified snapshot',tooltip:item.candidate.source,packagePath:item.candidate.source,workspaceId:item.choice.workspaceId,contextValue:context,collapsible:vscode.TreeItemCollapsibleState.Collapsed});
      });
      return [...standaloneRoots, ...roots.map((item, index) => {
        const blocked = !item.state && item.phase === 'blocked';
        const reviewBusy = Boolean(item.state && this.incomingReviewActions.has(path.resolve(item.packagePath)));
        const review = item.state ? incomingReviewPresentation(item.state.reviewReady, item.state.reviewDecision, reviewBusy) : null;
        const reviewPrefix = review?.descriptionPrefix ? `${review.descriptionPrefix} · ` : '';
        const comparisonPrefix = item.state?.reviewComparisonDetail ? ' · local comparison unavailable' : '';
        const description = item.state
          ? `${reviewPrefix}${timestamp(item.mtimeMs)} · ${this.modeLabel('incoming')}${comparisonPrefix}${item.state.bootstrapRecovery?.state === 'host-bootstrap-recovery' ? ' · recovered bootstrap' : ''}`
          : blocked ? `Blocked · ${item.blockedSummary || 'carrier qualification failed'}` : 'Loading…';
        const root = new OperatorNode({
          kind: 'package', section: 'incoming', id: `incoming:package:${item.packagePath}`, label: packageDisplayName(item.filename, false),
          description,
          tooltip: blocked ? `${item.packagePath}\n${item.blockedSummary || 'Carrier qualification failed.'}` : item.state?.reviewComparisonDetail ? `${item.packagePath}\nLocal comparison unavailable: ${item.state.reviewComparisonDetail}` : item.packagePath,
          packagePath: item.packagePath,
          contextValue: item.state ? review?.contextValue || 'tiinex.incomingPackage' : blocked ? 'tiinex.incomingPackageBlocked' : 'tiinex.incomingPackageLoading',
          collapsible: index === 0 || blocked ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.Collapsed
        });
        if (review?.icon === 'pending') root.iconPath = new vscode.ThemeIcon('question');
        else if (review?.icon === 'accepted') root.iconPath = new vscode.ThemeIcon('check');
        else if (review?.icon === 'rejected') root.iconPath = new vscode.ThemeIcon('close');
        return root;
      })];
    }
    const standalone = this.standaloneIncoming.get(node.data.packagePath || '');
    if (standalone) {
      const logical = await this.logicalWorkspaceProjectionChildren('incoming', node);
      return logical || [];
    }
    const pending = this.incomingPending.get(path.resolve(node.data.packagePath || ''));
    if (pending?.phase === 'blocked') return [
      messageNode('incoming', pending.blockedSummary || 'Carrier qualification failed.'),
      messageNode('incoming', 'No Handoff route was accepted and no Workspace bytes were applied.')
    ];
    if (pending) return [messageNode('incoming', 'Qualifying Handoff package…')];
    const state = this.incomingState(node.data.packagePath || '');
    if (!state) return [];
    // A Discovery folder may be cleared after activation. Do not attempt to
    // read carrier ZIP members from a missing/changed source while rendering
    // an expanded Incoming row; the root remains closeable or refreshable.
    const source = await incomingSourceStatus(state.index);
    if (source !== 'current') return [messageNode('incoming', incomingSourceUnavailableMessage(source))];
    const index = state.index;
    if (node.data.kind === 'package') return this.delta('incoming') ? this.deltaPackageProjection('incoming', index) : this.packageProjection('incoming', index);
    const pointerChildren = await this.pointerTargetChildren('incoming', node, index);
    if (pointerChildren) return pointerChildren;
    if (node.data.kind === 'workspaceArchive') {
      const workspace = index.workspaces.find((item) => item.workspaceId === node.data.workspaceId);
      const rawArtifacts = await this.filterDeltaArtifacts('incoming', index, workspace?.workspaceId || '', workspace?.artifacts || []);
      const artifacts = artifactsForLineageMode(rawArtifacts, this.lineage('incoming'));
      return this.decoratePortableLeafNodes('incoming', this.fileArtifactRoots('incoming', workspace?.workspaceId || '', artifacts, index.packagePath), workspace?.workspaceId || '', index.packagePath, rawArtifacts);
    }
    if (node.data.kind === 'directory' && node.data.pathPrefix?.startsWith('outer:')) return this.outerCarrierFileChildren('incoming', index, node.data.pathPrefix.slice('outer:'.length), await this.packageDeltaView(index));
    const logical = await this.logicalWorkspaceProjectionChildren('incoming', node);
    if (logical) return logical;
    const sourceArtifacts = await this.artifactsForNode('incoming', node);
    const projected = this.artifactProjectionChildren('incoming', node, sourceArtifacts);
    return node.data.workspaceId ? this.decoratePortableLeafNodes('incoming', projected, node.data.workspaceId, node.data.packagePath || '', await this.rawWorkspaceArtifacts('incoming', node.data.workspaceId, node.data.packagePath || '')) : projected;
  }

  private async openIncomingWorkspaceFolder(node?: OperatorNode): Promise<void> {
    const source = this.standaloneIncoming.get(node?.data.packagePath || '');
    if (!source || source.candidate.kind !== 'directory') return;
    try {
      const current = await qualifyLocalWorkspaceChoice(this.extensionPath,source.choice.root,source.choice.workspaceId);
      if (!current || current.workspaceTargetPath !== source.choice.workspaceTargetPath) throw new Error('tiinex.workspace-import.identity-changed');
      const folders = vscode.workspace.workspaceFolders || [];
      const matching = (await this.localWorkspaceChoices(true)).find(item => item.workspaceId === current.workspaceId);
      if (matching && !sameRepositoryRoot(matching.root,current.root)) {
        await vscode.window.showInformationMessage(`Workspace ${current.workspaceId} is already open at ${matching.root}. Use Replace to review a different representation.`); return;
      }
      if (folders.some(folder => sameRepositoryRoot(folder.uri.fsPath,current.root))) return;
      if (!vscode.workspace.updateWorkspaceFolders(folders.length,0,{uri:vscode.Uri.file(current.root)})) throw new Error('tiinex.workspace-import.open-folder-declined');
    } catch (error) { await vscode.window.showErrorMessage(`Tiinex Open Workspace Folder: ${shortMessage(error)}`); }
  }

  private async importIncomingWorkspace(node?: OperatorNode): Promise<void> {
    const sourcePath = node?.data.packagePath || '';
    const id = node?.data.workspaceId || '';
    if (!sourcePath || !id) return;
    const standalone = this.standaloneIncoming.get(sourcePath);
    const state = this.incomingState(sourcePath);
    const workspace = state?.index.workspaces.find(item => item.workspaceId === id);
    if (!standalone && (!state || !workspace)) return;
    try {
      const mounted = (await this.localWorkspaceChoices(true)).find(item => item.workspaceId === id);
      if (mounted) {
        await vscode.window.showInformationMessage(`Workspace ${id} is already open at ${mounted.root}. Use its reviewed Replace action instead of importing a duplicate.`);
        return;
      }
      const childName = workspaceImportChildName(id);
      const parent = await vscode.window.showOpenDialog({canSelectFiles:false,canSelectFolders:true,canSelectMany:false,title:`Select parent directory for Workspace ${id}`,openLabel:'Import'});
      if (!parent?.length) return;
      const parentRoot = await realpath(parent[0].fsPath);
      const destination = path.join(parentRoot,childName);
      const run = async (root: string) => {
        const runtime = await prepareHostCoreRuntime(this.extensionPath, (vscode.workspace.workspaceFolders || []).map(folder=>folder.uri.fsPath));
        try {
          const qualified = await qualifyStandaloneRoot(runtime,root);
          if (qualified.workspaceId !== id) throw new Error('tiinex.workspace-import.identity-mismatch');
          let existing = false;
          try { const info = await lstat(destination); if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('tiinex.workspace-import.destination-not-ordinary-directory'); existing = true; }
          catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
          let plan: Awaited<ReturnType<typeof planWorkspaceImportMerge>> | undefined;
          if (existing) {
            const targetChoice = await qualifyStandaloneRoot(runtime,destination);
            if (targetChoice.workspaceId !== id || targetChoice.workspaceTargetPath !== qualified.workspaceTargetPath) throw new Error('tiinex.workspace-import.destination-workspace-identity-mismatch');
            plan = await planWorkspaceImportMerge(root,destination);
            if (plan.conflicts.length) {
              await vscode.window.showWarningMessage(`Import conflict at ${destination}. No files changed. Conflicting paths: ${plan.conflicts.join(', ')}`,{modal:true});
              return;
            }
          }
          const mode = await vscode.window.showQuickPick([
            {label:'Import only',description:'Do not change the open VS Code Workspace',mount:false},
            {label:'Import and add to VS Code Workspace',description:'Add the imported directory as a multi-root folder',mount:true}
          ],{title:plan ? `Merge ${id}: ${plan.additions.length} new paths; ${plan.existing.length} identical` : `Import ${id} at ${destination}`,ignoreFocusOut:true});
          if (!mode) return;
          if (await vscode.window.showWarningMessage(plan ? `Add ${plan.additions.length} new paths at ${destination}? Existing files are preserved.` : `Import a new Workspace at ${destination}? Existing directories will not be replaced.`, {modal:true}, 'Import') !== 'Import') return;
          // Recheck identity after review; no fallback to Replace or implicit deletion.
          if (plan) {
            const again = await qualifyStandaloneRoot(runtime,destination);
            if (again.workspaceId !== id || again.workspaceTargetPath !== qualified.workspaceTargetPath) throw new Error('tiinex.workspace-import.destination-workspace-identity-mismatch');
          }
          const target = plan ? await applyWorkspaceImportMerge(plan) : await copyWorkspaceIntoNewChild(root,parentRoot,id);
          const imported = await qualifyStandaloneRoot(runtime,target);
          if (imported.workspaceId !== id || imported.workspaceTargetPath !== qualified.workspaceTargetPath) throw new Error('tiinex.workspace-import.result-identity-mismatch');
          this.standaloneIncoming.set(target,{ candidate:{source:target,kind:'directory',name:path.basename(target)},choice:imported,scratch:'' });
          this.localWorkspaceChoicesCache = null;
          this.localLeafContextCache.delete(id);
          this.workspaceDiscoveryProvider.refresh();
          this.incomingProvider.refresh();
          if (mode.mount) {
            const folders = vscode.workspace.workspaceFolders || [];
            if (!folders.some(folder => sameRepositoryRoot(folder.uri.fsPath,target)) && !vscode.workspace.updateWorkspaceFolders(folders.length,0,{uri:vscode.Uri.file(target)})) {
              await vscode.window.showWarningMessage(`Imported ${id} at ${target}, but VS Code did not add the folder. The import is preserved.`);
              return;
            }
          }
          await vscode.window.showInformationMessage(`Imported Workspace ${id} at ${target}. Existing files unchanged.`);
        } finally { await runtime.dispose(); }
      };
      if (standalone) await run(standalone.choice.root);
      else if (state && workspace) {
        const scratch = await mkdtemp(path.join(os.tmpdir(),'tiinex-import-workspace-'));
        try {
          const exact = await copyQualifiedIncomingSnapshot(state.index,path.join(scratch,'carrier.zip'));
          await withZipFile(exact, outer=>withZipEntryFile(outer,workspace.archivePath, archive=>withZipFile(archive, async inner=>{const root=path.join(scratch,'material'); await inner.extract(root); await run(root);},{exactPaths:true})),{exactPaths:true});
        } finally { await rm(scratch,{recursive:true,force:true}); }
      }
    } catch (error) { await vscode.window.showErrorMessage(`Tiinex Workspace import: ${shortMessage(error)}`); }
  }

  private async resolveIncomingTargetChoices(state: IncomingState, workspaceIds: string[], forcedStrategy?: IncomingApplyStrategy): Promise<PackageWorkspaceChoice[] | null> {
    let local: PackageWorkspaceChoice[] = [];
    try {
      local = await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: 'Tiinex qualifying local repositories', cancellable: false },
        () => loadIncomingLocalWorkspaceChoices(this.extensionPath)
      );
    } catch (error) {
      await vscode.window.showErrorMessage(`Tiinex repository mapping blocked: ${shortMessage(error)}`);
      return null;
    }
    const byId = new Map(local.map((item) => [item.workspaceId, item]));
    const resolved: PackageWorkspaceChoice[] = [];
    const defaultParent = preferredRepositoryParent((vscode.workspace.workspaceFolders || []).map((item: vscode.WorkspaceFolder) => item.uri.fsPath));
    for (const workspaceId of workspaceIds) {
      const existing = byId.get(workspaceId);
      if (existing) { resolved.push(existing); continue; }
      const carried = state.index.workspaces.find((item) => item.workspaceId === workspaceId);
      if (!carried) throw new Error(`tiinex.incoming-apply.workspace-missing:${workspaceId}`);
      for (;;) {
        const selected = await vscode.window.showOpenDialog({
          canSelectFiles: false,
          canSelectFolders: true,
          canSelectMany: false,
          title: `Locate local repository for ${carried.label || workspaceId}`,
          defaultUri: defaultParent ? vscode.Uri.file(defaultParent) : undefined,
          openLabel: 'Use Repository'
        });
        if (!selected?.length) return null;
        const qualified = await vscode.window.withProgress(
          { location: vscode.ProgressLocation.Notification, title: `Tiinex qualifying ${carried.label || workspaceId}`, cancellable: false },
          () => qualifyLocalWorkspaceChoice(this.extensionPath, selected[0].fsPath, workspaceId)
        );
        if (qualified) { resolved.push(qualified); break; }
        const choice = await vscode.window.showWarningMessage(
          `${selected[0].fsPath}

does not qualify as the selected Tiinex Workspace ${workspaceId}. No source was changed.`,
          { modal: true },
          'Choose Another'
        );
        if (choice !== 'Choose Another') return null;
      }
    }
    return resolved;
  }

  private async prepareIncomingRepositorySession(state: IncomingState, workspaceIds: string[], forcedStrategy?: IncomingApplyStrategy): Promise<'ready' | 'deferred' | 'cancelled'> {
    const targets = await this.resolveIncomingTargetChoices(state, workspaceIds, forcedStrategy);
    if (!targets) return 'cancelled';
    const targetValidation = validateWorkspaceTargetMapping(targets.map((item) => ({ workspaceId: item.workspaceId, root: item.root })));
    if (targetValidation.status === 'blocked') {
      const duplicateText = targetValidation.duplicateRoots.map((item) => `${item.workspaceIds.join(', ')} → ${item.root}`).join('\n');
      const overlapText = targetValidation.overlappingRoots.map((item) => `${item.parentRoot} ↔ ${item.childRoot}`).join('\n');
      await vscode.window.showErrorMessage(
        `Tiinex Incoming blocked before mutation: selected Workspace targets do not form independent repository roots.${duplicateText ? `\n\nMultiple full Workspace snapshots target one repository:\n${duplicateText}` : ''}${overlapText ? `\n\nNested repository roots overlap:\n${overlapText}` : ''}\n\nNo source was changed. Split this into independent operations unless shared Tiinex Tooling explicitly qualifies a combined mutation shape.`,
        { modal: true }
      );
      return 'cancelled';
    }
    const openRoots = (vscode.workspace.workspaceFolders || []).map((item: vscode.WorkspaceFolder) => item.uri.fsPath);
    const session = planWorkspaceSession(openRoots, targets.map((item) => item.root));
    if (session.transition === 'none') return 'ready';
    if (session.transition === 'single-root-unavailable') {
      const root = session.targetRoots[0] || targets[0]?.root || '';
      await vscode.window.showWarningMessage(
        `The selected repository is not open in this VS Code window:

${root}

Tiinex will not mutate a hidden repository and will not create a multi-root workspace for a one-repository operation. Open that repository as a normal folder, then retry the Incoming review.`,
        { modal: true },
        'OK'
      );
      return 'cancelled';
    }
    const mapping = targets.map((item) => `• ${item.workspaceId} → ${item.root}`).join('\n');
    const accepted = await vscode.window.showWarningMessage(
      `This Incoming operation targets ${session.distinctTargetRootCount} repositories.

${mapping}

Tiinex will open a dedicated temporary multi-root workspace in a new VS Code window containing only these repositories. The current window/workspace is not modified, and no repository source changes occur before the resumed Review Plan reaches its final Execute step.`,
      { modal: true },
      'Open Multi-Repo Workspace'
    );
    if (accepted !== 'Open Multi-Repo Workspace') return 'cancelled';
    const prepared = await prepareIncomingMultiRootSession(this.context.globalStorageUri.fsPath, {
      packagePath: state.index.packagePath,
      workspaceIds,
      forcedStrategy,
      targetRoots: [...session.targetRoots]
    });
    await vscode.commands.executeCommand('vscode.openFolder', vscode.Uri.file(prepared.workspaceFile), true);
    await vscode.window.showInformationMessage('Tiinex opened a dedicated multi-repo workspace. Continue the Incoming Review Plan in the new window.');
    return 'deferred';
  }

  private async runIncomingApply(state: IncomingState, workspaceIds: string[], forcedStrategy?: IncomingApplyStrategy): Promise<void> {
    try {
      const result = await applyIncomingWorkspaces(this.extensionPath, state.index, workspaceIds, forcedStrategy);
      if (!result) return;
      for (const workspaceId of result.affectedWorkspaceIds) state.appliedWorkspaceIds.add(workspaceId);
      state.reviewDecision = '';
      state.reviewPerformed = true;
      this.deltaCache.clear();
      for (const item of this.incoming) {
        const key = path.resolve(item.index.packagePath);
        this.incomingReviewGeneration.set(key, (this.incomingReviewGeneration.get(key) || 0) + 1);
        item.reviewReady = false;
      }
      // Replace/Merge changes local roots, not the carried archive. Preserve
      // the Core-qualified carrier orientation only while its exact source
      // identity remains current. Recalculate local review independently.
      const stale = await Promise.all(this.incoming.map((item) => incomingSourceStatus(item.index)));
      if (stale.some((value) => value !== 'current')) {
        await this.refreshIncoming(); // altered bytes must be requalified
      } else {
        this.incomingRestoreEpoch += 1;
        for (const item of this.incoming) {
          item.reviewReady = false;
          item.reviewComparisonDetail = undefined;
        }
        this.deltaCache.clear();
        this.incomingProvider.refresh();
        this.discoveryProvider.refresh();
        await this.updateUiContexts();
        for (const item of this.incoming) this.queueIncomingReviewReadiness(item);
      }
      this.outgoingProvider.refresh();
    } catch (error) {
      recordExtensionHostAcceptanceEvent('incoming-apply-blocked', { strategy: forcedStrategy || '', message: shortMessage(error) });
      if (!extensionHostAcceptanceEnabled()) {
        await vscode.window.showErrorMessage(`Tiinex ${forcedStrategy === 'merge' ? 'Merge' : forcedStrategy === 'replace' ? 'Replace' : 'Incoming'} review blocked: ${shortMessage(error)}`, 'Show Details').then(async (choice: string | undefined) => {
          if (choice === 'Show Details') await vscode.window.showErrorMessage(String(error instanceof Error ? error.stack || error.message : error), { modal: true });
        });
      }
    }
  }

  private async resumeIncomingMultiRootSession(): Promise<void> {
    const openRoots = (vscode.workspace.workspaceFolders || []).map((item: vscode.WorkspaceFolder) => item.uri.fsPath);
    const pending = await consumeIncomingMultiRootResume(this.context.globalStorageUri.fsPath, vscode.workspace.workspaceFile, openRoots);
    if (!pending) return;
    try {
      if (!this.incomingState(pending.packagePath)) await this.setIncoming(pending.packagePath);
      const state = this.incomingState(pending.packagePath);
      if (!state) throw new Error('tiinex.incoming-resume.package-unavailable');
      const action = await vscode.window.showInformationMessage(
        `Tiinex multi-repo workspace is ready for ${pending.workspaceIds.length} selected Workspace${pending.workspaceIds.length === 1 ? '' : 's'}. No repository source has changed.`,
        'Review Plan',
        'Later'
      );
      if (action === 'Review Plan') await this.runIncomingApply(state, pending.workspaceIds, pending.forcedStrategy);
    } catch (error) {
      await vscode.window.showErrorMessage(`Tiinex Incoming resume blocked: ${shortMessage(error)}`);
    }
  }

  private async mergeReplaceIncoming(node?: OperatorNode, forcedStrategy?: IncomingApplyStrategy): Promise<void> {
    const direct = this.standaloneIncoming.get(node?.data.packagePath || '');
    if (direct) {
      try {
        const local = (await this.localWorkspaceChoices(true)).find(item => item.workspaceId === direct.choice.workspaceId);
        if (!local) { await this.importIncomingWorkspace(node); return; }
        if (sameRepositoryRoot(local.root,direct.choice.root)) { await vscode.window.showInformationMessage('This exact Workspace directory is already open.'); return; }
        const verifySource = async () => {
          if (this.standaloneIncoming.get(direct.candidate.source) !== direct) throw new Error('tiinex.incoming-apply.direct-source-closed');
          if (direct.candidate.kind === 'archive') {
            await withStandaloneWorkspaceRoots([direct.candidate], async ([fresh]) => {
              const expected = direct.archiveFiles, actual = fresh.archiveFiles;
              if (!expected || !actual || expected.size !== actual.size || [...expected].some(([p,f]) => actual.get(p)?.sha256 !== f.sha256 || actual.get(p)?.bytes !== f.bytes)) throw new Error('tiinex.incoming-apply.direct-archive-changed');
            });
          }
        };
        await applyIncomingWorkspaces(this.extensionPath,null,[direct.choice.workspaceId],forcedStrategy,{choice:direct.choice,verifySource});
        this.localWorkspaceChoicesCache = null;
        this.localLeafContextCache.delete(direct.choice.workspaceId);
        this.deltaCache.clear();
        this.incomingProvider.refresh(); this.outgoingProvider.refresh(); this.workspaceDiscoveryProvider.refresh();
        for (const item of this.incoming) this.queueIncomingReviewReadiness(item);
      } catch (error) { await vscode.window.showErrorMessage(`Tiinex Incoming review blocked: ${shortMessage(error)}`); }
      return;
    }
    const state = this.incomingState(node?.data.packagePath || '');
    if (!state) return;
    const selectionKey = path.resolve(state.index.packagePath);
    if (this.incomingWorkspacePickBusy.has(selectionKey)) return;
    this.incomingWorkspacePickBusy.add(selectionKey);
    try {
    const current = await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: 'Tiinex preparing Incoming review', cancellable: false },
      async (progress) => { progress.report({ message: 'Verifying carrier source...' }); return this.guardIncomingSource(state); }
    );
    if (!current) return;
    let workspaceIds: string[];
    if (node?.data.workspaceId) workspaceIds = [node.data.workspaceId];
    else {
      // Preselection is presentation only: Core's shared source comparison owns
      // whether an Incoming Workspace is an exact byte match. The VS Code host
      // merely reflects that qualification in the multi-select UX.
      const choices = state.index.workspaces
        .filter((workspace) => !state.appliedWorkspaceIds.has(workspace.workspaceId))
        .map((workspace) => ({
          label: workspace.label || workspace.workspaceId,
          description: workspace.workspaceId,
          detail: `${workspace.repository || '(repository not declared)'}${workspace.ref ? ` @ ${workspace.ref}` : ' · Ref unasserted'}`,
          workspaceId: workspace.workspaceId
        }));
      if (!choices.length) {
        await vscode.window.showInformationMessage('Every Workspace in this Incoming package is already applied in this session.');
        return;
      }
      const selected = await pickIncomingWorkspaces(choices, async () => {
        const delta = await this.packageDeltaView(state.index);
        return new Set([...delta.workspaces].filter(([, item]) => item.state === 'exact').map(([id]) => id));
      }, forcedStrategy === 'merge' ? 'Review Merge Plan' : forcedStrategy === 'replace' ? 'Review Replace Plan' : 'Review Incoming Merge / Replace Plan');
      if (!selected) return;
      workspaceIds = selected;
      if (!workspaceIds.length) return;
    }
    if (forcedStrategy === 'replace' && workspaceIds.length === 1) {
      const local = await loadIncomingLocalWorkspaceChoices(this.extensionPath);
      if (!local.some(item=>item.workspaceId===workspaceIds[0])) {
        const action = await vscode.window.showQuickPick(['Import New Workspace', 'Locate Existing Workspace'], {title:`${workspaceIds[0]} is not mounted`});
        if (!action) return;
        if (action === 'Import New Workspace') { await this.importIncomingWorkspace(new OperatorNode({kind:'workspace', section:'incoming', id:`import:${workspaceIds[0]}`,label:workspaceIds[0],packagePath:state.index.packagePath,workspaceId:workspaceIds[0]})); return; }
      }
    }
    const session = await this.prepareIncomingRepositorySession(state, workspaceIds, forcedStrategy);
    if (session !== 'ready') return;
    await this.runIncomingApply(state, workspaceIds, forcedStrategy);
    } finally { this.incomingWorkspacePickBusy.delete(selectionKey); }
  }

  private async autoShowIncomingPartyHandoff(
    state: IncomingState,
    lookup?: Promise<{ ok: true; operator: ResolvedOperatorParty } | { ok: false; error: unknown }>
  ): Promise<void> {
    const policy = this.config().get<'no' | 'ask' | 'yes'>('incoming.autoShowPartyHandoff', 'ask');
    if (policy === 'no') return;
    const started = Date.now();
    // Resolve against the same prefetched, Core-qualified local Workspace
    // choices already used by authoring; explicit Send to Incoming starts the
    // lookup alongside carrier orientation instead of after it.
    const candidate = lookup ? await lookup : { ok: true as const, operator: await resolveOperatorParty(this.extensionPath, undefined, () => this.localWorkspaceChoices()) };
    if (!candidate.ok) throw candidate.error;
    const operator = candidate.operator;
    console.info(`Tiinex Incoming role-matched preview: Operator Party resolved in ${Date.now() - started} ms`);
    if (!['resolved', 'unknown'].includes(operator.state) || !operator.displayName) return;
    const recipientLabels = new Set(operator.recipientLabels.map((value) => String(value || '').trim().toLocaleLowerCase()).filter(Boolean));
    if (!recipientLabels.size) return;
    const matches = qualifiedRoutes(state.orientation).filter((route) => recipientLabels.has(String(route.to || '').trim().toLocaleLowerCase()));
    if (!matches.length) return;
    if (policy === 'ask') {
      const noun = matches.length === 1 ? 'Handoff' : `${matches.length} Handoffs`;
      const scope = operator.recipientLabels.length > 1 ? ` (${operator.recipientLabels.join(', ')})` : '';
      const accepted = await vscode.window.showInformationMessage(
        `Open ${noun} in Operator Party scope ${operator.displayName}${scope}?`,
        { modal: true },
        'Open Handoff'
      );
      if (accepted !== 'Open Handoff') return;
    }
    const presentationStarted = Date.now();
    await vscode.commands.executeCommand('tiinex.incoming.focus');
    for (const route of matches) {
      await this.openRouteHandoff(state, route);
      await this.revealIncomingRoute(state, route);
    }
    console.info(`Tiinex Incoming role-matched preview: ${matches.length} qualified Handoff routes opened/revealed in ${Date.now() - presentationStarted} ms`);
  }

  private async openRouteHandoff(state: IncomingState, route: QualifiedRouteReceipt): Promise<boolean> {
    const workspace = state.index.workspaces.find((item) => item.workspaceId === route.workspaceId);
    const artifact = workspace?.artifacts.find((item) => normalizePath(item.path) === normalizePath(route.workspaceRelativeHandoffPath));
    if (!artifact) return false;
    await this.openCarrierMarkdown(state.index, route.workspaceId, artifact.path, true);
    return true;
  }

  private async revealIncomingRoute(state: IncomingState, route: QualifiedRouteReceipt): Promise<void> {
    const roots = await this.children('incoming');
    const root = roots.find((item) => path.resolve(item.data.packagePath || '') === path.resolve(state.index.packagePath));
    if (!root) return;
    await this.revealIncomingNode(root, { expand: true, select: false, focus: false });

    if (this.projection('incoming') === 'logical') {
      const rootChildren = await this.children('incoming', root);
      const workspace = rootChildren.find((item) => item.data.kind === 'workspace' && item.data.workspaceId === route.workspaceId);
      if (!workspace) return;
      await this.revealIncomingNode(workspace, { expand: true, select: false, focus: false });
      const workspaceChildren = await this.children('incoming', workspace);
      const handoff = workspaceChildren.find((item) =>
        item.data.groupName === `resolved-handoff:${normalizePath(route.pointerPath)}` ||
        normalizePath(item.data.artifact?.path || '') === normalizePath(route.workspaceRelativeHandoffPath)
      );
      if (!handoff) return;
      await this.revealIncomingNode(handoff, { expand: true, select: true, focus: false });
      return;
    }

    let parent = root;
    const segments = normalizePath(route.pointerPath).split('/').filter(Boolean);
    for (const segment of segments.slice(0, -1)) {
      const children = await this.children('incoming', parent);
      const directory = children.find((item) => item.data.kind === 'directory' && String(item.label) === segment);
      if (!directory) return;
      await this.revealIncomingNode(directory, { expand: true, select: false, focus: false });
      parent = directory;
    }
    const pointerChildren = await this.children('incoming', parent);
    const pointer = pointerChildren.find((item) => normalizePath(item.data.artifact?.path || '') === normalizePath(route.pointerPath));
    if (!pointer) return;
    await this.revealIncomingNode(pointer, { expand: true, select: false, focus: false });
    const targets = await this.children('incoming', pointer);
    const target = targets.find((item) => normalizePath(item.data.artifact?.path || item.data.tooltip || '') === normalizePath(route.workspaceRelativeHandoffPath)) || targets[0];
    if (target) await this.revealIncomingNode(target, { expand: true, select: true, focus: false });
  }

  private async revealIncomingNode(node: OperatorNode, options: { expand?: boolean | number; select?: boolean; focus?: boolean }): Promise<void> {
    const reveal = (this.incomingView as any).reveal;
    if (typeof reveal !== 'function') return;
    await reveal.call(this.incomingView, node, options);
  }

  private async confirmReplaceOutgoing(): Promise<boolean> {
    if (!this.outgoing) return true;
    const accepted = await vscode.window.showWarningMessage(
      'Replace the current Outgoing context? Preview-only Handoff drafts in this context will be discarded.',
      { modal: true },
      'Replace',
      'Cancel'
    );
    return accepted === 'Replace';
  }
  private async pickOutgoingParent(): Promise<string | null> {
    if (!this.incoming.length) return '';
    const items: Array<vscode.QuickPickItem & { packagePath: string }> = [
      {
        label: '$(add) Blank',
        description: 'Start a new carrier at major 001',
        packagePath: ''
      },
      ...this.incoming.map((state) => ({
        label: `$(archive) ${state.index.filename}`,
        description: 'Continue this exact Incoming package',
        detail: timestamp(state.index.mtimeMs),
        packagePath: state.index.packagePath
      }))
    ];
    const acceptanceParent = extensionHostAcceptanceOutgoingParent(items.map((item) => item.packagePath).filter(Boolean));
    if (acceptanceParent !== undefined) return acceptanceParent;
    const selected = await vscode.window.showQuickPick(items, {
      title: 'New Outgoing',
      placeHolder: 'Blank, or continue one of the open Incoming packages',
      canPickMany: false,
      ignoreFocusOut: true
    });
    return selected ? selected.packagePath : null;
  }

  private async pickOutgoingParentTopology(packagePath: string): Promise<{ routePointer: string; routeId: string; consolidation: boolean; ordinal: number } | null> {
    const incoming = this.incomingState(packagePath) || this.outgoingRetainedCarriers.get(path.resolve(packagePath));
    if (!incoming) return { routePointer: '', routeId: '', consolidation: false, ordinal: 1 };
    const routes = qualifiedRoutes(incoming.orientation);
    if (routes.length <= 1) {
      const route = routes[0];
      return { routePointer: route?.pointerPath || '', routeId: route?.id || '', consolidation: false, ordinal: 1 };
    }
    const selected = await vscode.window.showQuickPick([
      {
        label: `$(combine) Consolidate all ${routes.length} qualified parent routes`,
        description: 'Recommended after a parallel or multi-route batch',
        detail: 'Core allocates the canonical N+1 consolidation child from the common carrier frontier.',
        consolidation: true,
        ordinal: routes.length + 1,
        route: null as QualifiedRouteReceipt | null
      },
      ...routes.map((route, index) => ({
        label: `$(git-branch) Continue parent route ${index + 1} · ${route.from} → ${route.to}`,
        description: route.pointerPath,
        detail: `${route.workspaceId}: ${route.workspaceRelativeHandoffPath}`,
        consolidation: false,
        ordinal: index + 1,
        route
      }))
    ], {
      title: 'New Outgoing · Parent route topology',
      placeHolder: 'Consolidate the qualified parent batch or continue one exact parent route.',
      canPickMany: false,
      ignoreFocusOut: true
    });
    if (!selected) return null;
    if (selected.consolidation) return { routePointer: '', routeId: '', consolidation: true, ordinal: selected.ordinal };
    return { routePointer: selected.route?.pointerPath || '', routeId: selected.route?.id || '', consolidation: false, ordinal: selected.ordinal };
  }

  private async projectOutgoingTransportName(packagePath: string, mode: 'continuation' | 'major', ordinal = 1, folder = ''): Promise<string> {
    const lineage = (this.incomingState(packagePath) || this.outgoingRetainedCarriers.get(path.resolve(packagePath)))?.orientation?.carrierLineage;
    const parentFilename = lineage?.prefix && lineage?.dimension ? `${lineage.prefix}-${lineage.dimension}.handoff-package.zip` : path.basename(packagePath);
    if (!parentFilename) throw new Error('tiinex.outgoing.transport-parent-filename-required');
    const roots = (vscode.workspace.workspaceFolders || []).map((item: vscode.WorkspaceFolder) => item.uri.fsPath);
    const runtime = await prepareHostCoreRuntime(this.extensionPath, roots, nodeExecutable());
    try {
      const existing = mode === 'major' && folder ? await existingCarrierFilenames(folder) : [];
      const projected = await projectHandoffCarrierTransportName(runtime, parentFilename, mode, ordinal, existing);
      if (projected.status !== 'ready' || !projected.filename) throw new Error(`tiinex.outgoing.transport-name-blocked:${projected.reasonCode || projected.status}`);
      return String(projected.filename).replace(/\.handoff-package\.zip$/i, '').trim();
    } finally { await runtime.dispose(); }
  }

  private async newOutgoing(): Promise<void> {
    if (!await this.confirmReplaceOutgoing()) return;
    const previous = this.outgoing;
    const packageParentPath = await this.pickOutgoingParent();
    if (packageParentPath === null) return;

    let name = '';
    let carrierPrefix = '';
    let resolvedParentPath = packageParentPath;
    let resolvedParentDimension = '';
    let packageParentRoutePointer = '';
    let packageParentRouteId = '';
    let packageParentOrdinal = 0;
    let packageConsolidation = false;
    let localMajorParent = false;
    let packageMajorReason = '';
    if (packageParentPath) {
      const parentState = this.incomingState(packageParentPath);
      resolvedParentDimension = String(parentState?.orientation?.carrierLineage?.dimension || '').trim();
      carrierPrefix = String(parentState?.orientation?.carrierLineage?.prefix || '').trim();
      if (!resolvedParentDimension || !carrierPrefix) {
        await vscode.window.showErrorMessage('Tiinex New Outgoing blocked: the selected Incoming carrier has no usable lineage identity.');
        return;
      }
      const topology = await this.pickOutgoingParentTopology(packageParentPath);
      if (!topology) return;
      // The selected parent topology owns the continuation ordinal. Ask Core for
      // the exact child name only after the operator selects route 1/2/... or the
      // N+1 consolidation child; never derive it from the active operator Role.
      name = await this.projectOutgoingTransportName(packageParentPath, 'continuation', topology.ordinal);
      if (!name) {
        await vscode.window.showErrorMessage('Tiinex New Outgoing blocked: Core did not project a continuation carrier name for the selected parent topology.');
        return;
      }
      packageParentRoutePointer = topology.routePointer;
      packageParentRouteId = topology.routeId;
      packageParentOrdinal = topology.ordinal;
      packageConsolidation = topology.consolidation;
    } else {
      const localRoots = (vscode.workspace.workspaceFolders || []).map((item: vscode.WorkspaceFolder) => item.uri.fsPath);
      const defaultParent = preferredRepositoryParent(localRoots);
      const focus = rootOutgoingPrefix(path.basename(defaultParent || localRoots[0] || 'tiinex') || 'tiinex');
      const entered = await vscode.window.showInputBox({
        title: 'New Outgoing · Blank',
        prompt: 'Outgoing prefix. Tiinex allocates the next monotonic carrier Major for this prefix; an existing Parent is optional and is not inferred.',
        value: focus,
        ignoreFocusOut: true
      });
      if (!entered?.trim()) return;
      const prefix = rootOutgoingPrefix(entered);
      carrierPrefix = prefix;
      const allocation = await this.resolveRootOutgoingAllocation(prefix);
      if (allocation.state === 'ready') {
        resolvedParentDimension = allocation.dimension;
        packageMajorReason = 'VS Code requested the next monotonic carrier Major for this Outgoing prefix';
        name = `${prefix}-${allocation.dimension}`;
      } else {
        packageMajorReason = 'VS Code requested the next monotonic carrier Major for this Outgoing prefix';
        name = `${prefix}-001`;
      }
    }

    this.outgoing = { name, carrierPrefix: carrierPrefix || rootOutgoingPrefix(name), packageParentPath: resolvedParentPath, packageParentDimension: resolvedParentDimension, packageParentRoutePointer, packageParentRouteId, packageParentOrdinal, packageConsolidation, localMajorParent, workspaces: [], drafts: [], packageMajorReason };
    this.outgoingLoading = true;
    this.outgoingProvider.refresh();
    await this.updateUiContexts();

    const accepted = await this.selectOutgoingWorkspaces(resolvedParentPath && !localMajorParent
      ? { kind: 'incoming', packagePath: resolvedParentPath }
      : { kind: 'local' });
    if (!accepted) {
      this.outgoing = previous;
      this.outgoingProvider.refresh();
      await this.updateUiContexts();
      return;
    }
    // `New` changes the selected source set; force one qualification refresh so
    // Outgoing checkbox/tree state reflects the accepted selection immediately.
    await this.refreshOutgoing();
  }

  private async resolveRootOutgoingAllocation(prefixValue: string, folderOverride = ''): Promise<any> {
    const prefix = rootOutgoingPrefix(prefixValue);
    const folder = String(folderOverride || this.outgoingFolder()).trim();
    if (!folder) return { state: 'none' };
    let existing: string[] = [];
    try { existing = await existingCarrierFilenames(folder); }
    catch { return { state: 'none' }; }
    const roots = (vscode.workspace.workspaceFolders || []).map((item: vscode.WorkspaceFolder) => item.uri.fsPath);
    const runtime = await prepareHostCoreRuntime(this.extensionPath, roots, nodeExecutable());
    try {
      const allocation = await projectHandoffCarrierMajorAllocation(runtime, prefix, existing);
      if (allocation.state !== 'ready' || !allocation.nextMajorDimension) return { state: 'none', reasonCode: allocation.reasonCode || allocation.state };
      return {
        state: 'ready',
        prefix,
        dimension: String(allocation.nextMajorDimension),
        nextMajorDimension: String(allocation.nextMajorDimension),
        filename: `${prefix}-${allocation.nextMajorDimension}.handoff-package.zip`,
        existingFilenames: existing
      };
    } finally { await runtime.dispose(); }
  }

  private async ensureRootOutgoingAllocation(folder: string): Promise<boolean> {
    if (!this.outgoing || this.outgoing.packageParentPath || !this.outgoing.packageMajorReason) return true;
    const prefix = this.outgoing.carrierPrefix || rootOutgoingPrefix(this.outgoing.name);
    const allocation = await this.resolveRootOutgoingAllocation(prefix, folder);
    if (allocation.state !== 'ready') {
      await vscode.window.showWarningMessage(`Tiinex Pack blocked: Core could not allocate the next carrier Major for prefix ${prefix}. ${allocation.reasonCode || 'No qualified Major allocation is available.'}`);
      return false;
    }
    this.outgoing.packageParentDimension = String(allocation.dimension || '');
    this.outgoing.packageParentRoutePointer = '';
    this.outgoing.packageParentRouteId = '';
    this.outgoing.packageParentOrdinal = 0;
    this.outgoing.packageConsolidation = false;
    this.outgoing.localMajorParent = false;
    this.outgoing.name = `${prefix}-${allocation.dimension}`;
    this.outgoing.carrierPrefix = prefix;
    this.invalidateOutgoingDerivedState();
    this.outgoingProvider.refresh();
    await this.updateUiContexts();
    return true;
  }

  private incomingCarrierDimension(packagePath = this.outgoing?.packageParentPath || ''): string {
    if (this.outgoing?.packageParentPath && path.resolve(packagePath || this.outgoing.packageParentPath) === path.resolve(this.outgoing.packageParentPath) && this.outgoing.packageParentDimension) {
      return String(this.outgoing.packageParentDimension || '').trim();
    }
    return String(this.incomingState(packagePath)?.orientation?.carrierLineage?.dimension || '').trim();
  }

  private async bumpOutgoingMajor(): Promise<void> {
    if (!this.outgoing || this.outgoing.packageMajorReason) return;
    if (this.outgoing.packageParentPath) {
      const prefix = this.outgoing.carrierPrefix || rootOutgoingPrefix(this.outgoing.name);
      const folder = this.outgoingFolder() || path.dirname(this.outgoing.packageParentPath);
      const allocation = await this.resolveRootOutgoingAllocation(prefix, folder);
      if (allocation.state !== 'ready') {
        await vscode.window.showWarningMessage(`Tiinex Major bump blocked: Core could not allocate the next Major for ${prefix}. ${allocation.reasonCode || 'No qualified allocation is available.'}`);
        return;
      }
      const nextDimension = String(allocation.dimension || '');
      if (!nextDimension) {
        await vscode.window.showWarningMessage('Tiinex Major bump blocked: Core did not return a next Major dimension.');
        return;
      }
      this.outgoing.name = `${prefix}-${nextDimension}`;
      this.outgoing.packageParentDimension = this.outgoing.packageParentDimension || this.incomingCarrierDimension(this.outgoing.packageParentPath);
      this.outgoing.packageMajorReason = STABLE_MAJOR_REASON;
      this.outgoing.packageParentRoutePointer = '';
      this.outgoing.packageParentRouteId = '';
      this.outgoing.packageParentOrdinal = 0;
      this.outgoing.packageConsolidation = false;
      this.outgoing.localMajorParent = true;
    } else {
      const prefix = this.outgoing.carrierPrefix || rootOutgoingPrefix(this.outgoing.name);
      const folder = this.outgoingFolder();
      const allocation = await this.resolveRootOutgoingAllocation(prefix, folder);
      if (allocation.state !== 'ready') {
        await vscode.window.showWarningMessage(`Tiinex Major bump blocked: Core could not allocate the next Major for ${prefix}. ${allocation.reasonCode || 'No qualified allocation is available.'}`);
        return;
      }
      this.outgoing.packageParentDimension = String(allocation.dimension || '');
      this.outgoing.localMajorParent = false;
      this.outgoing.name = `${prefix}-${allocation.dimension}`;
      this.outgoing.packageMajorReason = STABLE_MAJOR_REASON;
      this.outgoing.packageParentRoutePointer = '';
      this.outgoing.packageParentRouteId = '';
      this.outgoing.packageParentOrdinal = 0;
      this.outgoing.packageConsolidation = false;
    }
    this.invalidateOutgoingDerivedState();
    this.outgoingProvider.refresh();
    await this.updateUiContexts();
  }

  private async clearOutgoingMajor(): Promise<void> {
    if (!this.outgoing?.packageMajorReason) return;
    this.outgoing.packageMajorReason = '';
    if (this.outgoing.packageParentPath) {
      const parentPath = this.outgoing.packageParentPath;
      const parentState = this.incomingState(parentPath) || this.outgoingRetainedCarriers.get(path.resolve(parentPath));
      const topology = await this.pickOutgoingParentTopology(parentPath);
      if (!topology) {
        this.outgoing.packageMajorReason = STABLE_MAJOR_REASON;
        return;
      }
      const restoredName = await this.projectOutgoingTransportName(parentPath, 'continuation', topology.ordinal);
      if (!restoredName) {
        this.outgoing.packageMajorReason = STABLE_MAJOR_REASON;
        return;
      }
      this.outgoing.name = restoredName;
      this.outgoing.carrierPrefix = String(parentState?.orientation?.carrierLineage?.prefix || this.outgoing.carrierPrefix || rootOutgoingPrefix(restoredName)).trim();
      this.outgoing.packageParentDimension = String(parentState?.orientation?.carrierLineage?.dimension || '').trim();
      this.outgoing.localMajorParent = false;
      this.outgoing.packageParentRoutePointer = topology.routePointer;
      this.outgoing.packageParentRouteId = topology.routeId;
      this.outgoing.packageParentOrdinal = topology.ordinal;
      this.outgoing.packageConsolidation = topology.consolidation;
    } else {
      this.outgoing.packageParentDimension = '';
      this.outgoing.name = rootOutgoingLabel(this.outgoing.carrierPrefix || rootOutgoingPrefix(this.outgoing.name));
    }
    this.invalidateOutgoingDerivedState();
    this.outgoingProvider.refresh();
    await this.updateUiContexts();
  }

  private invalidateOutgoingDerivedState(): void {
    if (this.outgoing) this.outgoing.lastBuilt = undefined;
    this.outgoingPreviewRevision += 1;
    this.outgoingPreview = null;
  }

  private setOutgoingLoading(value: boolean): void {
    if (this.outgoingLoading === value) return;
    this.outgoingLoading = value;
    this.outgoingProvider.refresh();
  }

  private closeOutgoing(): void {
    this.outgoingLoading = false;
    this.invalidateOutgoingDerivedState();
    this.outgoing = null;
    this.outgoingRetainedCarriers.clear();
    this.outgoingProvider.refresh();
    void this.updateUiContexts();
  }

  private async refreshOutgoing(): Promise<void> {
    await this.requalifyOutgoingWorkspaceSources(true);
    this.invalidateOutgoingDerivedState();
    this.outgoingProvider.refresh();
    await this.updateUiContexts();
  }

  private async requalifyOutgoingWorkspaceSources(force = false): Promise<{ ready: boolean; invalidWorkspaceIds: string[] }> {
    if (!this.outgoing) return { ready: true, invalidWorkspaceIds: [] };
    const localWorkspaces = this.outgoing.workspaces.filter((item) => item.source === 'local');
    if (!localWorkspaces.length) return { ready: true, invalidWorkspaceIds: [] };

    let freshLocalChoices: PackageWorkspaceChoice[] = [];
    let loadFailure = '';
    try {
      freshLocalChoices = await this.localWorkspaceChoices(force);
    } catch (error) {
      loadFailure = shortMessage(error);
    }

    const invalidWorkspaceIds: string[] = [];
    for (const workspace of localWorkspaces) {
      const direct = workspace.standaloneSource ? this.standaloneIncoming.get(workspace.standaloneSource) : undefined;
      let directChoice: PackageWorkspaceChoice | null = null;
      if (direct && direct.choice.root === workspace.root && direct.candidate.kind === workspace.standaloneKind) {
        try {
          const runtime = await prepareHostCoreRuntime(this.extensionPath, (vscode.workspace.workspaceFolders || []).map(folder => folder.uri.fsPath));
          try { directChoice = await qualifyStandaloneRoot(runtime, direct.choice.root); } finally { await runtime.dispose(); }
        } catch { /* report the unavailable exact selected representation below */ }
      }
      const fresh = (workspace.standaloneSource ? (directChoice ? [directChoice] : []) : freshLocalChoices).find((item) =>
        item.workspaceId === workspace.workspaceId
        && sameRepositoryRoot(item.root, workspace.root)
        && normalizePath(item.workspaceTargetPath) === normalizePath(workspace.workspaceTargetPath || '')
      );
      if (!fresh) {
        workspace.sourceQualification = 'invalid';
        workspace.sourceQualificationDetail = loadFailure
          ? `Local Workspace requalification failed: ${loadFailure}`
          : 'The exact selected Local Workspace source no longer qualifies at this root.';
        invalidWorkspaceIds.push(workspace.workspaceId);
        continue;
      }
      workspace.sourceQualification = 'qualified';
      workspace.sourceQualificationDetail = undefined;
      workspace.repository = fresh.repository;
      workspace.ref = fresh.ref;
      workspace.sourceKey = localOutgoingSourceKey(workspace.workspaceId, workspace.root, workspace.workspaceTargetPath);
    }
    if (invalidWorkspaceIds.length) this.invalidateOutgoingDerivedState();
    recordExtensionHostAcceptanceEvent('outgoing-source-requalification', {
      ready: invalidWorkspaceIds.length === 0,
      invalidWorkspaceIds,
      loadFailure
    });
    return { ready: invalidWorkspaceIds.length === 0, invalidWorkspaceIds };
  }

  private async qualifiedOutgoingWorkspaceSources(): Promise<{ workspaceSourceOverrides: PackageWorkspaceSourceOverride[]; incomingWorkspaceSources: IncomingPackageWorkspaceSource[] }> {
    if (!this.outgoing) return { workspaceSourceOverrides: [], incomingWorkspaceSources: [] };
    const qualification = await this.requalifyOutgoingWorkspaceSources();
    if (!qualification.ready) throw new Error(`tiinex.outgoing.workspace-source-invalidated:${qualification.invalidWorkspaceIds.join(',')}`);
    const workspaceSourceOverrides: PackageWorkspaceSourceOverride[] = [];
    const incomingWorkspaceSources: IncomingPackageWorkspaceSource[] = [];
    for (const item of this.outgoing.workspaces) {
      const root = this.effectiveOutgoingWorkspaceRoot(item);
      if (root) workspaceSourceOverrides.push({ workspaceId: item.workspaceId, root, ...(item.standaloneSource ? { materialOnly: true } : {}) });
      else if (item.source === 'incoming' && item.packagePath && item.archivePath) {
        incomingWorkspaceSources.push({ workspaceId: item.workspaceId, packagePath: item.packagePath, archivePath: item.archivePath });
      }
    }
    return { workspaceSourceOverrides, incomingWorkspaceSources };
  }

  private standaloneArchiveReview(): (filename: string, workspaces: ReadonlyArray<{ workspaceId: string; archivePath: string }>) => Promise<void> {
    const expected = new Map<string, PreparedStandaloneWorkspace>();
    for (const item of this.outgoing?.workspaces || []) {
      if (item.standaloneKind !== 'archive') continue;
      const source = this.standaloneIncoming.get(item.standaloneSource || '');
      if (!source?.archiveFiles || source.choice.root !== item.root) throw new Error('tiinex.outgoing.standalone-source-unavailable');
      expected.set(item.workspaceId,{ candidate:source.candidate,root:source.choice.root,archiveFiles:source.archiveFiles });
    }
    return (filename,workspaces) => verifyStandaloneArchiveCarrier(filename,workspaces,expected);
  }

  private async qualifiedOpenWorkspaceSourceOverrides(): Promise<PackageWorkspaceSourceOverride[]> {
    const choices = await this.localWorkspaceChoices();
    const selectedIds = new Set((this.outgoing?.workspaces || []).map((item) => item.workspaceId));
    // Discovery sources exist only to close exact material that is not already
    // carried by the Outgoing Workspace set. Requalifying selected Workspaces a
    // second time as discovery material is redundant and was a major latency source.
    return choices
      .filter((item) => !selectedIds.has(item.workspaceId))
      .map((item) => ({ workspaceId: item.workspaceId, root: item.root }));
  }

  private bootstrapPayloadIncluded(): boolean {
    // Workspace-scoped state intentionally survives New/Close so the operator's
    // packaging preference is remembered across Outgoing runs for this project.
    return this.context.workspaceState.get<boolean>('tiinex.outgoing.bootstrapPayloadIncluded', true);
  }

  private async setOutgoingBootstrapPayload(included: boolean): Promise<void> {
    await this.context.workspaceState.update('tiinex.outgoing.bootstrapPayloadIncluded', included);
    this.invalidateOutgoingDerivedState();
    this.outgoingProvider.refresh();
  }

  private async setOutgoingWorkspacePayload(workspaceId: string, included: boolean): Promise<void> {
    const workspace = this.outgoing?.workspaces.find((item) => item.workspaceId === workspaceId);
    if (!workspace) return;
    if (included) {
      if (workspace.source === 'incoming' && !workspace.archivePath) {
        await vscode.window.showInformationMessage(`Tiinex cannot embed ${workspace.label}: the selected Incoming source has no Workspace payload ZIP. Select a Local source or another Incoming package instead.`);
        return;
      }
      workspace.payloadIncluded = true;
      this.invalidateOutgoingDerivedState();
      workspace.checkoutRepository = undefined;
      workspace.checkoutRef = undefined;
      this.outgoingProvider.refresh();
      return;
    }

    if (workspace.source === 'local') {
      const eligibility = await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: `Tiinex checking ${workspace.label} checkout`, cancellable: false },
        () => payloadCheckoutEligibility(workspace.root)
      );
      if (!eligibility.eligible) {
        await vscode.window.showWarningMessage(`Keep ${workspace.label} payload ZIP · ${payloadCheckoutReason(eligibility.reason)}`);
        return;
      }
      workspace.payloadIncluded = false;
      this.invalidateOutgoingDerivedState();
      workspace.checkoutRepository = eligibility.repository;
      workspace.checkoutRef = eligibility.ref;
      workspace.repository = eligibility.repository;
      workspace.ref = eligibility.ref;
      this.outgoingProvider.refresh();
      return;
    }

    const repository = String(workspace.repository || '').trim();
    const ref = String(workspace.ref || '').trim().toLowerCase();
    if (!repository || !isExactCommitRef(ref)) {
      await vscode.window.showWarningMessage(`Keep ${workspace.label} payload ZIP · Incoming does not assert a checkout repository + exact commit.`);
      return;
    }
    workspace.payloadIncluded = false;
    this.invalidateOutgoingDerivedState();
    workspace.checkoutRepository = repository;
    workspace.checkoutRef = ref;
    this.outgoingProvider.refresh();
  }

  private async validateOutgoingPayloadPlanForPackaging(): Promise<boolean> {
    if (!this.outgoing) return false;
    const checkoutOnly = this.outgoing.workspaces.filter((item) => !item.payloadIncluded);
    for (const workspace of checkoutOnly.filter((item) => item.source === 'local')) {
      const eligibility = await payloadCheckoutEligibility(workspace.root);
      if (!eligibility.eligible) {
        await vscode.window.showErrorMessage(`Tiinex Package blocked: ${workspace.label} can no longer omit its payload · ${payloadCheckoutReason(eligibility.reason)}.`);
        return false;
      }
      workspace.checkoutRepository = eligibility.repository;
      workspace.checkoutRef = eligibility.ref;
      workspace.repository = eligibility.repository;
      workspace.ref = eligibility.ref;
    }

    // UI planning is intentionally ahead of the shared carrier contract here.
    // Do not synthesize a different ZIP in the extension: current shared Core
    // owns manufacture/unpack semantics and still requires embedded payloads.
    const bootstrapOmitted = !this.bootstrapPayloadIncluded();
    if (!checkoutOnly.length && !bootstrapOmitted) return true;
    const parts = [
      checkoutOnly.length ? `${checkoutOnly.length} checkout-only Workspace payload${checkoutOnly.length === 1 ? '' : 's'}` : '',
      bootstrapOmitted ? 'bootstrap payload omitted' : ''
    ].filter(Boolean).join(' + ');
    await vscode.window.showErrorMessage(
      `Tiinex Package blocked: ${parts} require shared Core manufacture/unpack support. Re-embed the payloads to package safely for now.`,
      'Show Details'
    ).then(async (choice: string | undefined) => {
      if (choice === 'Show Details') await vscode.window.showInformationMessage(
        'The Outgoing tree can safely plan checkout-backed payload omission, but the current shared Tooling contract still manufactures self-contained payload ZIPs. VS Code will not fake or post-edit a qualified carrier.',
        { modal: true }
      );
    });
    return false;
  }

  private async selectOutgoingWorkspaces(seed?: OutgoingWorkspaceSeed): Promise<boolean> {
    if (!this.outgoing) return false;
    let locals: PackageWorkspaceChoice[];
    this.setOutgoingLoading(true);
    try {
      locals = await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: 'Tiinex qualifying local Workspace choices', cancellable: false },
        () => this.localWorkspaceChoices()
      );
    } catch (error) {
      await vscode.window.showErrorMessage(`Tiinex Workspace selection blocked: ${shortMessage(error)}`);
      return false;
    } finally {
      this.setOutgoingLoading(false);
    }

    type SourceItem = vscode.QuickPickItem & { source?: OutgoingWorkspace; key?: string; priority?: number };
    const sources: OutgoingWorkspace[] = [];
    const pickerItems: SourceItem[] = [];
    let priority = 0;
    pickerItems.push({ label: '$(repo) LOCAL · VS CODE', kind: vscode.QuickPickItemKind.Separator });
    for (const local of locals) {
      const key = localOutgoingSourceKey(local.workspaceId, local.root, local.workspaceTargetPath);
      const source: OutgoingWorkspace = {
        workspaceId: local.workspaceId,
        label: local.title || local.workspaceId,
        root: local.root,
        repository: local.repository,
        ref: local.ref,
        source: 'local',
        sourceKey: key,
        sourceLabel: 'Local',
        workspaceTargetPath: local.workspaceTargetPath,
        payloadIncluded: true,
        sourceQualification: 'qualified'
      };
      sources.push(source);
      pickerItems.push({ label: `$(repo) ${local.title || local.workspaceId}`, description: local.title && local.title !== local.workspaceId ? local.workspaceId : undefined, source, key, priority: priority++ });
    }
    if (this.standaloneIncoming.size) {
      pickerItems.push({ label: '$(folder-opened) STANDALONE · INCOMING', kind: vscode.QuickPickItemKind.Separator });
      for (const [sourcePath, direct] of this.standaloneIncoming) {
        const source = this.workspaceFromLocalChoice(direct.choice);
        if (sources.some(item => item.sourceKey === source.sourceKey)) continue;
        source.standaloneSource = sourcePath;
        source.standaloneKind = direct.candidate.kind;
        source.sourceLabel = direct.candidate.kind === 'archive' ? 'Standalone ZIP · snapshot' : 'Standalone directory';
        sources.push(source);
        pickerItems.push({ label: `${direct.candidate.kind === 'archive' ? '$(file-zip)' : '$(folder)'} ${direct.choice.title || direct.choice.workspaceId}`, description: source.sourceLabel, detail: sourcePath, source, key: source.sourceKey, priority: priority++ });
      }
    }
    for (const incoming of [...this.incoming, ...[...this.outgoingRetainedCarriers.values()].filter(state => !this.incomingState(state.index.packagePath))]) {
      const sourceName = incoming.index.filename.replace(/\.handoff-package\.zip$/i, '');
      pickerItems.push({ label: sourceName, kind: vscode.QuickPickItemKind.Separator });
      for (const workspace of incoming.index.workspaces) {
        const key = `incoming:${path.resolve(incoming.index.packagePath)}:${workspace.workspaceId}`;
        const source: OutgoingWorkspace = {
          workspaceId: workspace.workspaceId,
          label: workspace.label || workspace.workspaceId,
          root: '',
          repository: workspace.repository,
          ref: workspace.ref,
          source: 'incoming',
          sourceKey: key,
          sourceLabel: incoming.index.filename,
          packagePath: incoming.index.packagePath,
          archivePath: workspace.archivePath,
          payloadIncluded: Boolean(workspace.archivePath),
          checkoutRepository: workspace.archivePath ? undefined : workspace.repository,
          checkoutRef: workspace.archivePath ? undefined : workspace.ref,
          sourceQualification: 'qualified'
        };
        sources.push(source);
        pickerItems.push({ label: `$(file-zip) ${workspace.label || workspace.workspaceId}`, source, key, priority: priority++ });
      }
    }
    if (!sources.length) {
      await vscode.window.showInformationMessage('No qualified Local or Incoming Workspaces are available.');
      return false;
    }

    // Explicit source selection is not a byte-comparison operation. The
    // selected source is independently requalified by the manufacture path.
    // Do not block the picker on an exhaustive delta of unrelated carriers.
    const sourceResolutionInputs = sources.map((source, index) => ({
      key: source.sourceKey,
      workspaceId: source.workspaceId,
      priority: index,
      source: source.standaloneSource ? undefined : source.source
    }));

    const currentKeys = new Set(this.outgoing.workspaces.map((item) => item.sourceKey));
    let pickedKeys = currentKeys;
    if (!pickedKeys.size && this.outgoing.packageParentPath) {
      // Parent-carried Workspaces are the baseline. Local sources are explicit
      // replacements, never implicit co-selections merely because they are open.
      const parent = path.resolve(this.outgoing.packageParentPath);
      pickedKeys = new Set(sources
        .filter((item) => item.source === 'incoming' && item.packagePath && path.resolve(item.packagePath) === parent)
        .map((item) => item.sourceKey));
    } else if (!pickedKeys.size && seed?.kind === 'local') {
      pickedKeys = new Set(sources.filter((item) => item.source === 'local' && !item.standaloneSource).map((item) => item.sourceKey));
    } else if (!pickedKeys.size && seed?.kind === 'incoming') {
      const parent = path.resolve(seed.packagePath);
      pickedKeys = new Set(sources
        .filter((item) => item.source === 'incoming' && item.packagePath && path.resolve(item.packagePath) === parent)
        .map((item) => item.sourceKey));
    }
    const parentIncomingKeys = this.outgoing.packageParentPath
      ? sources
          .filter((item) => item.source === 'incoming' && item.packagePath && path.resolve(item.packagePath) === path.resolve(this.outgoing!.packageParentPath!))
          .map((item) => item.sourceKey)
      : [];
    const items = pickerItems.map((item) => item.kind === vscode.QuickPickItemKind.Separator ? item : ({ ...item, picked: Boolean(item.key && pickedKeys.has(item.key)) }));
    const acceptanceKeys = extensionHostAcceptanceOutgoingSourceKeys(sources.map((item) => ({ sourceKey: item.sourceKey, workspaceId: item.workspaceId, source: item.source })));
    let selected: readonly SourceItem[] | undefined;
    if (acceptanceKeys !== undefined) {
      const normalized = resolveExclusiveWorkspaceSourceSelection([...pickedKeys], acceptanceKeys, sourceResolutionInputs);
      selected = items.filter((item) => Boolean(item.key && normalized.includes(item.key)));
    } else {
      selected = await new Promise<readonly SourceItem[] | undefined>((resolve) => {
        const picker = vscode.window.createQuickPick<SourceItem>();
        picker.title = 'Select Outgoing Workspaces';
        picker.placeholder = this.outgoingProjectedFilename();
        picker.canSelectMany = true;
        picker.ignoreFocusOut = true;
        picker.items = items;
        picker.selectedItems = items.filter((item) => Boolean(item.key && pickedKeys.has(item.key)));
        let prior = picker.selectedItems.map((item) => item.key || '').filter(Boolean);
        let syncing = false;
        const hasParentPreset = Boolean(this.outgoing?.packageParentPath && parentIncomingKeys.length);
        const presetButton: vscode.QuickInputButton = { iconPath: new vscode.ThemeIcon('list-selection'), tooltip: '' };
        const nextPresetMode = (mode: OutgoingSourcePresetMode | null): OutgoingSourcePresetMode => {
          if (!mode) return 'incoming-only';
          const index = OUTGOING_SOURCE_PRESET_MODES.indexOf(mode);
          return OUTGOING_SOURCE_PRESET_MODES[(index + 1) % OUTGOING_SOURCE_PRESET_MODES.length];
        };
        const refreshPresetButton = () => {
          if (!hasParentPreset) return;
          picker.buttons = [presetButton];
        };
        if (hasParentPreset) refreshPresetButton();
        const buttonDisposable = picker.onDidTriggerButton((button) => {
          if (!hasParentPreset || button !== presetButton) return;
          const selectedKeys = picker.selectedItems.map((item) => item.key || '').filter(Boolean);
          const current = detectOutgoingSourcePreset(selectedKeys, sourceResolutionInputs, parentIncomingKeys);
          const next = nextPresetMode(current);
          const projected = projectOutgoingSourcePreset(next, sourceResolutionInputs, parentIncomingKeys);
          const projectedSet = new Set(projected);
          prior = projected;
          syncing = true;
          picker.selectedItems = items.filter((item) => Boolean(item.key && projectedSet.has(item.key)));
          syncing = false;
          refreshPresetButton();
        });
        const selectionDisposable = picker.onDidChangeSelection((next) => {
          if (syncing) return;
          const nextKeys = next.map((item) => item.key || '').filter(Boolean);
          const resolved = resolveExclusiveWorkspaceSourceSelection(prior, nextKeys, sourceResolutionInputs);
          const nextSet = new Set(nextKeys);
          const resolvedSet = new Set(resolved);
          prior = resolved;
          if (nextSet.size === resolvedSet.size && [...nextSet].every((key) => resolvedSet.has(key))) {
            refreshPresetButton();
            return;
          }
          syncing = true;
          picker.selectedItems = items.filter((item) => Boolean(item.key && resolvedSet.has(item.key)));
          syncing = false;
          refreshPresetButton();
        });
        let completed = false;
        picker.onDidAccept(() => {
          if (completed) return;
          completed = true;
          const finalKeys = resolveExclusiveWorkspaceSourceSelection(prior, picker.selectedItems.map((item) => item.key || '').filter(Boolean), sourceResolutionInputs);
          resolve(items.filter((item) => Boolean(item.key && finalKeys.includes(item.key))));
          picker.hide();
        });
        picker.onDidHide(() => {
          selectionDisposable.dispose();
          buttonDisposable.dispose();
          picker.dispose();
          if (!completed) { completed = true; resolve(undefined); }
        });
        picker.show();
      });
    }
    if (selected === undefined) return false;
    const selectedKeys = selected.map((item: SourceItem) => item.key || '').filter(Boolean);
    pickedKeys = new Set(resolveExclusiveWorkspaceSourceSelection([...pickedKeys], selectedKeys, sourceResolutionInputs));

    const selectedSources = sources.filter((source) => pickedKeys.has(source.sourceKey));

    const previousByWorkspace = new Map(this.outgoing.workspaces.map((item) => [item.workspaceId, item]));
    const changedDraftWorkspaceIds = new Set<string>();
    for (const draft of this.outgoing.drafts) {
      const next = selectedSources.find((item) => item.workspaceId === draft.draft.workspaceId);
      const previous = previousByWorkspace.get(draft.draft.workspaceId);
      if (!next || next.source !== 'local' || !previous || previous.sourceKey !== next.sourceKey) changedDraftWorkspaceIds.add(draft.draft.workspaceId);
    }
    if (changedDraftWorkspaceIds.size) {
      const accepted = await vscode.window.showWarningMessage(
        `Changing Workspace source will remove ${this.outgoing.drafts.filter((item) => changedDraftWorkspaceIds.has(item.draft.workspaceId)).length} Outgoing Handoff draft(s) tied to: ${[...changedDraftWorkspaceIds].join(', ')}.`,
        { modal: true },
        'Continue'
      );
      if (accepted !== 'Continue') return false;
    }

    const previousBySourceKey = new Map(this.outgoing.workspaces.map((item) => [item.sourceKey, item]));
    this.outgoing.workspaces = selectedSources.map((source) => {
      const previous = previousBySourceKey.get(source.sourceKey);
      return previous ? {
        ...source,
        payloadIncluded: previous.payloadIncluded,
        checkoutRepository: previous.checkoutRepository,
        checkoutRef: previous.checkoutRef
      } : source;
    });
    this.outgoing.drafts = this.outgoing.drafts.filter((item) => !changedDraftWorkspaceIds.has(item.draft.workspaceId));
    this.invalidateOutgoingDerivedState();
    this.outgoingProvider.refresh();
    await this.updateUiContexts();
    return true;
  }

  private async outgoingChildren(node?: OperatorNode): Promise<OperatorNode[]> {
    if (!this.outgoing) return [messageNode('outgoing', 'No Outgoing context · use New')];
    if (!node) {
      const dimension = this.incomingCarrierDimension();
      const lineage = this.outgoing.packageMajorReason
        ? (this.outgoing.packageParentPath
          ? `Major ${nextMajorDimension(dimension) || 'checkpoint'} · Parent ${dimension || 'unresolved'}`
          : `Major ${carrierMajorDimensionFromLabel(this.outgoing.name) || 'checkpoint'} · no Parent`)
        : this.outgoing.packageParentPath
          ? (this.outgoing.packageConsolidation
            ? `Consolidation of qualified parent routes · ${dimension || 'Incoming'}`
            : `Child of ${dimension || 'Incoming'}`)
          : 'New root 001';
      const count = this.outgoing.workspaces.length;
      const projectedFilename = this.outgoingProjectedFilename();
      const tooltipLines = [projectedFilename, lineage];
      const root = new OperatorNode({
        kind: 'outgoing', section: 'outgoing', id: `outgoing:${this.outgoing.name}`, label: projectedFilename,
        description: this.outgoingLoading ? 'Loading…' : `${count} Workspace${count === 1 ? '' : 's'} · ${this.modeLabel('outgoing')}`,
        tooltip: tooltipLines.join('\n'),
        contextValue: 'tiinex.outgoingRoot', collapsible: vscode.TreeItemCollapsibleState.Expanded
      });
      if (this.outgoingLoading) root.iconPath = new vscode.ThemeIcon('loading~spin');
      return [root];
    }
    if (node.data.kind === 'outgoing') {
      // Logical is the human-friendly Workspace projection. Files mirrors the
      // recipient-facing carrier surface instead of showing another Workspace list.
      if (this.projection('outgoing') === 'files') return this.outgoingCarrierFileChildren();
      return this.outgoing.workspaces.map((workspace) => this.workspaceNode(
        'outgoing',
        workspace.workspaceId,
        workspace.label,
        workspace.sourceQualification !== 'invalid',
        workspace.sourceQualification === 'invalid' ? `${workspace.sourceLabel} · source invalid` : workspace.sourceLabel
      ));
    }
    const previewIndex = this.outgoingPreview?.index;
    const previewPackagePath = previewIndex?.packagePath ? path.resolve(previewIndex.packagePath) : '';
    const nodePackagePath = node.data.packagePath ? path.resolve(node.data.packagePath) : '';
    const fromExactPreview = Boolean(previewIndex && previewPackagePath && nodePackagePath === previewPackagePath);
    if (fromExactPreview) {
      const pointerChildren = await this.pointerTargetChildren('outgoing', node, previewIndex!);
      if (pointerChildren) return pointerChildren;
    }
    if (fromExactPreview && node.data.kind === 'workspaceArchive') {
      const carried = previewIndex!.workspaces.find((item) => item.workspaceId === node.data.workspaceId);
      return carried ? this.fileArtifactRoots('outgoing', carried.workspaceId, carried.artifacts, previewIndex!.packagePath) : [];
    }
    if (fromExactPreview && node.data.kind === 'directory' && node.data.pathPrefix?.startsWith('outer:')) {
      return this.outerCarrierFileChildren('outgoing', previewIndex!, node.data.pathPrefix.slice('outer:'.length));
    }
    if (fromExactPreview && node.data.workspaceId) {
      const carried = previewIndex!.workspaces.find((item) => item.workspaceId === node.data.workspaceId);
      if (carried) return this.artifactProjectionChildren('outgoing', node, artifactsForLineageMode(carried.artifacts, this.lineage('outgoing')));
    }
    if (node.data.kind === 'workspaceArchive') {
      const workspace = this.outgoing.workspaces.find((item) => item.workspaceId === node.data.workspaceId);
      if (!workspace) return [];
      const [artifacts, rawArtifacts] = await Promise.all([
        this.outgoingWorkspaceArtifacts(workspace),
        this.rawWorkspaceArtifacts('outgoing', workspace.workspaceId, workspace.packagePath || '')
      ]);
      return this.decorateOutgoingNodes(this.fileArtifactRoots('outgoing', workspace.workspaceId, artifacts, workspace.packagePath || ''), workspace, rawArtifacts);
    }
    if (node.data.kind === 'workspace') {
      const workspace = this.outgoing.workspaces.find((item) => item.workspaceId === node.data.workspaceId);
      if (!workspace) return [];
      if (!workspace.root && !(workspace.source === 'incoming' && workspace.packagePath)) return [messageNode('outgoing', 'Workspace source unavailable')];
      const logical = await this.logicalWorkspaceProjectionChildren('outgoing', node);
      const rawArtifacts = await this.rawWorkspaceArtifacts('outgoing', workspace.workspaceId, workspace.packagePath || '');
      if (logical) return this.decorateOutgoingNodes(logical, workspace, rawArtifacts);
      const artifacts = await this.outgoingWorkspaceArtifacts(workspace);
      return this.decorateOutgoingNodes(this.artifactProjectionChildren('outgoing', node, artifacts), workspace, rawArtifacts);
    }
    const workspace = this.outgoing.workspaces.find((item) => item.workspaceId === node.data.workspaceId);
    const logical = await this.logicalWorkspaceProjectionChildren('outgoing', node);
    const rawArtifacts = workspace ? await this.rawWorkspaceArtifacts('outgoing', workspace.workspaceId, workspace.packagePath || '') : [];
    if (logical) return workspace ? this.decorateOutgoingNodes(logical, workspace, rawArtifacts) : logical;
    const projected = this.artifactProjectionChildren('outgoing', node, await this.artifactsForNode('outgoing', node));
    return workspace ? this.decorateOutgoingNodes(projected, workspace, rawArtifacts) : projected;
  }

  private decorateOutgoingNodes(nodes: OperatorNode[], workspace: OutgoingWorkspace, rawArtifacts: IndexedArtifact[]): OperatorNode[] {
    const leaves = leafArtifactPathSet(rawArtifacts);
    for (const node of nodes) {
      const artifact = node.data.artifact;
      if (!artifact || !node.data.workspaceId || !leaves.has(normalizePath(artifact.path))) continue;
      const isHandoff = artifact.schemaId === 'tiinex.handoff.v1';
      const tracked = isHandoff ? this.outgoingDraftForPath(node.data.workspaceId, artifact.path) : undefined;
      let contextValue = node.data.contextValue || '';
      if (workspace.source === 'local' && workspace.standaloneKind !== 'archive') {
        contextValue = isHandoff
          ? (tracked?.routeIncluded ? 'tiinex.outgoingLocalHandoffAttached' : 'tiinex.outgoingLocalHandoffUnattached')
          : 'tiinex.outgoingLocalArtifactLeaf';
      } else if (isHandoff) {
        contextValue = tracked?.routeIncluded ? 'tiinex.outgoingIncomingHandoffAttached' : 'tiinex.outgoingIncomingHandoffUnattached';
      }
      if (!contextValue) continue;
      if (tracked) {
        const participantDescription = participantPresentation({
          state: tracked.participantProjectionState,
          roles: [...tracked.participants],
          detail: tracked.participantProjectionDetail,
          findings: []
        }).description;
        const baseDescription = String(node.description || node.data.description || '').trim();
        const baseTooltip = String(node.tooltip || node.data.tooltip || artifact.path).trim();
        node.data.description = [baseDescription, participantDescription].filter(Boolean).join(' · ');
        node.data.tooltip = `${baseTooltip}\n${tracked.participantProjectionDetail}\n${ACTIVE_SPEAKER_NON_AUTHORITY}`;
        node.description = node.data.description;
        node.tooltip = node.data.tooltip;
      }
      node.data.contextValue = contextValue;
      node.data.draftId = tracked?.id;
      node.contextValue = contextValue;
    }
    return nodes;
  }


  private async localLeafContext(workspaceId: string): Promise<{ choice: PackageWorkspaceChoice; byPath: Map<string, IndexedArtifact>; leaves: Set<string> } | null> {
    const key = String(workspaceId || '').trim();
    if (!key) return null;
    const cached = this.localLeafContextCache.get(key);
    if (cached && Date.now() - cached.at < 5000) return cached.value;
    const value = (async () => {
      try {
        const matches = (await this.localWorkspaceChoices()).filter((item) => item.workspaceId === key && item.root);
        if (matches.length !== 1) return null;
        const choice = matches[0];
        const indexed = await indexLocalWorkspace(choice.root, key);
        return {
          choice,
          byPath: new Map(indexed.artifacts.map((artifact) => [normalizePath(artifact.path), artifact])),
          leaves: leafArtifactPathSet(indexed.artifacts)
        };
      } catch {
        return null;
      }
    })();
    this.localLeafContextCache.set(key, { at: Date.now(), value });
    return value;
  }

  private async decoratePortableLeafNodes(section: OperatorSection, nodes: OperatorNode[], workspaceId: string, packagePath: string, sourceArtifacts: IndexedArtifact[]): Promise<OperatorNode[]> {
    if (section === 'outgoing') {
      const workspace = this.outgoing?.workspaces.find((item) => item.workspaceId === workspaceId);
      return workspace ? this.decorateOutgoingNodes(nodes, workspace, sourceArtifacts) : nodes;
    }
    const direct = section === 'incoming' ? this.standaloneIncoming.get(packagePath) : undefined;
    const sourceLeaves = leafArtifactPathSet(sourceArtifacts);
    const local = direct ? null : await this.localLeafContext(workspaceId);
    for (const node of nodes) {
      const artifact = node.data.artifact;
      if (!artifact || !sourceLeaves.has(normalizePath(artifact.path))) continue;
      const artifactPath = normalizePath(artifact.path);
      const localArtifact = local?.byPath.get(artifactPath);
      const localExactLeaf = Boolean(localArtifact && local?.leaves.has(artifactPath) && localArtifact.markdown === artifact.markdown);
      const isHandoff = artifact.schemaId === 'tiinex.handoff.v1';
      const contextValue = (direct?.candidate.kind === 'directory' || localExactLeaf)
        ? `tiinex.${section}${isHandoff ? 'LocalHandoffLeaf' : 'LocalArtifactLeaf'}`
        : isHandoff ? `tiinex.${section}HandoffLeaf` : node.data.contextValue || '';
      if (!contextValue) continue;
      node.data.contextValue = contextValue;
      node.contextValue = contextValue;
    }
    return nodes;
  }

  private async decorateWorkspaceFileNodes(section: OperatorSection, nodes: OperatorNode[], workspaceId: string, packagePath = ''): Promise<OperatorNode[]> {
    const artifacts = await this.rawWorkspaceArtifacts(section, workspaceId, packagePath);
    const byPath = new Map(artifacts.map((artifact) => [normalizePath(artifact.path), artifact]));
    for (const node of nodes) {
      if (node.data.kind !== 'file' || !node.data.filePath) continue;
      const artifact = byPath.get(normalizePath(node.data.filePath));
      if (!artifact) continue;
      node.data.artifact = artifact;
      node.data.workspaceId = workspaceId;
    }
    return this.decoratePortableLeafNodes(section, nodes, workspaceId, packagePath, artifacts);
  }

  private async workspaceFilesForLineage(section: OperatorSection, workspaceId: string, packagePath = ''): Promise<IndexedWorkspaceFile[]> {
    const files = await this.workspaceFiles(section, workspaceId, packagePath);
    if (this.lineage(section) === 'lineage') return files;
    const artifacts = await this.rawWorkspaceArtifacts(section, workspaceId, packagePath);
    const artifactPaths = new Set(artifacts.map((artifact) => normalizePath(artifact.path)));
    const leaves = leafArtifactPathSet(artifacts);
    return files.filter((file) => {
      const filePath = normalizePath(file.path);
      return !artifactPaths.has(filePath) || leaves.has(filePath);
    });
  }

  private async decorateOutgoingWorkspaceFileNodes(nodes: OperatorNode[], workspaceId: string): Promise<OperatorNode[]> {
    const workspace = this.outgoing?.workspaces.find((item) => item.workspaceId === workspaceId);
    if (!workspace) return nodes;
    const artifacts = await this.rawWorkspaceArtifacts('outgoing', workspace.workspaceId, workspace.packagePath || '');
    const byPath = new Map(artifacts.map((artifact) => [normalizePath(artifact.path), artifact]));
    for (const node of nodes) {
      if (node.data.kind !== 'file' || !node.data.filePath) continue;
      const artifact = byPath.get(normalizePath(node.data.filePath));
      if (artifact) {
        node.data.artifact = artifact;
        node.data.workspaceId = workspaceId;
      }
    }
    return this.decorateOutgoingNodes(nodes, workspace, artifacts);
  }

  private outgoingProjectedBaseFilename(primaryOverride?: OutgoingDraft): string {
    if (!this.outgoing) return '';
    const routeCandidates = this.outgoing.drafts.filter((item) => item.writtenPath && item.routeIncluded);
    const primary = primaryOverride || (routeCandidates.length === 1 ? routeCandidates[0] : null);

    // Never render fake `?` / ellipsis filename fragments. Before a single
    // qualified route is selected there is no truthful semantic route suffix,
    // so show the Core-projected prefix + numeric carrier dimension only.

    if (!primary) {
      const stem = this.outgoing.name.replace(/\.handoff-package\.zip$/i, '').trim().toLocaleLowerCase();
      return `${stem}.handoff-package.zip`;
    }

    // outgoing.name already carries the Core-projected prefix + numeric
    // transport dimension for roots, continuations and Major checkpoints. The
    // semantic filename suffix comes only from the current Handoff pointer.
    const stem = this.outgoing.name.replace(/\.handoff-package\.zip$/i, '').trim().toLocaleLowerCase();
    const from = filenameToken(primary.from);
    const to = filenameToken(primary.to);
    return `${stem}-${from}-to-${to}.handoff-package.zip`;
  }

  private outgoingProjectedFilename(primaryOverride?: OutgoingDraft): string {
    return this.outgoingProjectedBaseFilename(primaryOverride);
  }

  private async outgoingWorkspaceArtifacts(workspace: OutgoingWorkspace): Promise<IndexedArtifact[]> {
    if (workspace.stagedRoot) {
      const indexed = await indexLocalWorkspace(workspace.stagedRoot, workspace.workspaceId);
      return artifactsForLineageMode(indexed.artifacts, this.lineage('outgoing'));
    }
    if (workspace.source === 'incoming' && workspace.packagePath) {
      const state = this.incomingState(workspace.packagePath) || this.outgoingRetainedCarriers.get(path.resolve(workspace.packagePath));
      const carried = state?.index.workspaces.find((item) => item.workspaceId === workspace.workspaceId);
      return artifactsForLineageMode(carried?.artifacts || [], this.lineage('outgoing'));
    }
    if (!workspace.root) return [];
    const indexed = await indexLocalWorkspace(workspace.root, workspace.workspaceId);
    return artifactsForLineageMode(indexed.artifacts, this.lineage('outgoing'));
  }

  private async outgoingCarrierFileChildren(): Promise<OperatorNode[]> {
    if (!this.outgoing) return [];
    try {
      const index = await this.outgoingExactCarrierPreview();
      return this.outerCarrierFileChildren('outgoing', index, '');
    } catch (error) {
      return [messageNode('outgoing', `Exact Core carrier preview blocked · ${shortMessage(error)}`)];
    }
  }

  private async outgoingExactCarrierPreview(): Promise<IndexedCarrierPackage> {
    if (!this.outgoing) throw new Error('tiinex.outgoing.preview-context-required');
    if (this.outgoingPreview?.revision === this.outgoingPreviewRevision) return this.outgoingPreview.index;

    const checkoutOnly = this.outgoing.workspaces.filter((item) => !item.payloadIncluded);
    if (checkoutOnly.length) throw new Error(`shared Core does not yet manufacture checkout-only Workspace payloads: ${checkoutOnly.map((item) => item.workspaceId).join(',')}`);
    if (!this.bootstrapPayloadIncluded()) throw new Error('shared Core does not yet manufacture bootstrap-omitted carriers');

    const previewDir = path.join(this.context.globalStorageUri.fsPath, 'outgoing-carrier-preview');
    await rm(previewDir, { recursive: true, force: true });
    await mkdir(previewDir, { recursive: true });

    const routes = this.outgoing.drafts.filter((item) => item.writtenPath && item.routeIncluded);
    const { workspaceSourceOverrides, incomingWorkspaceSources } = await this.qualifiedOutgoingWorkspaceSources();
    const workspaceIds = this.outgoing.workspaces.map((item) => item.workspaceId);

    const inputBase = {
      workspaceIds,
      packageParentPath: this.outgoing.packageParentPath || '',
      packageMajorReason: this.outgoing.packageMajorReason || '',
      carrierPrefix: this.outgoing.carrierPrefix || rootOutgoingPrefix(this.outgoing.name || ''),
      incomingWorkspaceSources,
      workspaceSourceOverrides,
      reviewWorkspaceCarrier: this.standaloneArchiveReview(),
      outputDirectory: previewDir
    };

    let built;
    if (!routes.length) {
      built = await buildHandoffPackageFromForm(this.extensionPath, {
        ...inputBase,
        routeId: routeChoiceKey({ pointerless: true })
      });
    } else {
      const mechanicalAnchor = routes[0];
      const discoveryWorkspaceSourceOverrides = await this.qualifiedOpenWorkspaceSourceOverrides();
      built = await buildHandoffPackageFromForm(this.extensionPath, {
        ...inputBase,
        routeId: routeChoiceKeyForHandoff(mechanicalAnchor.draft.workspaceId, mechanicalAnchor.draft.path),
        routeInputs: routes.map((item) => ({
          routeId: routeChoiceKeyForHandoff(item.draft.workspaceId, item.draft.path),
          participantRoles: item.participantSelections,
          endpointRoles: item.endpointRoles
        })),
        packageParentRoutePointer: this.outgoing.packageParentRoutePointer || '',
        packageParentRouteId: this.outgoing.packageParentRouteId || '',
        packageConsolidation: this.outgoing.packageConsolidation === true,
        discoveryWorkspaceSourceOverrides
      });
    }

    const index = await this.carrier(built.outputPath);
    this.outgoingPreview = { revision: this.outgoingPreviewRevision, index };
    return index;
  }

  private async prepareAuthoringSubmission(
    workspace: OutgoingWorkspace,
    schemaId: string,
    submission: ArtifactAuthoringSubmission,
    parentArtifact: ArtifactDraftParent | null,
    targetDirectory = ''
  ): Promise<PreparedArtifactDraft> {
    if (workspace.standaloneKind === 'archive') throw new Error('tiinex.authoring.import-standalone-zip-first');
    const root = await this.ensureOutgoingAuthoringRoot(workspace);
    const values = { ...submission.values };
    let pathTitle = submission.title;
    if (schemaId === 'tiinex.handoff.v1') {
      for (const field of ['From', 'To', 'Return To'] as const) {
        const selected = submission.endpointSelections?.[field];
        if (!selected || String(selected.reference || '').trim()) applyExactHandoffEndpointSelection(values, field, selected);
        else applyHandoffEndpointAuthoringSelection(values, field, selected);
        // A Core-discovered authoring-assist selection preserves the known Party/Role
        // kind and label while leaving endpoint Reference provenance unresolved. Exact
        // package-local Role material is requalified separately by Core during Pack.
      }
      const explicitSlug = String(submission.slug || '').trim();
      if (explicitSlug) pathTitle = explicitSlug;
      else {
        const from = String(values.From || '').trim();
        const to = String(values.To || '').trim();
        if (!from || !to) throw new Error('tiinex.authoring.handoff-auto-slug-endpoints-required');
        // This is only the operator-facing path label. Core still owns
        // slugification, lineage dimensioning, collision handling and allocation.
        pathTitle = `${from} to ${to}`;
      }
    }
    const operatorParty = await resolveOperatorParty(this.extensionPath, undefined, () => this.localWorkspaceChoices());
    const authors = ['resolved', 'unknown'].includes(operatorParty.state) ? operatorParty.displayName : '';
    return prepareArtifactDraft(this.extensionPath, {
      root,
      workspaceId: workspace.workspaceId,
      schemaId,
      title: submission.title,
      pathTitle,
      values,
      authors,
      parentArtifact,
      targetDirectory
    });
  }

  private outgoingDraftForPath(workspaceId: string, artifactPath: string): OutgoingDraft | undefined {
    const wanted = normalizePath(artifactPath);
    return this.outgoing?.drafts.find((item) => item.draft.workspaceId === workspaceId && normalizePath(item.draft.path) === wanted);
  }

  private outgoingDraftForExactHandoff(workspace: OutgoingWorkspace, artifactPath: string, markdown: string): OutgoingDraft | undefined {
    const wanted = normalizePath(artifactPath);
    const digest = exactHandoffSha256(markdown);
    return this.outgoing?.drafts.find((item) =>
      item.draft.workspaceId === workspace.workspaceId
      && item.sourceKey === workspace.sourceKey
      && normalizePath(item.draft.path) === wanted
      && item.artifactSha256 === digest
    );
  }

  private effectiveOutgoingWorkspaceRoot(workspace: OutgoingWorkspace): string {
    return workspace.stagedRoot || workspace.root;
  }

  private async ensureOutgoingAuthoringRoot(workspace: OutgoingWorkspace): Promise<string> {
    if (workspace.stagedRoot) return workspace.stagedRoot;
    if (workspace.source === 'local') {
      const root = path.resolve(String(workspace.root || '').trim());
      if (!workspace.root) throw new Error(`tiinex.authoring.workspace-root-required:${workspace.workspaceId}`);
      return root;
    }
    const { packagePath, archivePath } = workspace;
    if (!packagePath || !archivePath) throw new Error(`tiinex.authoring.incoming-workspace-source-required:${workspace.workspaceId}`);

    // Carried Incoming bytes are immutable source context. Authoring gets an
    // extension-owned staging copy and all later preview/write/package work for
    // this Outgoing session stays bound to that exact staged root.
    const root = await withZipFile(packagePath, outer => withZipEntryFile(outer, archivePath, async (archive, identity) => {
      const fingerprint = identity.sha256.slice(0, 24);
      const target = await mkdtemp(path.join(os.tmpdir(), `tiinex-vscode-outgoing-${workspace.workspaceId.replace(/[^a-z0-9._-]+/gi, '-')}-${fingerprint}-`));
      try { await extractZipFile(archive, target); return target; }
      catch (error) { await rm(target, { recursive: true, force: true }); throw error; }
    }));
    workspace.stagedRoot = root;
    workspace.payloadIncluded = true;
    workspace.checkoutRepository = undefined;
    workspace.checkoutRef = undefined;
    return root;
  }

  private endpointRoleBindingsFromSubmission(submission: ArtifactAuthoringSubmission): CarrierEndpointRoleBinding[] {
    const out: CarrierEndpointRoleBinding[] = [];
    const selections = submission.endpointSelections || {};
    for (const [field, party] of [['From', 'from'], ['To', 'to']] as const) {
      const selected = selections[field];
      if (!selected || String(selected.kind || '').toLowerCase() !== 'role') continue;
      const workspaceId = String(selected.workspaceId || '').trim();
      const rolePath = normalizePath(String(selected.path || '').trim());
      const label = String(selected.value || selected.label || '').trim();
      if (!workspaceId || !rolePath || !label) continue;
      const reference = String(selected.reference || `${workspaceId}::${rolePath}`).trim();
      out.push({ party, label, reference, workspaceId, path: rolePath });
    }
    return out;
  }

  private trackOutgoingHandoff(workspace: OutgoingWorkspace, draft: PreparedArtifactDraft, writtenPath: string, from: string, to: string, projection: PackageParticipantProjection, origin: 'created' | 'existing', routeIncluded = true, endpointRoles: CarrierEndpointRoleBinding[] = [], participantSelections: PackageParticipantRole[] = []): OutgoingDraft {
    if (!this.outgoing) throw new Error('tiinex.authoring.outgoing-required');
    const current = this.outgoing.workspaces.find((item) => item.workspaceId === workspace.workspaceId && item.sourceKey === workspace.sourceKey);
    if (!current) throw new Error(`tiinex.authoring.outgoing-workspace-source-changed:${workspace.workspaceId}`);
    const artifactSha256 = exactHandoffSha256(draft.markdown);
    const existing = this.outgoingDraftForPath(workspace.workspaceId, draft.path);
    if (existing) {
      existing.draft = draft;
      existing.writtenPath = writtenPath;
      existing.routeIncluded = routeIncluded;
      existing.participants = projection.roles;
      existing.participantSelections = participantSelections;
      existing.endpointRoles = endpointRoles;
      existing.participantProjectionState = projection.state;
      existing.participantProjectionDetail = projection.detail;
      existing.from = from;
      existing.to = to;
      existing.sourceKey = workspace.sourceKey;
      existing.artifactSha256 = artifactSha256;
      this.invalidateOutgoingDerivedState();
      return existing;
    }
    const tracked: OutgoingDraft = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      draft,
      writtenPath,
      routeIncluded,
      participants: projection.roles,
      participantSelections,
      endpointRoles,
      participantProjectionState: projection.state,
      participantProjectionDetail: projection.detail,
      from,
      to,
      origin,
      sourceKey: workspace.sourceKey,
      artifactSha256
    };
    this.outgoing.drafts.push(tracked);
    this.invalidateOutgoingDerivedState();
    return tracked;
  }

  private preparedFromQualifiedHandoff(item: Awaited<ReturnType<typeof qualifyExistingHandoff>>): PreparedArtifactDraft {
    return {
      root: item.root,
      workspaceId: item.workspaceId,
      schemaId: 'tiinex.handoff.v1',
      path: item.path,
      title: item.title,
      pathTitle: item.title,
      markdown: item.markdown,
      values: {},
      authors: '',
      parentPath: item.parentPath,
      targetDirectory: item.targetDirectory,
      parentArtifact: item.parentArtifact
    };
  }

  private async qualifiedPartyCatalog(runtime: Awaited<ReturnType<typeof prepareBundledRuntime>>, request: WorkspacePartyCatalogRequest): Promise<WorkspacePartyCatalogResult> {
    const catalog = await projectWorkspacePartyCatalog(runtime, request);
    const findings = (catalog.findings || []).map(item => `${item.code || 'finding'}: ${item.message || ''}${item.context ? ` · ${JSON.stringify(item.context)}` : ''}`).join('\n');
    if (catalog.status !== 'ready' || !Array.isArray(catalog.roleCandidates) || !Array.isArray(catalog.endpointCandidates) || !Array.isArray(catalog.workspaces)) {
      throw new Error(`tiinex.party-discovery.unqualified:${catalog.status || 'unavailable'}\n${findings}`);
    }
    if (catalog.state === 'partial-material') {
      console.warn('Tiinex Party discovery incomplete:', findings);
      void vscode.window.showWarningMessage('Tiinex Party discovery incomplete. Qualified candidates remain available.', 'Show Details').then(async action => {
        if (action === 'Show Details') await vscode.window.showInformationMessage(findings || 'Some local Workspace sources could not be qualified.', {modal:true});
      });
    }
    return catalog;
  }

  private async outgoingPartyCatalog(includeEndpoints = false, authoringSource?: { workspaceId: string; root: string }): Promise<WorkspacePartyCatalogResult> {
    const roots = (vscode.workspace.workspaceFolders || []).map(folder => folder.uri.fsPath);
    const localSources: WorkspacePartyCatalogRequest['localSources'] = [];
    const carrierByPath = new Map<string, string[]>();
    for (const item of this.outgoing?.workspaces || []) {
      const root = item.stagedRoot || item.root;
      if (root) localSources.push({ workspaceId: item.workspaceId, root });
      else if (item.source === 'incoming' && item.packagePath) carrierByPath.set(item.packagePath, [...(carrierByPath.get(item.packagePath) || []), item.workspaceId]);
    }
    if (authoringSource?.root && !localSources.some(item => item.workspaceId === authoringSource.workspaceId) && ![...carrierByPath.values()].some(ids => ids.includes(authoringSource.workspaceId))) localSources.push(authoringSource);
    const selectedRoots = localSources.map(item => item.root);
    for (const root of roots) if (!selectedRoots.some(selected => sameRepositoryRoot(selected, root))) localSources.push({ root });
    const runtime = await prepareHostCoreRuntime(this.extensionPath, roots, nodeExecutable());
    try {
      return await this.qualifiedPartyCatalog(runtime, { localSources, carrierSources: [...carrierByPath].map(([packagePath, workspaceIds]) => ({ packagePath, workspaceIds })), includeEndpoints });
    } finally { await runtime.dispose(); }
  }

  private async coreQualifiedOutgoingParticipants(workspace: OutgoingWorkspace, handoffPath: string): Promise<{ projection: PackageParticipantProjection; selections: PackageParticipantRole[] } | null> {
    const catalog = await this.outgoingPartyCatalog(false, { workspaceId: workspace.workspaceId, root: workspace.stagedRoot || workspace.root });
    const candidates: PackageParticipantRole[] = catalog.roleCandidates.map(item => ({
      label: item.label,
      authoringLabel: item.authoringLabel || item.label,
      reference: item.reference,
      workspaceId: item.workspaceId,
      path: item.artifactPath
    }));
    const selections = await selectAdditionalParticipantRoles(candidates, catalog.workspaces);
    if (selections === null) return null;
    const projection = await this.projectOutgoingParticipants(workspace, handoffPath, selections);
    const accepted = await acceptCoreParticipantProjection(projection, selections);
    return accepted ? { projection: accepted, selections } : null;
  }

  private async projectOutgoingParticipants(workspace: OutgoingWorkspace, handoffPath: string, participantSelections: PackageParticipantRole[] = []): Promise<PackageParticipantProjection> {
    if (!this.outgoing) throw new Error('tiinex.authoring.outgoing-required');
    return vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: 'Tiinex qualifying participant authority', cancellable: false },
      async (progress) => {
        progress.report({ message: 'Qualifying selected Workspace sources…' });
        const { workspaceSourceOverrides, incomingWorkspaceSources } = await this.qualifiedOutgoingWorkspaceSources();
        const discoveryWorkspaceSourceOverrides = await this.qualifiedOpenWorkspaceSourceOverrides();
        return projectHandoffPackageParticipants(this.extensionPath, {
          routeId: routeChoiceKeyForHandoff(workspace.workspaceId, handoffPath),
          routeInputs: [{ routeId: routeChoiceKeyForHandoff(workspace.workspaceId, handoffPath), participantRoles: participantSelections }],
          workspaceIds: this.outgoing!.workspaces.map((item) => item.workspaceId),
          packageParentPath: this.outgoing!.packageParentPath || '',
          packageParentRoutePointer: this.outgoing!.packageParentRoutePointer || '',
          packageParentRouteId: this.outgoing!.packageParentRouteId || '',
          packageConsolidation: this.outgoing!.packageConsolidation === true,
          packageMajorReason: this.outgoing!.packageMajorReason || '',
          carrierPrefix: this.outgoing!.carrierPrefix || rootOutgoingPrefix(this.outgoing!.name || ''),
          incomingWorkspaceSources,
          workspaceSourceOverrides,
          discoveryWorkspaceSourceOverrides,
          reportProgress: (message) => progress.report({ message })
        });
      }
    );
  }


  private async localWorkspaceChoices(force = false): Promise<PackageWorkspaceChoice[]> {
    if (force) this.localWorkspaceChoicesCache = null;
    const cached = this.localWorkspaceChoicesCache;
    if (cached) return cached.value;
    const value = loadQualifiedLocalWorkspaceChoices(this.extensionPath);
    this.localWorkspaceChoicesCache = { at: Date.now(), value };
    try { return await value; }
    catch (error) { if (this.localWorkspaceChoicesCache?.value === value) this.localWorkspaceChoicesCache = null; throw error; }
  }

  private async pickLocalAuthoringWorkspace(): Promise<PackageWorkspaceChoice | null> {
    const choices = await this.localWorkspaceChoices();
    if (!choices.length) throw new Error('tiinex.authoring.no-qualified-local-workspaces');
    if (choices.length === 1) return choices[0];
    const picked = await vscode.window.showQuickPick(choices.map((choice) => ({
      label: choice.workspaceId,
      description: choice.repository || choice.ref || '',
      detail: choice.root,
      choice
    })), { title: 'New Tiinex Artifact · Choose Workspace', canPickMany: false, ignoreFocusOut: true });
    return picked?.choice || null;
  }

  private async reductionSourceContextSeed(choice: PackageWorkspaceChoice): Promise<Record<string, string> | null> {
    const scope = await vscode.window.showQuickPick([
      { label: 'Deleted artifacts in this Workspace', scope: 'workspace' },
      { label: 'Deleted artifacts across local Workspaces', scope: 'multi' },
      { label: 'None — write Source Context manually', scope: 'none' }
    ], { title: 'New Reduction · Include already-deleted artifacts?', canPickMany: false, ignoreFocusOut: true });
    if (!scope) return null;
    if (scope.scope === 'none') return {};
    const sources = scope.scope === 'multi' ? await this.localWorkspaceChoices() : [choice];
    const collected: Awaited<ReturnType<typeof listDeletedTiinexArtifacts>> = [];
    const unresolved: string[] = [];
    await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: 'Tiinex · Reading deleted artifact references', cancellable: false },
      async () => {
        // Keep process concurrency bounded without requiring whole-Workspace qualification again.
        for (let offset = 0; offset < sources.length; offset += 3) {
          await Promise.all(sources.slice(offset, offset + 3).map(async (source) => {
            try { collected.push(...await listDeletedTiinexArtifacts(source.root, source.workspaceId)); }
            catch (error) { unresolved.push(`${source.workspaceId}: ${shortMessage(error)}`); }
          }));
        }
      }
    );
    if (unresolved.length) {
      const action = await vscode.window.showWarningMessage(
        `Deleted artifact references are unavailable from ${unresolved.length} Workspace(s). GitHub-pinned source references need a local Git HEAD and GitHub origin; continue manually for unavailable sources.`,
        'Continue manually', 'Cancel'
      );
      if (action !== 'Continue manually') return null;
    }
    const sourceContext = renderDeletedReductionSourceContext(collected);
    if (!sourceContext) {
      await vscode.window.showInformationMessage('No deleted Tiinex trace artifacts found in the selected Git status. Source Context remains editable.');
      return {};
    }
    // Auto-suggestions are never deletion commands or proof that linked history is published.
    return { 'Source Context': sourceContext };
  }

  private async pickArtifactSchema(catalog: ArtifactAuthoringCatalog, preselectedSchemaId = ''): Promise<{ schemaId: string; label: string } | null> {
    const schemas = catalog.schemas.map((schema) => ({ schemaId: schema.schemaId, label: schema.label || schema.schemaId, description: schema.role || '' }));
    if (preselectedSchemaId) {
      const exact = schemas.find((item) => item.schemaId === preselectedSchemaId);
      return exact || null;
    }
    const selected = await vscode.window.showQuickPick(schemas.map((schema) => ({
      label: schema.label,
      description: schema.schemaId,
      detail: schema.description,
      schema
    })), { title: 'New Tiinex Artifact · Choose Core-qualified schema', canPickMany: false, ignoreFocusOut: true });
    return selected?.schema || null;
  }

  private async pickArtifactParent(targetWorkspaceId: string, targetCatalog?: ArtifactAuthoringCatalog): Promise<ArtifactDraftParent | null | undefined> {
    const choices = await this.localWorkspaceChoices();
    const workspaceItems = choices.map((choice) => ({
      label: choice.workspaceId,
      description: choice.repository || choice.ref || '',
      detail: choice.root,
      choice
    }));
    const selectedWorkspace = await vscode.window.showQuickPick([
      { label: 'New lineage root', description: 'No Parent', detail: 'Core allocates a new root in the selected target directory.', choice: null as PackageWorkspaceChoice | null },
      ...workspaceItems
    ], {
      title: 'New Tiinex Artifact · Parent Workspace',
      placeHolder: 'Choose no Parent or one qualified Local Workspace',
      canPickMany: false,
      ignoreFocusOut: true
    });
    if (!selectedWorkspace) return undefined;
    if (!selectedWorkspace.choice) return null;

    const choice = selectedWorkspace.choice;
    const mode = await vscode.window.showQuickPick([
      { label: 'Leaves', description: 'Recommended', detail: 'Only current lineage leaves in this Workspace.', value: 'leaves' as const },
      { label: 'Full lineage', description: 'All Parent candidates', detail: 'Browse the complete indexed lineage candidate set for this Workspace.', value: 'full' as const }
    ], {
      title: `New Tiinex Artifact · ${choice.workspaceId} Parent Scope`,
      placeHolder: 'Choose the amount of lineage to browse',
      canPickMany: false,
      ignoreFocusOut: true
    });
    if (!mode) return undefined;

    const catalog = choice.workspaceId === targetWorkspaceId && targetCatalog
      ? targetCatalog
      : await loadArtifactAuthoringCatalog(this.extensionPath, choice.root);
    const scopedParents = catalog.parents.filter((parent) => mode.value === 'full' || parent.role === 'loaded-leaf-candidate');
    const candidates = (await Promise.all(scopedParents.map(async (parent) => {
      let mtimeMs = 0;
      try { mtimeMs = (await stat(safeTarget(choice.root, normalizePath(parent.path)))).mtimeMs; } catch { /* keep catalog candidate searchable */ }
      return { parent, mtimeMs };
    })))
      .sort((a, b) => b.mtimeMs - a.mtimeMs || String(a.parent.title || a.parent.path).localeCompare(String(b.parent.title || b.parent.path), undefined, { sensitivity: 'base' }));

    if (!candidates.length) {
      await vscode.window.showInformationMessage(`No ${mode.value === 'leaves' ? 'leaf ' : ''}Parent candidates are available in ${choice.workspaceId}.`);
      return undefined;
    }

    // Catalog membership is discovery only. Native authoring requires the exact
    // selected Parent to pass the shared Core parent audit. Qualify it before the
    // authoring panel opens so a historical/degraded leaf cannot send the operator
    // through a full form only to fail at Create/Preview. If one candidate is
    // blocked, keep the operator in the Parent picker instead of terminating the
    // whole authoring flow.
    for (;;) {
      const selected = await vscode.window.showQuickPick(candidates.map(({ parent, mtimeMs }) => ({
        label: parent.title || path.basename(parent.path),
        description: parent.schemaId || '',
        detail: `${mtimeMs ? timestamp(mtimeMs) : 'Modified time unavailable'} · ${normalizePath(parent.path)}`,
        parent
      })), {
        title: `New Tiinex Artifact · Choose Parent · ${choice.workspaceId}`,
        placeHolder: `${mode.label}; newest modified first. Type to search this Workspace only.`,
        canPickMany: false,
        ignoreFocusOut: true
      });
      if (!selected) return undefined;
      const parentPath = normalizePath(selected.parent.path);
      const reference = choice.workspaceId === targetWorkspaceId ? parentPath : `${choice.workspaceId}::${parentPath}`;
      const parentArtifact: ArtifactDraftParent = {
        path: parentPath,
        markdown: await readFile(safeTarget(choice.root, parentPath), 'utf8'),
        schemaId: selected.parent.schemaId,
        workspaceId: choice.workspaceId,
        root: choice.root,
        reference
      };
      try {
        parentArtifact.qualifiedRecord = await vscode.window.withProgress(
          { location: vscode.ProgressLocation.Notification, title: 'Tiinex qualifying selected Parent', cancellable: false },
          () => qualifyArtifactDraftParent(this.extensionPath, parentArtifact)
        );
        return parentArtifact;
      } catch (error) {
        const detail = shortMessage(error);
        // The only fallback is an explicit operator-approved, immutable public
        // GitHub read for a pinned historical Evidence Current Schema. Core
        // still decides whether the exact source grants Parent authority.
        if (parentArtifact.schemaId === 'tiinex.evidence.v1' &&
            /- Current Schema:\s*\[tiinex\.evidence\.v1\]\(https:\/\/github\.com\/[^\s)]+\)/.test(parentArtifact.markdown)) {
          const choice = await vscode.window.showWarningMessage(
            'Historical Evidence Parent requires an exact public GitHub schema read. Let Core verify it? No files will be changed.',
            { modal: true, detail: 'Read-only GitHub HTTPS request at the pinned commit. Different historical schema bytes, missing proof or failed Core audit remain BLOCKED.' },
            'Verify Pinned Schema', 'Choose Another Parent'
          );
          if (choice === 'Verify Pinned Schema') {
            try {
              parentArtifact.qualifiedRecord = await vscode.window.withProgress(
                { location: vscode.ProgressLocation.Notification, title: 'Tiinex verifying pinned historical Evidence', cancellable: false },
                () => qualifyPinnedHistoricalEvidenceParent(this.extensionPath, parentArtifact)
              );
              return parentArtifact;
            } catch (historicalError) {
              await vscode.window.showWarningMessage(`Historical Parent remains BLOCKED: ${shortMessage(historicalError)}`);
              continue;
            }
          }
          if (choice === 'Choose Another Parent') continue;
          return undefined;
        }
        const action = await vscode.window.showWarningMessage(
          `Selected Parent is not qualified for native continuation. Choose another Parent.`,
          'Choose Another Parent',
          'Show Details',
          'Cancel'
        );
        if (action === 'Show Details') {
          await vscode.window.showErrorMessage(detail, { modal: true });
          continue;
        }
        if (action === 'Choose Another Parent') continue;
        return undefined;
      }
    }
  }

  private async createAuthoredArtifact(
    workspace: OutgoingWorkspace,
    schemaId: string,
    submission: ArtifactAuthoringSubmission,
    parentArtifact: ArtifactDraftParent | null,
    targetDirectory: string,
    attachAvailable: boolean,
    deferred?: { draft: PreparedArtifactDraft; plan: any }
  ): Promise<{ draft: PreparedArtifactDraft; writtenPath: string; attachedToOutgoing: boolean; followUpError: string }> {
    const root = await this.ensureOutgoingAuthoringRoot(workspace);
    const draft = deferred?.draft || await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: `Tiinex creating ${schemaId}`, cancellable: false },
      () => this.prepareAuthoringSubmission(workspace, schemaId, submission, parentArtifact, targetDirectory)
    );
    const writtenPath = deferred
      ? (await applyDeferredArtifactAndAssets(this.extensionPath, { workspaceId: workspace.workspaceId, root }, deferred.plan)
          ? path.resolve(root, draft.path)
          : (() => { throw new Error('tiinex.authoring.deferred-attachment-user-cancelled'); })())
      : await writePreparedArtifactDraft(this.extensionPath, draft);
    // A successful write changes the Parent candidate set even if no VS Code
    // filesystem event fires. Preserve cached schema models, not stale Parents.
    invalidateArtifactAuthoringCatalog(this.extensionPath, root);
    this.localLeafContextCache.delete(workspace.workspaceId);
    let followUpError = '';
    let attachedToOutgoing = false;
    try {
      if (submission.attachToOutgoing) {
        if (!attachAvailable || schemaId !== 'tiinex.handoff.v1') throw new Error('tiinex.authoring.attach-outgoing-unavailable');
        const qualified = await qualifyExistingHandoff(this.extensionPath, root, workspace.workspaceId, draft.path);
        const participantSelection = await this.coreQualifiedOutgoingParticipants(workspace, qualified.path);
        if (participantSelection) {
          this.trackOutgoingHandoff(workspace, draft, writtenPath, qualified.from, qualified.to, participantSelection.projection, 'created', true, this.endpointRoleBindingsFromSubmission(submission), participantSelection.selections);
          workspace.payloadIncluded = true;
          workspace.checkoutRepository = undefined;
          workspace.checkoutRef = undefined;
          attachedToOutgoing = true;
        }
      }
      this.refresh();
      await this.updateUiContexts();
      if (attachedToOutgoing) await this.revealOutgoingPanel();
    } catch (error) {
      followUpError = shortMessage(error);
    }
    return { draft, writtenPath, attachedToOutgoing, followUpError };
  }

  private authoringDiscoverySources(workspace: OutgoingWorkspace): Array<{ workspaceId: string; root: string }> {
    const selected = (this.outgoing?.workspaces || [])
      .filter((item) => item.root && item.workspaceId)
      .map((item) => ({ workspaceId: item.workspaceId, root: item.root }));
    const current = workspace.root && workspace.workspaceId ? { workspaceId: workspace.workspaceId, root: workspace.root } : null;
    if (selected.length && current && selected.some((item) => item.workspaceId === current.workspaceId && path.resolve(item.root) === path.resolve(current.root))) return selected;
    return current ? [current] : [];
  }

  private async semanticTopicsRoots(roots: string[]): Promise<string[]> {
    const out: string[] = [];
    for (const root of [...new Set((roots || []).map((item) => path.resolve(String(item || '').trim())).filter(Boolean))]) {
      const topics = path.join(root, '.topics');
      try { if ((await stat(topics)).isDirectory()) out.push(topics); } catch { /* absent semantic surface */ }
    }
    return out;
  }

  private authoringHostState(workspace: OutgoingWorkspace, schemaId: string): { attachAvailable: boolean; attachUnavailableReason: string } {
    if (schemaId !== 'tiinex.handoff.v1') return { attachAvailable: false, attachUnavailableReason: 'Handoff artifacts only' };
    const selected = this.outgoing?.workspaces.find((item) => item.workspaceId === workspace.workspaceId && item.root && sameRepositoryRoot(item.root, workspace.root));
    if (selected) return { attachAvailable: true, attachUnavailableReason: '' };
    return { attachAvailable: false, attachUnavailableReason: this.outgoing ? 'this Workspace is not selected in Outgoing' : 'create an Outgoing context first' };
  }

  private async refreshOpenAuthoringHostStates(): Promise<void> {
    const posts: Promise<void>[] = [];
    for (const state of this.authoringPanels.values()) {
      const workspace = this.outgoing?.workspaces.find((item) => item.workspaceId === state.workspaceId && item.root && sameRepositoryRoot(item.root, state.root))
        || ({ workspaceId: state.workspaceId, root: state.root } as OutgoingWorkspace);
      posts.push(state.post('authoring-host-state', this.authoringHostState(workspace, state.schemaId)));
    }
    if (posts.length) await Promise.all(posts);
  }

  private async schemaTransitionNeighborhood(schemaId: string, inputSchemaId = '', sourceRoots: string[] = []): Promise<Array<{ representationKey?: string; canonicalIdentifier: string; version?: string; label: string; purpose?: string; sourcePath?: string; identityQualification?: string; authoringProfile?: { state?: string; reason?: string; generationQualification?: string; defaults?: Record<string, unknown>; boundary?: { explicitSelectionRequired?: boolean; recommendation?: string; ordering?: string; transitionApplicability?: string; executionAuthorized?: boolean; defaultsAreAuthoringGuidance?: boolean } } }>> {
    const discoveryStarted = Date.now();
    try {
      const roots = [...new Set(sourceRoots.map((root) => String(root || '').trim()).filter(Boolean))];
      const semanticRoots = await this.semanticTopicsRoots(roots);
      if (!semanticRoots.length) return [];
      // Runtime selection still receives the Workspace roots; only semantic material
      // discovery is narrowed to `.topics`. Core contributes its embedded Transition
      // schema/companions independently through includeNative=true in the operation.
      const hostCompositionRoots = [...new Set([
        ...roots,
        ...(vscode.workspace.workspaceFolders || []).map((folder: vscode.WorkspaceFolder) => String(folder.uri.fsPath || '').trim()).filter(Boolean)
      ])];
      // The host supplies its presented content roots so Core can compose embedded
      // Tiinex schema/companion material (for example Native `.transitions`).
      // Only `semanticRoots` are passed as explicit Transition material; VS Code
      // does not discover or interpret Transition definitions itself.
      const runtime = await prepareHostCoreRuntime(this.extensionPath, hostCompositionRoots, nodeExecutable());
      const runtimeReadyMs = Date.now() - discoveryStarted;
      try {
        const neighborhood = await projectTransitionNeighborhood(runtime, semanticRoots, schemaId, inputSchemaId);
        console.info(`Tiinex Transition discovery: ${semanticRoots.length} semantic roots, ${neighborhood.candidates?.length || 0} Core candidates, ${Date.now() - discoveryStarted} ms total (runtime preparation ${runtimeReadyMs} ms; Core projection ${Date.now() - discoveryStarted - runtimeReadyMs} ms)`);
        return dedupeTransitionPresetCandidates((neighborhood.candidates || []).map((candidate) => ({
          representationKey: String(candidate.representationKey || ''),
          canonicalIdentifier: String(candidate.canonicalIdentifier || ''),
          version: String(candidate.version || ''),
          label: String(candidate.humanLabel || candidate.canonicalIdentifier || candidate.path || 'Transition'),
          purpose: String(candidate.purpose || ''),
          sourcePath: String(candidate.source?.locator?.localPath || candidate.path || ''),
          semanticPath: String(candidate.path || ''),
          representationSha256: String(candidate.representationSha256 || ''),
          identityQualification: String(candidate.identityQualification || ''),
          authoringProfile: candidate.authoringProfile ? {
            state: String(candidate.authoringProfile.state || ''),
            reason: String(candidate.authoringProfile.reason || ''),
            generationQualification: String(candidate.authoringProfile.generationQualification || ''),
            defaults: candidate.authoringProfile.defaults || {},
            boundary: candidate.authoringProfile.boundary || {}
          } : undefined
        })).filter((candidate) => Boolean(candidate.canonicalIdentifier)));
      } finally { await runtime.dispose(); }
    } catch {
      // Additive discovery only: unavailable or unresolved Transition context
      // must not block the existing artifact-authoring workflow.
      return [];
    }
  }

  private async showArtifactAuthoring(
    workspace: OutgoingWorkspace,
    schemaId: string,
    parentArtifact: ArtifactDraftParent | null,
    options: { attachAvailable: boolean; attachDefault: boolean; targetDirectory?: string; seedValues?: Record<string, unknown>; sourceContextLabel?: string; sourceFormValues?: Record<string, unknown>; sourceFormSchemaId?: string }
  ): Promise<void> {
    try {
      if (workspace.standaloneKind === 'archive') throw new Error('Import the standalone ZIP into a writable Workspace before authoring.');
      const root = await this.ensureOutgoingAuthoringRoot(workspace);
      const transition = parentArtifact ? 'continue-from-record' : 'create-artifact';
      const [model, qualifiedParentRecord] = await Promise.all([
        loadArtifactAuthoringModel(this.extensionPath, schemaId, transition),
        parentArtifact ? (parentArtifact.qualifiedRecord || qualifyArtifactDraftParent(this.extensionPath, parentArtifact)) : Promise.resolve(null)
      ]);
      if (parentArtifact && qualifiedParentRecord) parentArtifact.qualifiedRecord = qualifiedParentRecord;

      const authoringSources = this.authoringDiscoverySources(workspace);
      const fastTransitionPromise = this.schemaTransitionNeighborhood(schemaId, parentArtifact?.schemaId || '', [workspace.root]);
      const authoringAssistPromise = this.authoringPartyFieldAssists(workspace, model, authoringSources);
      const enrichedTransitionPromise = (async () => {
        const localRoots = (await this.localWorkspaceChoices()).map((choice) => choice.root);
        const roots = [...new Set([workspace.root, ...localRoots].map((item) => path.resolve(item)))];
        if (roots.length <= 1) return [];
        return this.schemaTransitionNeighborhood(schemaId, parentArtifact?.schemaId || '', roots);
      })();

      const initialHostState = this.authoringHostState(workspace, schemaId);
      const initialPresentation = this.transitionAuthoringPresentation([]);
      let panel: any = null;
      let ready = false;
      const latestSlices = new Map<string, any>();
      const post = async (type: string, payload: any): Promise<void> => {
        latestSlices.set(type, payload);
        if (!ready || !panel) return;
        await panel.webview.postMessage({ type, payload });
      };
      const replay = async (): Promise<void> => {
        if (!panel) return;
        for (const [type, payload] of latestSlices.entries()) await panel.webview.postMessage({ type, payload });
      };

      // Seed replayable state before the webview announces readiness. This removes
      // the race where a fast Core result was previously posted before the page's
      // message listener existed and left `loading…` visible forever.
      await post('authoring-host-state', initialHostState);

      panel = openArtifactAuthoringPanel({
        model,
        workspaces: [{ workspaceId: workspace.workspaceId, label: workspace.label || workspace.workspaceId, description: workspace.source === 'local' ? 'LOCAL' : `INCOMING · ${workspace.sourceLabel}` }],
        selectedWorkspaceId: workspace.workspaceId,
        fieldAssists: [],
        initialValues: options.seedValues || {},
        sourceContextLabel: options.sourceContextLabel || '',
        sourceFormValues: options.sourceFormValues || {},
        // Temporarily hide Save as Transition until canonical Generation authoring is ready.
        // Keep the underlying Core contract and panel handler unchanged.
        enableSaveAsTransition: false,
        templates: initialPresentation.templates,
        selectedTemplateId: initialPresentation.selectedTemplateId,
        templateLabel: initialPresentation.templateLabel,
        transitionDefinitions: [],
        transitionBoundary: 'Core-projected Schema Transition neighborhood. Attachment does not mean applicable, executable, recommended, or ordered.',
        transitionLoading: true,
        authoringAssistLoading: model.sections.some((section: any) => section.fields.some((field: any) => field.affordance)),
        attachAvailable: initialHostState.attachAvailable,
        attachDefault: initialHostState.attachAvailable && options.attachDefault,
        attachUnavailableReason: initialHostState.attachUnavailableReason,
        parentLabel: parentArtifact?.path || ''
      }, {
        ready: async (readyPanel: any) => { panel = readyPanel || panel; ready = true; await replay(); },
        pickReference: async (_field: string, workspaceId: string) => {
          if (workspaceId !== workspace.workspaceId || workspace.source !== 'local') throw new Error('tiinex.authoring.reference-local-workspace-required');
          const rootUri = vscode.Uri.file(root);
          const pattern = new vscode.RelativePattern(rootUri, '**/*');
          const exclude = new vscode.RelativePattern(rootUri, '**/{.git,node_modules,dist,out,build,.cache}/**');
          // Local files are only suggestions; manual links and URLs remain available.
          // Bound the discovery so an enormous repository cannot stall authoring.
          const paths = await vscode.workspace.findFiles(pattern, exclude, 1500);
          const listed = paths.filter((uri: vscode.Uri) => uri.scheme === 'file' && this.resourceInsideRoot(root, uri.fsPath));
          const choices: Array<vscode.QuickPickItem & { selectedPath?: string; browse?: boolean }> = [
            ...listed.sort((a: vscode.Uri, b: vscode.Uri) => Number(b.fsPath.includes(`${path.sep}.topics${path.sep}`)) - Number(a.fsPath.includes(`${path.sep}.topics${path.sep}`)) || a.fsPath.localeCompare(b.fsPath))
              .map((uri: vscode.Uri) => ({ label: path.basename(uri.fsPath), description: path.relative(root, uri.fsPath), selectedPath: uri.fsPath })),
            { label: '$(folder-opened) Browse files…', description: 'Select a file in this Workspace', browse: true }
          ];
          const selected = await vscode.window.showQuickPick(choices, { placeHolder: 'Choose a Workspace file to reference (or type a URL manually)', matchOnDescription: true });
          if (!selected) return undefined;
          let file = selected.selectedPath || '';
          if (selected.browse) {
            const picked = await vscode.window.showOpenDialog({ defaultUri: rootUri, canSelectFiles: true, canSelectFolders: false, canSelectMany: false, openLabel: 'Reference file' });
            file = picked?.[0]?.fsPath || '';
          }
          if (!file) return undefined;
          // Use the actual planned artifact directory, not the currently open
          // editor location. For default continuation Core uses the Parent dir.
          const destination = options.targetDirectory || (parentArtifact?.path ? path.posix.dirname(parentArtifact.path) : '.topics');
          return localArtifactReference(root, destination, file);
        },
        saveTransition: async (submission) => {
          // A partial source artifact is NOT created. The separately qualified
          // Transition Definition has independent identity and validation.
          const transitionModel = await loadArtifactAuthoringModel(this.extensionPath, 'tiinex.transition.definition.v1', 'create-artifact');
          if (transitionModel.status !== 'ready') throw new Error('tiinex.authoring.transition-creation-not-qualified');
          // Never promote a source artifact's same-named fields into Transition
          // semantics by coincidence. Only explicit source→field mapping in the
          // second form may turn source values into Definition content.
          const seed = manualOnlyTransitionSeed(submission.title || schemaId, transitionModel);
          // Source values not assignable by exact schema identity remain visible
          // as read-only context in the second form. The user explicitly chooses
          // any semantic mapping; a claim cannot silently become a Role/Purpose.
          const base = String(options.targetDirectory || (parentArtifact?.path ? path.posix.dirname(parentArtifact.path) : '.topics'));
          const destination = path.posix.join(base, base.endsWith('/.transitions') ? '' : '.transitions');
          if (destination !== '.topics/.transitions' && !destination.startsWith('.topics/')) throw new Error('tiinex.authoring.transition-target-outside-topics');
          await this.showArtifactAuthoring(workspace, 'tiinex.transition.definition.v1', null, {
            attachAvailable: false, attachDefault: false, targetDirectory: destination,
            seedValues: seed, sourceContextLabel: submission.title || schemaId,
            sourceFormValues: submission.values || {}, sourceFormSchemaId: schemaId
          });
        },
        preview: async (submission) => {
          const pending = this.authoringPanels.get(panel)?.pendingAttachments || [];
          const prepare = (value: ArtifactAuthoringSubmission) => this.prepareAuthoringSubmission(workspace, schemaId, value, parentArtifact, options.targetDirectory || '');
          const deferred = await prepareDeferredFormTransaction(this.extensionPath, { workspaceId: workspace.workspaceId, root }, submission, pending, prepare);
          const draft = deferred?.draft || await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Tiinex preparing ${model.label} preview`, cancellable: false }, () => prepare(submission));
          await this.openVirtualMarkdown(`authoring/${workspace.workspaceId}/${draft.path}`, draft.markdown);
        },
        create: async (submission) => {
          const selectedWorkspace = this.outgoing?.workspaces.find((item) => item.workspaceId === workspace.workspaceId && item.root && sameRepositoryRoot(item.root, workspace.root));
          const liveWorkspace = selectedWorkspace || workspace;
          const liveAttachAvailable = this.authoringHostState(liveWorkspace, schemaId).attachAvailable;
          const pending = this.authoringPanels.get(panel)?.pendingAttachments || [];
          const prepare = (value: ArtifactAuthoringSubmission) => this.prepareAuthoringSubmission(liveWorkspace, schemaId, value, parentArtifact, options.targetDirectory || '');
          const deferred = await prepareDeferredFormTransaction(this.extensionPath, { workspaceId: liveWorkspace.workspaceId, root: await this.ensureOutgoingAuthoringRoot(liveWorkspace) }, submission, pending, prepare);
          const created = await this.createAuthoredArtifact(liveWorkspace, schemaId, submission, parentArtifact, options.targetDirectory || '', liveAttachAvailable, deferred || undefined);
          if (deferred) {
            const existing = this.authoringPanels.get(panel);
            if (existing?.pendingAttachments) existing.pendingAttachments.length = 0;
            // Non-closing forms must reflect committed references rather than
            // retaining links to no-longer-present source files.
            await panel.webview.postMessage({ type: 'authoring-deferred-committed', replacements: deferred.replacements, message: 'Artifact and attached files committed together.' });
          }
          void vscode.window.showInformationMessage(`Created ${created.draft.path}`);
          if (schemaId === 'tiinex.transition.definition.v1' && options.sourceFormSchemaId) {
            // Check the actual Core-owned semantic neighborhood after the file
            // exists. Creation is NOT attachment, Generation Binding, or a grant
            // to invoke this Definition. Never persist a host-side receipt.
            void this.schemaTransitionNeighborhood(options.sourceFormSchemaId, '',
              this.authoringDiscoverySources(liveWorkspace).map((item) => item.root))
              .then((definitions) => {
                const actualPath = path.resolve(root, created.draft.path);
                const saved = definitions.find((item) => item.sourcePath &&
                  path.resolve(root, item.sourcePath) === actualPath);
                if (saved?.authoringProfile?.state === 'qualified') {
                  return vscode.window.showInformationMessage('Transition Definition created and Core-qualified for authoring. Reopen the source form to select its preset explicitly.');
                }
                return vscode.window.showInformationMessage(
                  'Transition Definition created, but not yet a qualified preset. Core requires a matching Output Role, Generation Binding and explicit Schema Transition Companion attachment. No source-form snapshot was saved.');
              }).catch(() => vscode.window.showWarningMessage(
                'Transition Definition created; Core preset qualification could not be checked. Reopen the source form after verifying its semantic attachments.'));
          }
          if (created.followUpError) void vscode.window.showWarningMessage(`Artifact was created, but post-create UI/Outgoing follow-up was incomplete: ${created.followUpError}`);
        }
      });
      this.authoringPanels.set(panel, { workspaceId: workspace.workspaceId, root, schemaId, model,
        targetDirectory: options.targetDirectory || (parentArtifact?.path ? path.posix.dirname(parentArtifact.path) : '.topics'),
        isLocal: workspace.source === 'local', pendingAttachments: [], post });
      panel.onDidDispose?.(() => this.authoringPanels.delete(panel));

      // Independent hydration lanes: Party/Identity discovery cannot delay presets,
      // and Transition discovery cannot make Manual authoring unavailable.
      void authoringAssistPromise.then((fieldAssists) => post('authoring-party-state', { fieldAssists, message: 'Identity / Role discovery ready.' })).catch(() => post('authoring-party-state', { fieldAssists: [], message: 'Identity / Role discovery unavailable; Manual remains available.' }));
      void fastTransitionPromise.then((definitions) => {
        const presentation = this.transitionAuthoringPresentation(definitions);
        return post('authoring-transition-state', { ...presentation, transitionDefinitions: definitions, message: 'Embedded / local Transition presets ready.' });
      }).catch(() => post('authoring-transition-state', { ...initialPresentation, transitionDefinitions: [], message: 'Transition discovery unavailable; Manual remains available.' }));
      void Promise.all([fastTransitionPromise, enrichedTransitionPromise]).then(([fast, enriched]) => {
        // Each Core projection is already qualified for its own root set. The
        // superset projection supersedes the early one; concatenating two
        // snapshots invents duplicates when their representation keys differ.
        const completed = selectCompletedTransitionPresetCandidates(fast, enriched);
        const presentation = this.transitionAuthoringPresentation(completed);
        return post('authoring-transition-state', { ...presentation, transitionDefinitions: completed, message: 'Transition preset discovery complete.' });
      }).catch(() => undefined);
    } catch (error) {
      await vscode.window.showErrorMessage(`Tiinex ${schemaId} authoring blocked: ${shortMessage(error)}`, 'Show Details').then(async (choice: string | undefined) => {
        if (choice === 'Show Details') await vscode.window.showErrorMessage(String(error instanceof Error ? error.stack || error.message : error), { modal: true });
      });
    }
  }

  private async newOutgoingHandoffFromArtifact(node?: OperatorNode): Promise<void> {
    if (!node?.data.workspaceId || !node.data.artifact) return;

    if (node.data.section === 'outgoing') {
      if (!this.outgoing) return;
      const workspace = this.outgoing.workspaces.find((item) => item.workspaceId === node.data.workspaceId);
      if (!workspace || workspace.source !== 'local' || workspace.standaloneKind === 'archive') {
        await vscode.window.showInformationMessage('Tiinex: New Handoff is available only from a Local Workspace artifact. Incoming material is read-only authoring context.');
        return;
      }
      const rawArtifacts = await this.rawWorkspaceArtifacts('outgoing', workspace.workspaceId, workspace.packagePath || '');
      const leaves = leafArtifactPathSet(rawArtifacts);
      if (!leaves.has(normalizePath(node.data.artifact.path))) {
        await vscode.window.showInformationMessage('Tiinex: New Handoff leaf action is available only on a current lineage leaf.');
        return;
      }
      const parentPath = normalizePath(node.data.artifact.path);
      const exact = rawArtifacts.find(item => normalizePath(item.path) === parentPath);
      if (!exact || exact.markdown !== node.data.artifact.markdown) { await vscode.window.showWarningMessage('Selected leaf changed. Refresh and choose it again.'); return; }
      const parentRoot = this.effectiveOutgoingWorkspaceRoot(workspace);
      const parentArtifact: ArtifactDraftParent = {
        path: parentPath,
        markdown: node.data.artifact.markdown,
        schemaId: node.data.artifact.schemaId,
        workspaceId: workspace.workspaceId,
        root: parentRoot,
        reference: parentPath
      };
      await this.showArtifactAuthoring(workspace, 'tiinex.handoff.v1', parentArtifact, { attachAvailable: true, attachDefault: true, targetDirectory: path.posix.dirname(parentPath) });
      return;
    }

    const direct = node.data.section === 'incoming' ? this.standaloneIncoming.get(node.data.packagePath || '') : undefined;
    if (direct) {
      if (direct.candidate.kind !== 'directory') { await vscode.window.showInformationMessage('Import the ZIP into a writable Workspace before authoring.'); return; }
      const runtime = await prepareHostCoreRuntime(this.extensionPath, (vscode.workspace.workspaceFolders || []).map(folder => folder.uri.fsPath));
      try {
        const fresh = await qualifyStandaloneRoot(runtime,direct.choice.root);
        if (fresh.workspaceId !== direct.choice.workspaceId || fresh.workspaceTargetPath !== direct.choice.workspaceTargetPath) throw new Error('tiinex.authoring.workspace-source-changed');
        const parentPath = normalizePath(node.data.artifact.path);
        const raw = (await indexLocalWorkspace(fresh.root,fresh.workspaceId)).artifacts;
        const exact = raw.find(item => normalizePath(item.path) === parentPath);
        if (!exact || exact.markdown !== node.data.artifact.markdown || !leafArtifactPathSet(raw).has(parentPath)) throw new Error('tiinex.authoring.selected-leaf-changed');
        const selected = this.localOutgoingWorkspaceForChoice(fresh);
        const workspace = selected || this.workspaceFromLocalChoice(fresh);
        await this.showArtifactAuthoring(workspace,'tiinex.handoff.v1',{ path:parentPath, markdown:exact.markdown, schemaId:exact.schemaId, workspaceId:fresh.workspaceId, root:fresh.root, reference:parentPath },{ attachAvailable:Boolean(selected), attachDefault:Boolean(selected), targetDirectory:path.posix.dirname(parentPath) });
      } catch (error) { await vscode.window.showErrorMessage(`Tiinex New Handoff: ${shortMessage(error)}`); }
      finally { await runtime.dispose(); }
      return;
    }

    const local = await this.localLeafContext(node.data.workspaceId);
    const localArtifact = local?.byPath.get(normalizePath(node.data.artifact.path));
    const exactLocalLeaf = Boolean(localArtifact && local?.leaves.has(normalizePath(node.data.artifact.path)) && localArtifact.markdown === node.data.artifact.markdown);
    if (!local || !localArtifact || !exactLocalLeaf) {
      await vscode.window.showInformationMessage('Tiinex: New Handoff is available only when this carried leaf has one exact qualified Local Workspace counterpart.');
      return;
    }
    const selectedOutgoing = this.localOutgoingWorkspaceForChoice(local.choice);
    const workspace = selectedOutgoing || this.workspaceFromLocalChoice(local.choice);
    const parentPath = normalizePath(localArtifact.path);
    const parentArtifact: ArtifactDraftParent = {
      path: parentPath,
      markdown: localArtifact.markdown,
      schemaId: localArtifact.schemaId,
      workspaceId: local.choice.workspaceId,
      root: local.choice.root,
      reference: parentPath
    };
    await this.showArtifactAuthoring(workspace, 'tiinex.handoff.v1', parentArtifact, { attachAvailable: Boolean(selectedOutgoing), attachDefault: Boolean(selectedOutgoing) });
  }

  private async convertConversationWorkspace(node?: OperatorNode): Promise<void> {
    const direct = this.standaloneIncoming.get(node?.data.packagePath || '');
    if (!direct || !await this.confirmReplaceOutgoing()) return;
    try {
      const runtime = await prepareHostCoreRuntime(this.extensionPath, (vscode.workspace.workspaceFolders || []).map(folder => folder.uri.fsPath));
      try {
        const choice = await qualifyStandaloneRoot(runtime,direct.choice.root);
        if (choice.workspaceId !== direct.choice.workspaceId || choice.workspaceTargetPath !== direct.choice.workspaceTargetPath) throw new Error('tiinex.conversation.source-changed');
        const artifacts = (await indexLocalWorkspace(choice.root,choice.workspaceId)).artifacts;
        invalidateArtifactAuthoringCatalog(this.extensionPath,choice.root);
        const catalog = await loadArtifactAuthoringCatalog(this.extensionPath,choice.root);
        const qualifiedPaths = new Set(catalog.parents.filter(item => item.role === 'loaded-leaf-candidate').map(item => normalizePath(item.path)));
        const leaves = conversationLeaves(artifacts).filter(item => qualifiedPaths.has(normalizePath(item.path)));
        if (!leaves.length) throw new Error('No qualified Conversation leaf is available.');
        const leaf = leaves.length === 1 ? leaves[0] : (await vscode.window.showQuickPick(leaves.map(item => ({label:item.title,detail:item.path,item})),{title:'Convert into Handoff Package · Conversation leaf',ignoreFocusOut:true}))?.item;
        if (!leaf) return;
        const carriers = nearestConversationCarrier(artifacts,leaf);
        const selected = carriers.length === 1 ? carriers[0] : carriers.length ? (await vscode.window.showQuickPick(carriers,{title:'Choose the preceding captured carrier',ignoreFocusOut:true})) : '';
        if (selected === undefined) return;
        let parentPath = '', prefix = '', dimension = '', name = '', majorReason = '';
        let topology = { routePointer:'', routeId:'', ordinal:0, consolidation:false };
        let parent: IncomingState | undefined;
        if (selected) {
          parentPath = path.resolve(choice.root, selected);
          const actual = await realpath(parentPath);
          if (!sameRepositoryRoot(actual,parentPath) || !repositoryContainsPath(choice.root,actual)) throw new Error('tiinex.conversation.carrier-outside-source');
          parent = await this.qualifyIncoming(parentPath);
          prefix = String(parent.orientation.carrierLineage?.prefix || '');
          dimension = String(parent.orientation.carrierLineage?.dimension || '');
          if (!prefix || !dimension) throw new Error('tiinex.conversation.carrier-lineage-unavailable');
          this.outgoingRetainedCarriers.set(parentPath,parent);
          const selectedTopology = await this.pickOutgoingParentTopology(parentPath);
          if (!selectedTopology) { this.outgoingRetainedCarriers.delete(parentPath); return; }
          topology = selectedTopology;
          name = await this.projectOutgoingTransportName(parentPath,'continuation',topology.ordinal);
        } else {
          const entered = await vscode.window.showInputBox({title:'Convert into Handoff Package · New carrier prefix',prompt:'No preceding carrier is linked in this Conversation lineage.',value:rootOutgoingPrefix(choice.workspaceId),ignoreFocusOut:true});
          if (!entered?.trim()) return;
          prefix = rootOutgoingPrefix(entered);
          const allocation = await this.resolveRootOutgoingAllocation(prefix);
          dimension = allocation.state === 'ready' ? allocation.dimension : '001';
          name = `${prefix}-${dimension}`;
          majorReason = 'VS Code requested a new carrier Major for this Conversation prefix';
        }
        const source = this.workspaceFromLocalChoice(choice);
        source.standaloneSource = direct.candidate.source;
        source.standaloneKind = direct.candidate.kind;
        source.sourceLabel = direct.candidate.kind === 'archive' ? 'Standalone ZIP · snapshot' : 'Standalone directory';
        const workspaces: OutgoingWorkspace[] = (parent?.index.workspaces || []).filter(w => w.workspaceId !== choice.workspaceId).map(w => ({workspaceId:w.workspaceId,label:w.label || w.workspaceId,root:'',repository:w.repository,ref:w.ref,source:'incoming',sourceKey:`incoming:${parentPath}:${w.workspaceId}`,sourceLabel:parent!.index.filename,packagePath:parentPath,archivePath:w.archivePath,payloadIncluded:Boolean(w.archivePath),sourceQualification:'qualified'}));
        workspaces.push(source);
        this.outgoing = {name,carrierPrefix:prefix,packageParentPath:parentPath,packageParentDimension:dimension,packageParentRoutePointer:topology.routePointer,packageParentRouteId:topology.routeId,packageParentOrdinal:topology.ordinal,packageConsolidation:topology.consolidation,packageMajorReason:majorReason,workspaces,drafts:[],conversationParent:{workspaceId:choice.workspaceId,sourceKey:source.sourceKey,path:normalizePath(leaf.path),digest:exactHandoffSha256(leaf.markdown)}};
        this.invalidateOutgoingDerivedState();
        this.outgoingProvider.refresh(); await this.updateUiContexts(); await this.revealOutgoingPanel();
      } finally { await runtime.dispose(); }
    } catch (error) { await vscode.window.showErrorMessage(`Tiinex Convert blocked: ${shortMessage(error)}`); }
  }

  private async newStandaloneHandoff(node: OperatorNode): Promise<void> {
    const direct = this.standaloneIncoming.get(node.data.packagePath || '');
    if (!direct || direct.candidate.kind !== 'directory') return;
    const selected = this.localOutgoingWorkspaceForChoice(direct.choice);
    const workspace = selected || this.workspaceFromLocalChoice(direct.choice);
    await this.newHandoffFromWorkspaceLeaf(workspace);
  }

  private async newHandoffFromWorkspaceLeaf(workspace: OutgoingWorkspace): Promise<void> {
    try {
      if (workspace.source !== 'local' || workspace.standaloneKind === 'archive') {
        await vscode.window.showInformationMessage('Choose a writable Local Workspace representation before authoring. Import the ZIP if necessary.'); return;
      }
      const runtime = await prepareHostCoreRuntime(this.extensionPath, (vscode.workspace.workspaceFolders || []).map(folder => folder.uri.fsPath));
      try {
        const fresh = await qualifyStandaloneRoot(runtime,workspace.root);
        if (fresh.workspaceId !== workspace.workspaceId || fresh.workspaceTargetPath !== workspace.workspaceTargetPath) throw new Error('tiinex.authoring.workspace-source-changed');
        invalidateArtifactAuthoringCatalog(this.extensionPath,workspace.root);
        const catalog = await loadArtifactAuthoringCatalog(this.extensionPath,workspace.root);
        const raw = (await indexLocalWorkspace(workspace.root,workspace.workspaceId)).artifacts;
        const leaves = leafArtifactPathSet(raw);
        const candidates = catalog.parents.filter(item => item.role === 'loaded-leaf-candidate' && leaves.has(normalizePath(item.path))).map(item => ({ label:item.title || path.basename(item.path), detail:item.path, parent:item }));
        if (!candidates.length) { await vscode.window.showInformationMessage('No Core-qualified current lineage leaf is available.'); return; }
        const preferred = this.outgoing?.conversationParent;
        // A Convert selection is a specific Parent, not a suggestion. The
        // user may explicitly switch representations in Outgoing, but the
        // same exact qualified leaf must still be present. Never fall back to
        // another leaf (including Workspace or collection roots).
        const bound = preferred?.workspaceId === workspace.workspaceId ? preferred : undefined;
        const chosen = bound ? candidates.find(item => normalizePath(item.parent.path) === bound.path && raw.some(a => normalizePath(a.path) === bound.path && exactHandoffSha256(a.markdown) === bound.digest)) : undefined;
        if (bound && !chosen) {
          await vscode.window.showWarningMessage('The selected Conversation Parent is no longer a current exact leaf in this source. Choose the intended leaf directly in Lineage.');
          return;
        }
        // On a standalone Conversation Workspace root, offer the actual
        // Conversation leaves, not its unrelated Workspace/collection leaves.
        // The general per-leaf action still allows other qualified artifacts.
        const conversationPaths = new Set(conversationLeaves(raw).map(item => normalizePath(item.path)));
        const conversationCandidates = candidates.filter(item => conversationPaths.has(normalizePath(item.parent.path)));
        const eligible = conversationPaths.size ? conversationCandidates : candidates;
        if (!eligible.length) { await vscode.window.showInformationMessage('No Core-qualified current Conversation leaf is available.'); return; }
        const selected = chosen || (eligible.length === 1 ? eligible[0] : await vscode.window.showQuickPick(eligible,{title:`New Handoff · ${workspace.label} · Choose Parent leaf`,ignoreFocusOut:true}));
        if (!selected) return;
        const parentPath = normalizePath(selected.parent.path);
        const exact = raw.find(item => normalizePath(item.path) === parentPath);
        if (!exact) throw new Error('tiinex.authoring.selected-leaf-changed');
        await this.showArtifactAuthoring(workspace,'tiinex.handoff.v1',{path:parentPath,markdown:exact.markdown,schemaId:exact.schemaId,workspaceId:workspace.workspaceId,root:workspace.root,reference:parentPath},{attachAvailable:Boolean(this.localOutgoingWorkspaceForChoice(fresh)),attachDefault:Boolean(this.localOutgoingWorkspaceForChoice(fresh)),targetDirectory:path.posix.dirname(parentPath)});
      } finally { await runtime.dispose(); }
    } catch (error) { await vscode.window.showErrorMessage(`Tiinex New Handoff: ${shortMessage(error)}`); }
  }

  private async newOutgoingHandoff(workspaceId: string): Promise<void> {
    if (!this.outgoing) return;
    const workspace = this.outgoing.workspaces.find((item) => item.workspaceId === workspaceId);
    if (!workspace) return;
    if (workspace.standaloneSource || this.outgoing.conversationParent?.workspaceId === workspaceId) { await this.newHandoffFromWorkspaceLeaf(workspace); return; }
    const root = await this.ensureOutgoingAuthoringRoot(workspace);
    const catalog = await loadArtifactAuthoringCatalog(this.extensionPath, root);
    const schema = await this.pickArtifactSchema(catalog, 'tiinex.handoff.v1');
    if (!schema) return;
    const parentArtifact = await this.pickArtifactParent(workspace.workspaceId);
    if (parentArtifact === undefined) return;
    await this.showArtifactAuthoring(workspace, schema.schemaId, parentArtifact, { attachAvailable: true, attachDefault: true });
  }

  private resourceInsideRoot(root: string, resourcePath: string): boolean {
    const relative = path.relative(path.resolve(root), path.resolve(resourcePath));
    return relative === '' || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith(`..${path.sep}`));
  }

  private async localWorkspaceForResource(resource: vscode.Uri): Promise<PackageWorkspaceChoice> {
    if (!resource || resource.scheme !== 'file') throw new Error('tiinex.authoring.file-resource-required');
    const choices = await this.localWorkspaceChoices();
    const matches = choices
      .filter((item) => this.resourceInsideRoot(item.root, resource.fsPath))
      .sort((a, b) => path.resolve(b.root).length - path.resolve(a.root).length);
    if (!matches.length) throw new Error('tiinex.authoring.resource-not-in-qualified-workspace');
    return matches[0];
  }

  private localOutgoingWorkspaceForChoice(choice: PackageWorkspaceChoice): OutgoingWorkspace | undefined {
    return this.outgoing?.workspaces.find((item) => item.workspaceId === choice.workspaceId && item.source === 'local' && sameRepositoryRoot(item.root, choice.root));
  }

  private workspaceFromLocalChoice(choice: PackageWorkspaceChoice): OutgoingWorkspace {
    return {
      workspaceId: choice.workspaceId,
      label: choice.workspaceId,
      root: choice.root,
      repository: choice.repository,
      ref: choice.ref,
      source: 'local',
      sourceKey: localOutgoingSourceKey(choice.workspaceId, choice.root, choice.workspaceTargetPath),
      sourceLabel: 'Local',
      workspaceTargetPath: choice.workspaceTargetPath,
      payloadIncluded: true,
      sourceQualification: 'qualified'
    };
  }

  private async revealOutgoingPanel(): Promise<void> {
    // Opening the container first makes Explorer-triggered Attach/Create feel continuous:
    // the operator lands directly on the Outgoing state they just changed.
    await vscode.commands.executeCommand('workbench.view.extension.tiinex');
    await vscode.commands.executeCommand('tiinex.outgoing.focus');
  }

  private async attachQualifiedHandoff(workspace: OutgoingWorkspace, artifactPath: string): Promise<void> {
    if (!this.outgoing) throw new Error('tiinex.authoring.outgoing-required');
    const root = await this.ensureOutgoingAuthoringRoot(workspace);
    const qualified = await qualifyExistingHandoff(this.extensionPath, root, workspace.workspaceId, artifactPath);
    const exactExisting = this.outgoingDraftForExactHandoff(workspace, qualified.path, qualified.markdown);
    if (exactExisting?.routeIncluded) {
      recordExtensionHostAcceptanceEvent('attach-idempotent-exact', {
        workspaceId: workspace.workspaceId,
        path: qualified.path,
        artifactSha256: exactExisting.artifactSha256
      });
      this.outgoingProvider.refresh();
      await this.updateUiContexts();
      await this.revealOutgoingPanel();
      if (!extensionHostAcceptanceEnabled()) void vscode.window.showInformationMessage('This exact Handoff is already attached to Outgoing.');
      return;
    }
    const participantSelection = await this.coreQualifiedOutgoingParticipants(workspace, qualified.path);
    if (!participantSelection) return;
    this.trackOutgoingHandoff(workspace, this.preparedFromQualifiedHandoff(qualified), path.join(root, ...normalizePath(qualified.path).split('/')), qualified.from, qualified.to, participantSelection.projection, 'existing', true, [], participantSelection.selections);
    this.outgoingProvider.refresh();
    await this.updateUiContexts();
    await this.revealOutgoingPanel();
  }

  private async attachHandoffFromWorkspace(workspaceId: string): Promise<void> {
    if (!this.outgoing || !workspaceId) return;
    const workspace = this.outgoing.workspaces.find((item) => item.workspaceId === workspaceId);
    if (!workspace) return;
    try {
      const root = await this.ensureOutgoingAuthoringRoot(workspace);
      const handoffs = await loadHandoffRouteChoicesForSource(this.extensionPath, { workspaceId: workspace.workspaceId, root });
      if (!handoffs.length) {
        await vscode.window.showInformationMessage(`No Core-qualified Handoff artifacts are available in ${workspace.workspaceId}.`);
        return;
      }
      const mode = await vscode.window.showQuickPick([
        { label: 'Leaves', description: 'Recommended', detail: 'Only current Core-projected Handoff lineage leaves in this Workspace.', value: 'leaves' as const },
        { label: 'Full lineage', description: 'All Core-qualified Handoff artifacts', detail: 'Browse the complete Core-projected Handoff lineage for this Workspace.', value: 'full' as const }
      ], {
        title: `Attach Handoff · ${workspace.workspaceId} Scope`,
        placeHolder: 'Choose the amount of Core-projected Handoff lineage to browse',
        canPickMany: false,
        ignoreFocusOut: true
      });
      if (!mode) return;
      const candidates = handoffs.filter((candidate) => mode.value === 'full' || candidate.leaf);
      if (!candidates.length) {
        await vscode.window.showInformationMessage(`No ${mode.value === 'leaves' ? 'leaf ' : ''}Core-qualified Handoff artifacts are available in ${workspace.workspaceId}.`);
        return;
      }
      const picked = await vscode.window.showQuickPick(candidates.map((handoff) => ({
        label: handoff.label || path.basename(handoff.path || ''),
        description: this.outgoingDraftForPath(workspace.workspaceId, handoff.path || '')?.routeIncluded ? 'attached' : 'handoff',
        detail: `${handoff.description} · ${normalizePath(handoff.path || '')}`,
        handoff
      })), {
        title: `Attach Handoff · ${workspace.workspaceId}`,
        placeHolder: `${mode.label}; Core-qualified Handoff artifacts only.`,
        canPickMany: false,
        ignoreFocusOut: true
      });
      if (!picked?.handoff.path) return;
      await this.attachQualifiedHandoff(workspace, picked.handoff.path);
    } catch (error) {
      await vscode.window.showErrorMessage(`Tiinex Attach Handoff blocked: ${shortMessage(error)}`);
    }
  }

  private async attachOutgoingHandoffNode(node?: OperatorNode): Promise<void> {
    if (!this.outgoing || !node?.data.workspaceId || node.data.artifact?.schemaId !== 'tiinex.handoff.v1') return;
    try {
      let workspace: OutgoingWorkspace | undefined;
      if (node.data.section === 'outgoing') {
        workspace = this.outgoing.workspaces.find((item) => item.workspaceId === node.data.workspaceId);
      } else {
        const packagePath = String(node.data.packagePath || '').trim();
        workspace = this.outgoing.workspaces.find((item) =>
          item.workspaceId === node.data.workspaceId && item.source === 'incoming' && Boolean(packagePath) && Boolean(item.packagePath) && path.resolve(item.packagePath!) === path.resolve(packagePath)
        );
        const direct = node.data.section === 'incoming' ? this.standaloneIncoming.get(packagePath) : undefined;
        if (!workspace && direct) workspace = this.localOutgoingWorkspaceForChoice(direct.choice);
        if (!workspace) {
          const local = await this.localLeafContext(node.data.workspaceId);
          const localArtifact = local?.byPath.get(normalizePath(node.data.artifact.path));
          const exactLocalLeaf = Boolean(localArtifact && local?.leaves.has(normalizePath(node.data.artifact.path)) && localArtifact.markdown === node.data.artifact.markdown);
          if (local && exactLocalLeaf) workspace = this.localOutgoingWorkspaceForChoice(local.choice);
        }
        if (!workspace && node.data.section === 'incoming' && packagePath) {
          const accepted = await vscode.window.showInformationMessage('This Handoff Workspace is not selected in Outgoing. Select its source now?', 'Select Outgoing Workspaces', 'Cancel');
          if (accepted !== 'Select Outgoing Workspaces') return;
          if (!await this.selectOutgoingWorkspaces({ kind: 'incoming', packagePath })) return;
          workspace = direct ? this.localOutgoingWorkspaceForChoice(direct.choice) : this.outgoing?.workspaces.find((item) => item.workspaceId === node.data.workspaceId && item.source === 'incoming' && Boolean(item.packagePath) && path.resolve(item.packagePath!) === path.resolve(packagePath));
        }
      }
      if (!workspace) {
        await vscode.window.showInformationMessage('Tiinex: select a matching Local or Incoming Workspace source in Outgoing before attaching this Handoff.');
        return;
      }
      await this.attachQualifiedHandoff(workspace, node.data.artifact.path);
    } catch (error) {
      recordExtensionHostAcceptanceEvent('attach-rejected', { message: shortMessage(error), workspaceId: String(node?.data.workspaceId || ''), path: String(node?.data.artifact?.path || '') });
      if (!extensionHostAcceptanceEnabled()) await vscode.window.showErrorMessage(`Tiinex Attach blocked: ${shortMessage(error)}`);
    }
  }

  private async detachOutgoingHandoffNode(node?: OperatorNode): Promise<void> {
    if (!this.outgoing || !node?.data.workspaceId || !node.data.artifact) return;
    const tracked = this.outgoingDraftForPath(node.data.workspaceId, node.data.artifact.path);
    if (!tracked?.routeIncluded) return;
    tracked.routeIncluded = false;
    this.invalidateOutgoingDerivedState();
    this.outgoingProvider.refresh();
    await this.updateUiContexts();
  }


  private async removeOutgoingHandoffPointer(node?: OperatorNode): Promise<void> {
    if (!this.outgoing || !node?.data.draftId) return;
    const tracked = this.outgoing.drafts.find((item) => item.id === node.data.draftId);
    if (!tracked?.routeIncluded) return;
    tracked.routeIncluded = false;
    tracked.participants = [];
    tracked.participantSelections = [];
    this.invalidateOutgoingDerivedState();
    this.outgoingProvider.refresh();
    await this.updateUiContexts();
  }

  private async attachHandoffFromExplorer(resource?: vscode.Uri): Promise<void> {
    if (!resource || resource.scheme !== 'file') return;
    try {
      // Qualify the selected artifact before offering any Outgoing mutation.
      // A Topic/Task/etc. must never cause the operator to create/select an
      // Outgoing carrier only to discover afterwards that it was not a Handoff.
      const choice = await this.localWorkspaceForResource(resource);
      const relative = normalizePath(path.relative(choice.root, resource.fsPath));
      if (!relative || relative.startsWith('../')) throw new Error('tiinex.authoring.artifact-path-outside-workspace');
      await qualifyExistingHandoff(this.extensionPath, choice.root, choice.workspaceId, relative);

      if (!this.outgoing) {
        const action = await vscode.window.showInformationMessage(
          'No Outgoing carrier is open. Create one and continue attaching this Handoff?',
          'Create Outgoing',
          'Cancel'
        );
        if (action !== 'Create Outgoing') return;
        await this.newOutgoing();
        if (!this.outgoing) return;
      }

      let workspace = this.localOutgoingWorkspaceForChoice(choice);
      if (!workspace) {
        const accepted = await vscode.window.showInformationMessage(
          `${choice.workspaceId} is not using this Local source in Outgoing. Select it before attaching the Handoff?`,
          'Select Outgoing Workspaces',
          'Cancel'
        );
        if (accepted !== 'Select Outgoing Workspaces') return;
        await this.selectOutgoingWorkspaces({ kind: 'local' });
        workspace = this.localOutgoingWorkspaceForChoice(choice);
        if (!workspace) throw new Error('tiinex.authoring.outgoing-local-source-required: Local Workspace source was not selected');
      }
      await this.attachQualifiedHandoff(workspace, relative);
    } catch (error) {
      const message = shortMessage(error);
      if (message.includes('handoff-unqualified')) await vscode.window.showWarningMessage('Tiinex: selected artifact is not a qualified Handoff. Only tiinex.handoff.v1 artifacts can be attached to Outgoing as routes.');
      else await vscode.window.showErrorMessage(`Tiinex Attach Handoff blocked: ${message}`);
    }
  }

  private async previewDraft(draftId: string): Promise<void> {
    const item = this.outgoing?.drafts.find((draft) => draft.id === draftId);
    if (!item) return;
    if (item.writtenPath) {
      await vscode.commands.executeCommand('markdown.showPreview', vscode.Uri.file(item.writtenPath));
      return;
    }
    await this.openVirtualMarkdown(`outgoing/${item.draft.workspaceId}/${item.draft.path}`, item.draft.markdown);
  }

  private async writeDraft(draftId: string): Promise<void> {
    const item = this.outgoing?.drafts.find((draft) => draft.id === draftId);
    if (!item || item.writtenPath) return;
    try {
      item.writtenPath = await writePreparedArtifactDraft(this.extensionPath, item.draft);
      this.outgoingProvider.refresh();
      await this.updateUiContexts();
      await vscode.commands.executeCommand('markdown.showPreview', vscode.Uri.file(item.writtenPath));
    } catch (error) {
      await vscode.window.showErrorMessage(`Tiinex Handoff write blocked: ${shortMessage(error)}`);
    }
  }

  private setDraftRoute(draftId: string, included: boolean): void {
    const item = this.outgoing?.drafts.find((draft) => draft.id === draftId);
    if (!item?.writtenPath) return;
    item.routeIncluded = included;
    this.invalidateOutgoingDerivedState();
    this.outgoingProvider.refresh();
    void this.updateUiContexts();
  }

  private async copyOutgoingTransportText(node?: OperatorNode): Promise<void> {
    if (!this.outgoing) return;
    const draft = node?.data.draftId
      ? this.outgoing.drafts.find((item) => item.id === node.data.draftId)
      : node?.data.artifact && node.data.workspaceId
        ? this.outgoingDraftForPath(node.data.workspaceId, node.data.artifact.path)
        : undefined;
    if (!draft?.routeIncluded) {
      await vscode.window.showInformationMessage('Attach this Handoff to Outgoing before copying transport text.');
      return;
    }
    const routeId = routeChoiceKeyForHandoff(draft.draft.workspaceId, draft.draft.path);
    const routing = this.outgoing.lastBuilt?.routes.find((item) => item.routeId === routeId);
    if (!routing?.text) {
      await vscode.window.showInformationMessage('Pack Outgoing first. Exact transport text is copied from shared Tiinex Tooling after package manufacture.');
      return;
    }
    await vscode.env.clipboard.writeText(routing.text);
    await vscode.window.showInformationMessage(`Copied Handoff transport text for ${draft.draft.title}.`);
  }


  private async refreshDiscoveryAfterPack(outputPath: string): Promise<void> {
    const discovery = this.discoveryFolder();
    if (!discovery || path.resolve(path.dirname(outputPath)) !== path.resolve(discovery)) return;
    const resolved = path.resolve(outputPath);
    this.carrierCache.delete(resolved);
    this.discoverySuppressedPaths.add(resolved);
    this.discovered = this.discovered.filter((item) => path.resolve(item.path) !== resolved);
    this.discoveryProvider.refresh();
    await this.updateUiContexts();
  }

  private async confirmPartialEndpointPackaging(routes: OutgoingDraft[]): Promise<boolean> {
    const unresolved: Array<{ path: string; field: 'From' | 'To'; label: string; kind: string }> = [];
    for (const route of routes) {
      for (const field of ['From', 'To'] as const) {
        const label = handoffLineValue(route.draft.markdown, field);
        const kind = handoffLineValue(route.draft.markdown, `${field} Kind`);
        const reference = handoffReferenceValue(route.draft.markdown, `${field} Reference`);
        const party = field.toLowerCase() as 'from' | 'to';
        const explicitRole = route.endpointRoles.find((item) => item.party === party && item.label === label && item.workspaceId && item.path && item.reference);
        const packageLocalRoleClosure = kind.toLowerCase() === 'role' && Boolean(explicitRole);
        if ((!reference || kind.toLowerCase() === 'unknown') && !packageLocalRoleClosure) unresolved.push({ path: route.draft.path, field, label, kind });
      }
    }
    if (!unresolved.length) return true;
    const summary = unresolved.slice(0, 4).map((item) => `${item.field} ${item.label || '(unlabeled)'} in ${item.path}`).join('\n');
    recordExtensionHostAcceptanceEvent('pack-unresolved-endpoints', { count: unresolved.length, items: unresolved });
    if (extensionHostAcceptanceEnabled()) return true;
    const choice = await vscode.window.showWarningMessage(
      `${unresolved.length} Handoff endpoint binding${unresolved.length === 1 ? ' is' : 's are'} label-only or unresolved.

${summary}${unresolved.length > 4 ? `
… and ${unresolved.length - 4} more` : ''}

The Handoff can remain schema-valid, but Core can materialize semantic endpoint pointers only from an exact qualified Reference or an explicitly bound package-local Role artifact. Pack the partial carrier anyway?`,
      { modal: true },
      'Pack Partial'
    );
    return choice === 'Pack Partial';
  }

  private async packageOutgoing(): Promise<void> {
    if (!this.outgoing) return;
    const sourceQualification = await this.requalifyOutgoingWorkspaceSources();
    this.outgoingProvider.refresh();
    await this.updateUiContexts();
    if (!sourceQualification.ready) {
      await vscode.window.showErrorMessage(`Tiinex Pack blocked: selected Local Workspace source no longer qualifies: ${sourceQualification.invalidWorkspaceIds.join(', ')}. Repair or reselect Outgoing Workspaces, then Refresh.`);
      return;
    }
    if (!await this.validateOutgoingPayloadPlanForPackaging()) return;
    const routes = this.outgoing.drafts.filter((item) => item.writtenPath && item.routeIncluded);
    if (routes.length && !await this.confirmPartialEndpointPackaging(routes)) return;
    const workspaceIds = this.outgoing.workspaces.map((item) => item.workspaceId);

    if (!routes.length) {
      // Packing Workspace state is valid without Handoff routing semantics. This is
      // intentionally independent from whether the Outgoing context originated from
      // Incoming: shared Tooling manufactures a pointerless Workspace carrier and the
      // host does not invent a Handoff merely to preserve transport continuity.
      const outputDirectory = this.outgoingFolder() || await this.selectOutgoingFolder(this.discoveryFolder() || undefined, false);
      if (!outputDirectory) return;
      if (!await this.ensureRootOutgoingAllocation(outputDirectory)) return;
      this.setOutgoingLoading(true);
      try {
        const built = await vscode.window.withProgress(
          { location: vscode.ProgressLocation.Notification, title: 'Tiinex packing Workspace carrier', cancellable: false },
          async (progress) => {
            const heartbeat = progressHeartbeat(progress);
            try {
              heartbeat.report('Qualifying selected Workspace sources…');
              const { workspaceSourceOverrides, incomingWorkspaceSources } = await this.qualifiedOutgoingWorkspaceSources();
              const parentDimension = this.incomingCarrierDimension();
              const expectedCarrierDimension = this.outgoing?.packageMajorReason
                ? carrierMajorDimensionFromLabel(this.outgoing.name)
                : this.outgoing?.packageParentPath
                  ? (parentDimension && this.outgoing.packageParentOrdinal > 0 ? `${parentDimension}-${this.outgoing.packageParentOrdinal}` : '')
                  : '001';
              return await buildHandoffPackageFromForm(this.extensionPath, {
                routeId: routeChoiceKey({ pointerless: true }),
                workspaceIds,
                carrierPrefix: this.outgoing?.carrierPrefix || rootOutgoingPrefix(this.outgoing?.name || ''),
                packageParentPath: this.outgoing?.packageParentPath || '',
                packageMajorReason: this.outgoing?.packageMajorReason || '',
                incomingWorkspaceSources,
                workspaceSourceOverrides,
                outputDirectory,
                expectedCarrierDimension,
                expectedCarrierFilename: this.outgoingProjectedBaseFilename(),
                reviewWorkspaceCarrier: this.standaloneArchiveReview(),
                reportProgress: (message) => heartbeat.report(message)
              });
            } finally { heartbeat.dispose(); }
          }
        );
        this.outgoing.lastBuilt = { outputPath: built.outputPath, routes: built.routeRoutingTexts };
        this.outgoingProvider.refresh();
        let transportWarning = '';
        await vscode.window.withProgress(
          { location: vscode.ProgressLocation.Notification, title: 'Tiinex finishing Workspace carrier', cancellable: false },
          async (progress) => {
            progress.report({ message: 'Refreshing packaged carrier discovery…' });
            await this.refreshDiscoveryAfterPack(built.outputPath);
            progress.report({ message: 'Queueing finished carrier for Transport…' });
            try { await this.queueTransportPackage(built.outputPath, '', true); } catch (error) { transportWarning = shortMessage(error); }
          }
        );
        this.closeOutgoing();
        await this.showPreparedTransportTab(built.outputPath, 'unknown');
        if (transportWarning) await vscode.window.showWarningMessage(`Tiinex carrier was packed successfully, but Transport qualification needs attention: ${transportWarning}`);
      } catch (error) {
        await vscode.window.showErrorMessage(`Tiinex Outgoing package blocked: ${/workspace\.(?:sibling-dimension-invalid|archive-coordinate-mismatch)/i.test(String(error)) ? presentOperatorError(error).summary : shortMessage(error)}`, 'Select Workspaces', 'Open Workspace', 'Show Details').then(async (choice: string | undefined) => {
          if (choice === 'Select Workspaces') await this.selectOutgoingWorkspaces();
          else if (choice === 'Open Workspace') await this.openOutgoingWorkspaceArtifactForRepair();
          else if (choice === 'Show Details') await vscode.window.showErrorMessage(String(error instanceof Error ? error.stack || error.message : error), { modal: true });
        });
      } finally {
        this.setOutgoingLoading(false);
      }
      return;
    }

    // Multi-Handoff routes are peer routes. Core still needs one mechanical route
    // argument to enter the shared projection, but the host must not ask the user
    // to declare a semantic "primary" route. Preserve attachment order only as
    // the deterministic mechanical anchor; Core owns route allocation for all routes.
    const mechanicalAnchor = routes[0];
    const outputDirectory = this.outgoingFolder() || await this.selectOutgoingFolder(this.discoveryFolder() || undefined, false);
    if (!outputDirectory) return;
    if (!await this.ensureRootOutgoingAllocation(outputDirectory)) return;
    this.setOutgoingLoading(true);
    try {
      const built = await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: 'Tiinex packing Handoff carrier', cancellable: false },
        async (progress) => {
          const heartbeat = progressHeartbeat(progress);
          try {
            heartbeat.report('Qualifying selected Workspace sources…');
            const { workspaceSourceOverrides, incomingWorkspaceSources } = await this.qualifiedOutgoingWorkspaceSources();
            const discoveryWorkspaceSourceOverrides = await this.qualifiedOpenWorkspaceSourceOverrides();
            return await buildHandoffPackageFromForm(this.extensionPath, {
              routeId: routeChoiceKeyForHandoff(mechanicalAnchor.draft.workspaceId, mechanicalAnchor.draft.path),
              routeInputs: routes.map((item) => ({ routeId: routeChoiceKeyForHandoff(item.draft.workspaceId, item.draft.path), participantRoles: item.participantSelections, endpointRoles: item.endpointRoles })),
              workspaceIds,
              carrierPrefix: this.outgoing?.carrierPrefix || rootOutgoingPrefix(this.outgoing?.name || ''),
              packageParentPath: this.outgoing?.packageParentPath || '',
              packageParentRoutePointer: this.outgoing?.packageParentRoutePointer || '',
              packageParentRouteId: this.outgoing?.packageParentRouteId || '',
              packageConsolidation: this.outgoing?.packageConsolidation === true,
              packageMajorReason: this.outgoing?.packageMajorReason || '',
              incomingWorkspaceSources,
              workspaceSourceOverrides,
              discoveryWorkspaceSourceOverrides,
              outputDirectory,
              expectedCarrierFilename: this.outgoingProjectedBaseFilename(mechanicalAnchor),
              reviewWorkspaceCarrier: this.standaloneArchiveReview(),
              reportProgress: (message) => { heartbeat.report(message); recordExtensionHostAcceptanceEvent('pack-progress', { message }); }
            });
          } finally { heartbeat.dispose(); }
        }
      );
      this.outgoing.lastBuilt = { outputPath: built.outputPath, routes: built.routeRoutingTexts };
      this.outgoingProvider.refresh();
      let transportWarning = '';
      await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: 'Tiinex finishing Handoff carrier', cancellable: false },
        async (progress) => {
          progress.report({ message: 'Refreshing packaged carrier discovery…' });
          await this.refreshDiscoveryAfterPack(built.outputPath);
          progress.report({ message: 'Queueing finished carrier for Transport…' });
          transportWarning = await this.queueBuiltTransportPackage(built.outputPath, true);
        }
      );
      this.closeOutgoing();
      await this.showPreparedTransportTab(built.outputPath, built.autoCopiedTransportText ? 'copied' : 'not-copied');
      if (transportWarning) await vscode.window.showWarningMessage(`Tiinex carrier was packed successfully, but Transport qualification needs attention: ${transportWarning}`);
    } catch (error) {
      recordExtensionHostAcceptanceEvent('pack-blocked', { message: shortMessage(error) });
      if (!extensionHostAcceptanceEnabled()) {
        await vscode.window.showErrorMessage(`Tiinex Outgoing package blocked: ${/workspace\.(?:sibling-dimension-invalid|archive-coordinate-mismatch)/i.test(String(error)) ? presentOperatorError(error).summary : shortMessage(error)}`, 'Select Workspaces', 'Show Details').then(async (choice: string | undefined) => {
          if (choice === 'Select Workspaces') await this.selectOutgoingWorkspaces();
          else if (choice === 'Show Details') await vscode.window.showErrorMessage(String(error instanceof Error ? error.stack || error.message : error), { modal: true });
        });
      }
    } finally {
      this.setOutgoingLoading(false);
    }
  }

  private async openOutgoingWorkspaceArtifactForRepair(): Promise<void> {
    if (!this.outgoing) return;
    for (const workspace of this.outgoing.workspaces) {
      if (workspace.source !== 'local' || !workspace.root || !workspace.workspaceId) continue;
      const qualified = await qualifyLocalWorkspaceChoice(this.extensionPath, workspace.root, workspace.workspaceId);
      if (!qualified?.workspaceTargetPath) continue;
      const target = safeTarget(workspace.root, qualified.workspaceTargetPath);
      const document = await vscode.workspace.openTextDocument(vscode.Uri.file(target));
      await vscode.window.showTextDocument(document, { preview: false });
      await vscode.window.showInformationMessage('Tiinex opened the blocked Workspace artifact. Use Quick Fix on the reported schema/integrity diagnostic, save, then Pack again.');
      return;
    }
    await vscode.window.showWarningMessage('Tiinex could not resolve a unique local Workspace artifact for repair. Refresh the Outgoing Workspace selection and retry.');
  }

  private async pickOperatorParty(): Promise<void> {
    if (this.operatorPartyOpening) return;
    this.operatorPartyOpening = true;
    try {
      const selected = await pickOperatorParty(this.extensionPath, () => this.localWorkspaceChoices());
      if (!selected) return;
      const label = selected.state === 'none' ? 'None' : selected.state === 'unresolved' ? 'Unresolved' : `${selected.displayName} · ${selected.kind}`;
      await vscode.window.showInformationMessage(`Tiinex Operator Party: ${label}`);
      await this.updateUiContexts();
    } finally { this.operatorPartyOpening = false; }
  }

  private shouldAutoClearDiscovery(): boolean {
    return String(this.config().get('discovery.autoClearDiscovery', 'no') || '').trim().toLowerCase() === 'yes';
  }

  private async closeDiscovery(packagePath: string): Promise<void> {
    const resolved = String(packagePath || '').trim() ? path.resolve(packagePath) : '';
    if (!resolved) return;
    this.discoverySuppressedPaths.add(resolved);
    this.carrierCache.delete(resolved);
    this.discovered = this.discovered.filter((item) => path.resolve(item.path) !== resolved);
    this.discoveryProvider.refresh();
    await this.updateUiContexts();
  }

  private async clearDiscovery(): Promise<void> {
    this.discoveryCutoffMs = Date.now();
    this.discoveryStartupLatestIdentity = '';
    this.discovered = [];
    this.discoveryProvider.refresh();
    await this.updateUiContexts();
  }

  private async endpointCatalog(authoringWorkspace: OutgoingWorkspace): Promise<Array<{ label: string; authoringLabel: string; kind: 'role' | 'party' | 'unknown'; reference: string; workspaceId: string; path: string; schemaId: string }>> {
    const catalog = await this.outgoingPartyCatalog(true, { workspaceId: authoringWorkspace.workspaceId, root: authoringWorkspace.stagedRoot || authoringWorkspace.root });
    return catalog.endpointCandidates
      .filter((item) => item.qualification === 'qualified-exact' && item.reference)
      .map((item) => ({
        label: item.label,
        authoringLabel: item.authoringLabel || item.label,
        kind: item.kind,
        reference: String(item.reference || ''),
        workspaceId: item.workspaceId,
        path: item.artifactPath,
        schemaId: item.schemaId
      }));
  }

  private async pickEndpoint(title: string, catalog: Array<{ label: string; authoringLabel: string; kind: 'role' | 'party' | 'unknown'; reference: string; workspaceId: string; path: string; schemaId: string }>, preferred = ''): Promise<{ label: string; authoringLabel: string; kind: 'role' | 'party' | 'unknown'; reference: string; workspaceId: string; path: string; schemaId: string } | null> {
    const preferredKey = preferred.trim().toLocaleLowerCase();
    const workspaces = this.outgoing?.workspaces.map(item => ({ workspaceId: item.workspaceId, title: item.label })) || [];
    const items: Array<vscode.QuickPickItem & { item: typeof catalog[number] | null }> = [];
    for (const group of groupPartyReferenceCandidates(catalog, workspaces)) {
      items.push({ label: group.label, kind: vscode.QuickPickItemKind.Separator, item: null });
      for (const presented of group.items) items.push({
        label: presented.label,
        description: presented.description,
        detail: String(presented.candidate.authoringLabel || presented.candidate.label).trim().toLocaleLowerCase() === preferredKey ? `Suggested: ${preferred}` : undefined,
        item: presented.candidate
      });
    }
    items.push({ label: 'Manual / unrepresented', description: 'Use a text label without claiming a Role/Identity artifact reference.', item: null });
    const selected = await vscode.window.showQuickPick(items, { title, placeHolder: preferred ? `Suggested: ${preferred}` : `Select ${title}`, ignoreFocusOut: true });
    if (!selected) return null;
    if (selected.item) return selected.item;
    const label = await vscode.window.showInputBox({ title: `${title} label`, prompt: 'Label only; no Role/Identity authority is inferred.', value: preferred || '', ignoreFocusOut: true });
    if (!label?.trim()) return null;
    return { label: label.trim(), authoringLabel: label.trim(), kind: 'unknown', reference: '', workspaceId: '', path: '', schemaId: '' };
  }

  private defaultIncomingReturnRole(workspaceId: string): string {
    const incoming = this.incomingState(this.outgoing?.packageParentPath || '') || (this.outgoing?.packageParentPath ? this.outgoingRetainedCarriers.get(path.resolve(this.outgoing.packageParentPath)) : undefined);
    if (!this.outgoing?.packageParentPath || !incoming) return '';
    const routes = qualifiedRoutes(incoming.orientation);
    const local = routes.filter((route) => route.workspaceId === workspaceId);
    if (local.length === 1) return local[0].from;
    return routes.length === 1 ? routes[0].from : '';
  }

  private defaultIncomingParent(workspaceId: string): { path: string; markdown: string } | null {
    const incoming = this.incomingState(this.outgoing?.packageParentPath || '') || (this.outgoing?.packageParentPath ? this.outgoingRetainedCarriers.get(path.resolve(this.outgoing.packageParentPath)) : undefined);
    if (!this.outgoing?.packageParentPath || !incoming) return null;
    const routes = qualifiedRoutes(incoming.orientation).filter((route) => route.workspaceId === workspaceId);
    if (routes.length !== 1) return null;
    const workspace = incoming.index.workspaces.find((item) => item.workspaceId === workspaceId);
    const artifact = workspace?.artifacts.find((item) => normalizePath(item.path) === normalizePath(routes[0].workspaceRelativeHandoffPath));
    return artifact ? { path: artifact.path, markdown: artifact.markdown } : null;
  }

  private async carrier(packagePath: string, qualifyIdentity = true): Promise<IndexedCarrierPackage> {
    const resolved = path.resolve(packagePath);
    const existing = this.carrierCache.get(resolved);
    if (existing) {
      try {
        const current = await stat(resolved);
        if (current.isFile() && current.mtimeMs === existing.mtimeMs && current.size === existing.bytes && (!qualifyIdentity || existing.workspaceIdentityQualified)) return existing;
      } catch { /* re-index below so the canonical error is surfaced */ }
    }
    let indexed = await indexCarrierPackage(resolved);
    if (qualifyIdentity) {
      const runtime = await prepareHostCoreRuntime(this.extensionPath, (vscode.workspace.workspaceFolders || []).map(folder => folder.uri.fsPath), nodeExecutable());
      try {
        const orientation = await orientPackage(runtime, resolved);
        indexed = await bindQualifiedCarrierWorkspaces(indexed, orientation.workspaces || []);
      } finally { await runtime.dispose(); }
    }
    this.carrierCache.set(resolved, indexed);
    return indexed;
  }

  private async packageDeltaView(index: IndexedCarrierPackage): Promise<PackageDeltaView> {
    const localRoots = (vscode.workspace.workspaceFolders || []).map((item: vscode.WorkspaceFolder) => path.resolve(item.uri.fsPath)).sort();
    const key = `${path.resolve(index.packagePath)}\u0000${index.mtimeMs}\u0000${index.bytes}\u0000${localRoots.join('\u0001')}`;
    const cached = this.deltaCache.get(key);
    if (cached) return cached;
    const projected = (async (): Promise<PackageDeltaView> => {
      // Do not turn a host-runtime qualification failure into seventeen
      // innocent-looking "unavailable" Workspace deltas. The tree must use
      // the same composed runtime as Replace/Initialize and surface a real
      // runtime blocker if that shared boundary cannot qualify.
      const runtime = await prepareHostCoreRuntime(this.extensionPath, localRoots, nodeExecutable());
      try {
        const local = await loadIncomingLocalWorkspaceChoices(this.extensionPath, runtime);
        const localById = new Map(local.map((item) => [item.workspaceId, item]));
        const bindings = index.workspaces.flatMap(workspace => {
          const match=localById.get(workspace.workspaceId);
          return match ? [{workspaceId:workspace.workspaceId,root:match.root}] : [];
        });
        const comparisons=await compareIncomingWorkspaceToLocalBatch(runtime,index.packagePath,bindings);
        const entries = index.workspaces.map((workspace): [string, WorkspaceDeltaView] => {
          if (!localById.has(workspace.workspaceId)) return [workspace.workspaceId, { state: 'local-missing', added: 0, modified: 0, removed: 0, incomingPaths: new Set<string>() }];
          const item=comparisons.get(workspace.workspaceId);
          const delta=completeWorkspaceDelta(item ?? undefined);
          if (!delta) return [workspace.workspaceId, { state: 'unavailable', added: 0, modified: 0, removed: 0, incomingPaths: new Set<string>() }];
          const pathOf = (value: string | {path:string}): string => normalizePath(typeof value === 'string' ? value : value.path);
          const incomingPaths = new Set([...(delta.added || []).map(pathOf),...(delta.byteChanged || []).map(pathOf)]);
          return [workspace.workspaceId, {
            state: item!.state === 'exact' ? 'exact' : 'changed',
            added: delta.counts!.added!,
            modified: delta.counts!.byteChanged!,
            removed: delta.counts!.removed!,
            incomingPaths
          }];
        });
        return { workspaces: new Map(entries) };
      } finally { await runtime.dispose(); }
    })();
    this.deltaCache.set(key, projected);
    return projected;
  }

  private deltaDescription(delta: WorkspaceDeltaView): string {
    if (delta.state === 'local-missing') return 'not open locally';
    if (delta.state === 'unavailable') return 'delta unavailable';
    return `+${delta.added}  ~${delta.modified}  -${delta.removed}`;
  }

  private async deltaPackageProjection(section: 'discovery' | 'incoming', index: IndexedCarrierPackage): Promise<OperatorNode[]> {
    const view = await vscode.window.withProgress(
      { location: { viewId: `tiinex.${section}` }, title: 'Comparing with local…', cancellable: false },
      () => this.packageDeltaView(index)
    );
    const visible = index.workspaces.filter((workspace) => view.workspaces.get(workspace.workspaceId)?.state !== 'exact');
    if (!visible.length) return [messageNode(section, 'No Workspace delta against open local repositories')];
    if (this.projection(section) === 'logical') {
      return visible.map((workspace) => this.workspaceNode(
        section, workspace.workspaceId, workspace.label, true,
        this.deltaDescription(view.workspaces.get(workspace.workspaceId)!), index.packagePath
      ));
    }
    return visible.map((workspace) => {
      const delta = view.workspaces.get(workspace.workspaceId)!;
      const applied = section === 'incoming' && this.incomingState(index.packagePath)?.appliedWorkspaceIds.has(workspace.workspaceId);
      const node = new OperatorNode({
        kind: 'workspaceArchive', section, id: `${section}:delta-workspace-archive:${index.packagePath}:${workspace.workspaceId}`,
        label: workspace.archivePath ? path.posix.basename(workspace.archivePath) : workspace.label,
        description: applied ? `applied · ${this.deltaDescription(delta)}` : this.deltaDescription(delta),
        tooltip: `${workspace.label}\n${this.deltaDescription(delta)}`,
        packagePath: index.packagePath, workspaceId: workspace.workspaceId,
        contextValue: applied ? 'tiinex.incomingWorkspaceArchiveApplied' : `tiinex.${section}WorkspaceArchive`,
        collapsible: workspace.artifacts.length ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None
      });
      if (applied) node.iconPath = new vscode.ThemeIcon('pass-filled', new vscode.ThemeColor('testing.iconPassed'));
      return node;
    });
  }

  private async filterDeltaArtifacts(section: 'discovery' | 'incoming', index: IndexedCarrierPackage, workspaceId: string, artifacts: IndexedArtifact[]): Promise<IndexedArtifact[]> {
    if (!this.delta(section) || !workspaceId) return artifacts;
    const delta = (await this.packageDeltaView(index)).workspaces.get(workspaceId);
    if (!delta || delta.state === 'local-missing' || delta.state === 'unavailable') return artifacts;
    if (delta.state === 'exact') return [];
    return artifacts.filter((artifact) => delta.incomingPaths.has(normalizePath(artifact.path)));
  }

  private async packageProjection(section: OperatorSection, index: IndexedCarrierPackage): Promise<OperatorNode[]> {
    const incomingDelta = section === 'incoming' ? await this.packageDeltaView(index) : undefined;
    if (this.projection(section) === 'logical') {
      // Logical is deliberately package-simple: one row per carried Workspace.
      // Carrier control artifacts remain truthful in Files; expanding a Workspace
      // exposes Lineage / Handoffs / Files without inventing carrier-wide buckets.
      return index.workspaces.map((workspace) => this.workspaceNode(section, workspace.workspaceId, workspace.label, true, '', index.packagePath, incomingDelta?.workspaces.get(workspace.workspaceId)));
    }
    return this.outerCarrierFileChildren(section, index, '', incomingDelta);
  }

  private outerCarrierFileChildren(section: OperatorSection, index: IndexedCarrierPackage, prefix: string, incomingDelta?: PackageDeltaView): OperatorNode[] {
    const normalizedPrefix = normalizePath(prefix);
    const artifacts = artifactsForLineageMode(index.carrierArtifacts, this.lineage(section));
    const represented = new Set<string>();
    const entries: Array<{ path: string; artifact?: IndexedArtifact; workspaceId?: string; label?: string; raw?: IndexedWorkspaceFile }> = [
      ...artifacts.map((artifact) => ({ path: normalizePath(artifact.path), artifact })),
      ...index.workspaces.filter((workspace) => workspace.archivePath).map((workspace) => ({ path: normalizePath(workspace.archivePath), workspaceId: workspace.workspaceId, label: workspace.label }))
    ];
    for (const entry of entries) represented.add(entry.path);
    for (const file of index.carrierFiles) {
      const filePath = normalizePath(file.path);
      if (!filePath || file.directory || represented.has(filePath)) continue;
      entries.push({ path: filePath, raw: file });
    }
    const directories = new Set<string>();
    const direct: typeof entries = [];
    for (const entry of entries) {
      if (normalizedPrefix && !entry.path.startsWith(`${normalizedPrefix}/`)) continue;
      const remainder = normalizedPrefix ? entry.path.slice(normalizedPrefix.length + 1) : entry.path;
      const slash = remainder.indexOf('/');
      if (slash < 0) direct.push(entry);
      else directories.add(remainder.slice(0, slash));
    }
    const nodes = [...directories].sort((a, b) => a.localeCompare(b)).map((name) => {
      const next = normalizedPrefix ? `${normalizedPrefix}/${name}` : name;
      return new OperatorNode({
        kind: 'directory', section, id: `${section}:outer-dir:${index.packagePath}:${next}`, label: name,
        pathPrefix: `outer:${next}`, packagePath: index.packagePath, contextValue: `tiinex.${section}Directory`,
        collapsible: vscode.TreeItemCollapsibleState.Collapsed
      });
    });
    for (const entry of direct.sort((a, b) => a.path.localeCompare(b.path))) {
      if (entry.artifact) {
        const node = fileArtifactNode(section, entry.artifact, index.packagePath);
        node.data.packagePath = index.packagePath;
        nodes.push(node);
        continue;
      }
      if (entry.raw) {
        const raw = projectedCarrierFileNode(section, path.posix.basename(entry.path), /bootstrap\.zip$/i.test(entry.path) ? 'bootstrap' : formatBytes(entry.raw.bytes));
        raw.data.id = `${section}:outer-file:${index.packagePath}:${entry.path}`;
        raw.id = raw.data.id;
        raw.data.packagePath = index.packagePath;
        raw.data.tooltip = entry.path;
        raw.tooltip = entry.path;
        nodes.push(raw);
        continue;
      }
      const workspace = index.workspaces.find((item) => item.workspaceId === entry.workspaceId);
      const archiveNode = new OperatorNode({
        kind: 'workspaceArchive', section, id: `${section}:workspace-archive:${index.packagePath}:${entry.path}`,
        label: path.posix.basename(entry.path), description: workspace?.label || entry.workspaceId || '', tooltip: entry.path,
        packagePath: index.packagePath, workspaceId: entry.workspaceId, contextValue: `tiinex.${section}WorkspaceArchive`,
        collapsible: workspace?.artifacts.length ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None
      });
      if (section === 'incoming' && entry.workspaceId && this.incomingState(index.packagePath)?.appliedWorkspaceIds.has(entry.workspaceId)) {
        archiveNode.description = `applied · ${workspace?.label || entry.workspaceId}`;
        archiveNode.contextValue = 'tiinex.incomingWorkspaceArchiveApplied';
        archiveNode.data.contextValue = 'tiinex.incomingWorkspaceArchiveApplied';
        archiveNode.iconPath = new vscode.ThemeIcon('pass-filled', new vscode.ThemeColor('testing.iconPassed'));
      } else if (section === 'incoming' && entry.workspaceId && incomingDelta?.workspaces.get(entry.workspaceId)?.state === 'exact') {
        archiveNode.description = `qualified match · ${workspace?.label || entry.workspaceId}`;
        archiveNode.contextValue = 'tiinex.incomingWorkspaceArchiveExact';
        archiveNode.data.contextValue = 'tiinex.incomingWorkspaceArchiveExact';
        archiveNode.iconPath = new vscode.ThemeIcon('pass-filled', new vscode.ThemeColor('testing.iconPassed'));
      }
      nodes.push(archiveNode);
    }
    return nodes;
  }

  private workspaceNode(section: OperatorSection, workspaceId: string, label: string, hasSource: boolean, description = '', packagePath = '', delta?: WorkspaceDeltaView): OperatorNode {
    let contextValue = `tiinex.${section}Workspace`;
    let applied = false;
    let exact = false;
    if (section === 'incoming') {
      applied = Boolean(this.incomingState(packagePath)?.appliedWorkspaceIds.has(workspaceId));
      exact = !applied && delta?.state === 'exact';
      contextValue = applied ? 'tiinex.incomingWorkspaceApplied' : exact ? 'tiinex.incomingWorkspaceExact' : 'tiinex.incomingWorkspace';
    } else if (section === 'outgoing' && !hasSource) contextValue = 'tiinex.outgoingWorkspaceMissing';
    else if (section === 'outgoing') contextValue = 'tiinex.outgoingWorkspace';
    const idScope = packagePath ? `${packagePath}:` : '';
    const nodeDescription = applied ? `applied${description ? ` · ${description}` : ''}` : exact ? `qualified match${description ? ` · ${description}` : ''}` : description;
    const node = new OperatorNode({
      kind: 'workspace', section, id: `${section}:workspace:${idScope}${workspaceId}`, label,
      description: nodeDescription,
      tooltip: exact ? `${label}\nQualified byte-for-byte match with the open Local Workspace. Merge/Replace cannot change state.` : undefined,
      workspaceId, packagePath, contextValue, collapsible: vscode.TreeItemCollapsibleState.Collapsed
    });
    if (applied || exact) node.iconPath = new vscode.ThemeIcon('pass-filled', new vscode.ThemeColor('testing.iconPassed'));
    return node;
  }

  private artifactNodesForWorkspace(section: OperatorSection, workspaceId: string, sourceArtifacts: IndexedArtifact[], packagePath = ''): OperatorNode[] {
    const artifacts = artifactsForLineageMode(sourceArtifacts, this.lineage(section));
    return this.fileArtifactRoots(section, workspaceId, artifacts, packagePath);
  }

  private async logicalWorkspaceRootChildren(section: OperatorSection, workspaceId: string, packagePath = ''): Promise<OperatorNode[]> {
    const nodes: OperatorNode[] = [];
    const hasPayload = this.workspacePayloadIncluded(section, workspaceId, packagePath);
    if (hasPayload) {
      const artifacts = await this.rawWorkspaceArtifacts(section, workspaceId, packagePath);
      if (artifacts.length) nodes.push(logicalWorkspaceGroupNode(section, workspaceId, packagePath, 'feed', 'Feed'));
      nodes.push(logicalWorkspaceGroupNode(section, workspaceId, packagePath, 'files', 'Files'));
      if (artifacts.length) nodes.push(logicalWorkspaceGroupNode(section, workspaceId, packagePath, 'lineage', 'Lineage'));
    }
    nodes.push(...await this.logicalWorkspaceHandoffTargets(section, workspaceId, packagePath));
    return nodes.length ? nodes : [messageNode(section, 'No package-level Handoffs')];
  }

  private fileArtifactRoots(section: OperatorSection, scope: string, artifacts: IndexedArtifact[], packagePath = ''): OperatorNode[] {
    return directoryChildren(section, scope, artifacts, '', packagePath);
  }

  private async rawWorkspaceArtifacts(section: OperatorSection, workspaceId: string, packagePath = ''): Promise<IndexedArtifact[]> {
    if (section === 'discovery') {
      const index = packagePath ? await this.carrier(packagePath) : null;
      const artifacts = index?.workspaces.find((item) => item.workspaceId === workspaceId)?.artifacts || [];
      return index ? this.filterDeltaArtifacts('discovery', index, workspaceId, artifacts) : artifacts;
    }
    if (section === 'incoming') {
      const standalone = this.standaloneIncoming.get(packagePath);
      if (standalone) return (await indexLocalWorkspace(standalone.choice.root,workspaceId)).artifacts;
      const index = this.incomingState(packagePath)?.index || null;
      const artifacts = index?.workspaces.find((item) => item.workspaceId === workspaceId)?.artifacts || [];
      return index ? this.filterDeltaArtifacts('incoming', index, workspaceId, artifacts) : artifacts;
    }
    const workspace = this.outgoing?.workspaces.find((item) => item.workspaceId === workspaceId);
    if (!workspace) return [];
    if (workspace.stagedRoot) return (await indexLocalWorkspace(workspace.stagedRoot, workspaceId)).artifacts;
    if (workspace.source === 'incoming' && workspace.packagePath) {
      return (this.incomingState(workspace.packagePath) || this.outgoingRetainedCarriers.get(path.resolve(workspace.packagePath)))?.index.workspaces.find((item) => item.workspaceId === workspaceId)?.artifacts || [];
    }
    if (!workspace.root) return [];
    return (await indexLocalWorkspace(workspace.root, workspaceId)).artifacts;
  }

  private async workspaceFiles(section: OperatorSection, workspaceId: string, packagePath = ''): Promise<IndexedWorkspaceFile[]> {
    if (section === 'discovery' || section === 'incoming') {
      const standalone = section === 'incoming' ? this.standaloneIncoming.get(packagePath) : undefined;
      if (standalone) return indexLocalWorkspaceFiles(standalone.choice.root);
      const index = section === 'discovery' ? (packagePath ? await this.carrier(packagePath) : null) : (this.incomingState(packagePath)?.index || null);
      const files = index?.workspaces.find((item) => item.workspaceId === workspaceId)?.files || [];
      if (!index || !this.delta(section)) return files;
      const delta = (await this.packageDeltaView(index)).workspaces.get(workspaceId);
      if (!delta || delta.state === 'local-missing' || delta.state === 'unavailable') return files;
      if (delta.state === 'exact') return [];
      return files.filter((file) => delta.incomingPaths.has(normalizePath(file.path)));
    }
    const workspace = this.outgoing?.workspaces.find((item) => item.workspaceId === workspaceId);
    if (!workspace) return [];
    if (workspace.stagedRoot) return indexLocalWorkspaceFiles(workspace.stagedRoot);
    if (workspace.source === 'incoming' && workspace.packagePath) {
      return (this.incomingState(workspace.packagePath) || this.outgoingRetainedCarriers.get(path.resolve(workspace.packagePath)))?.index.workspaces.find((item) => item.workspaceId === workspaceId)?.files || [];
    }
    if (!workspace.root) return [];
    return indexLocalWorkspaceFiles(workspace.root);
  }

  private workspacePayloadIncluded(section: OperatorSection, workspaceId: string, packagePath = ''): boolean {
    if (section === 'incoming') {
      if (this.standaloneIncoming.has(packagePath)) return true;
      return Boolean(this.incomingState(packagePath)?.index.workspaces.find((item) => item.workspaceId === workspaceId)?.archivePath);
    }
    if (section === 'discovery') {
      const index = this.carrierCache.get(path.resolve(packagePath));
      return Boolean(index?.workspaces.find((item) => item.workspaceId === workspaceId)?.archivePath);
    }
    return Boolean(this.outgoing?.workspaces.find((item) => item.workspaceId === workspaceId)?.payloadIncluded);
  }

  private async logicalWorkspaceProjectionChildren(section: OperatorSection, node: OperatorNode): Promise<OperatorNode[] | null> {
    const workspaceId = node.data.workspaceId || '';
    if (!workspaceId) return null;
    if (node.data.kind === 'workspace') return this.logicalWorkspaceRootChildren(section, workspaceId, node.data.packagePath || '');
    if (section === 'outgoing' && node.data.kind === 'draft' && node.data.draftId) {
      const tracked = this.outgoing?.drafts.find((item) => item.id === node.data.draftId);
      if (!tracked) return [];
      // Lineage controls which authored artifacts are visible, not whether a
      // Handoff row exposes its carrier-bound pointer/reference detail. These
      // projected rows remain identical in Leaves and Full Lineage modes.
      return projectedOutgoingRoutePointerNodes({ draft: tracked });
    }

    if (node.data.kind === 'directory' && node.data.pathPrefix?.startsWith('logical-files:')) {
      const prefix = node.data.pathPrefix.slice('logical-files:'.length);
      const children = workspaceFileTreeChildren(section, workspaceId, await this.workspaceFilesForLineage(section, workspaceId, node.data.packagePath || ''), prefix, node.data.packagePath || '');
      return this.decorateWorkspaceFileNodes(section, children, workspaceId, node.data.packagePath || '');
    }
    if (node.data.kind === 'directory' && node.data.pathPrefix?.startsWith('logical-lineage:')) {
      const prefix = node.data.pathPrefix.slice('logical-lineage:'.length);
      const rawArtifacts = await this.rawWorkspaceArtifacts(section, workspaceId, node.data.packagePath || '');
      const artifacts = artifactsForLineageMode(rawArtifacts, this.lineage(section));
      const children = logicalLineageChildren(section, workspaceId, artifacts, prefix, node.data.packagePath || '');
      return this.decoratePortableLeafNodes(section, children, workspaceId, node.data.packagePath || '', rawArtifacts);
    }

    if ((node.data.kind === 'artifact' || node.data.kind === 'projectedFile') && node.data.groupName?.startsWith('resolved-handoff:')) {
      return this.logicalHandoffProvenance(section, workspaceId, node.data.packagePath || '', node.data.groupName.slice('resolved-handoff:'.length));
    }

    const logicalGroup = parseLogicalWorkspaceGroup(node.data.groupName || '');
    if (node.data.kind !== 'group' || !logicalGroup || logicalGroup.workspaceId !== workspaceId) return null;
    if (logicalGroup.kind === 'files') {
      const children = workspaceFileTreeChildren(section, workspaceId, await this.workspaceFilesForLineage(section, workspaceId, node.data.packagePath || ''), '', node.data.packagePath || '');
      return this.decorateWorkspaceFileNodes(section, children, workspaceId, node.data.packagePath || '');
    }
    const rawArtifacts = await this.rawWorkspaceArtifacts(section, workspaceId, node.data.packagePath || '');
    if (logicalGroup.kind === 'feed') {
      const visibleArtifacts = artifactsForLineageMode(rawArtifacts, this.lineage(section));
      const children = artifactsByModifiedNewest(visibleArtifacts).map((artifact) => feedArtifactNode(section, artifact, node.data.packagePath || ''));
      return this.decoratePortableLeafNodes(section, children, workspaceId, node.data.packagePath || '', rawArtifacts);
    }
    const artifacts = artifactsForLineageMode(rawArtifacts, this.lineage(section));
    const children = logicalLineageChildren(section, workspaceId, artifacts, '', node.data.packagePath || '');
    return this.decoratePortableLeafNodes(section, children, workspaceId, node.data.packagePath || '', rawArtifacts);
  }

  private async logicalCarrierIndex(section: OperatorSection, packagePath: string): Promise<IndexedCarrierPackage | null> {
    if (section === 'incoming') return this.incomingState(packagePath)?.index || null;
    if (section === 'discovery') return packagePath ? this.carrier(packagePath) : null;
    return null;
  }

  private packageHandoffLinks(section: OperatorSection, workspaceId: string, packagePath: string): PackageHandoffLink[] {
    if (section === 'incoming') {
      const state = this.incomingState(packagePath);
      if (!state) return [];
      return qualifiedRoutes(state.orientation)
        .filter((route) => route.workspaceId === workspaceId)
        .map((route) => ({
          workspaceId: route.workspaceId,
          handoffPath: normalizePath(route.workspaceRelativeHandoffPath),
          pointerPath: normalizePath(route.pointerPath),
          from: route.from,
          to: route.to
        }));
    }
    if (section === 'discovery') {
      const index = this.carrierCache.get(path.resolve(packagePath));
      if (!index) return [];
      return index.carrierArtifacts
        .filter(isOuterHandoffPointer)
        .map((artifact) => ({
          workspaceId: carrierArtifactWorkspaceId(artifact),
          handoffPath: normalizePath(markdownFieldValue(artifact.markdown, 'Handoff Workspace Path')),
          pointerPath: normalizePath(artifact.path),
          from: markdownFieldValue(artifact.markdown, 'From'),
          to: markdownFieldValue(artifact.markdown, 'To')
        }))
        .filter((route) => route.workspaceId === workspaceId && Boolean(route.handoffPath));
    }
    return [];
  }

  private async logicalWorkspaceHandoffTargets(section: OperatorSection, workspaceId: string, packagePath: string): Promise<OperatorNode[]> {
    if (section === 'outgoing') {
      if (!this.outgoing) return [];
      return this.outgoing.drafts
        .filter((item) => item.draft.workspaceId === workspaceId && Boolean(item.writtenPath) && item.routeIncluded)
        .map((item) => {
          const participantState = item.participantProjectionState === 'qualified'
            ? `${item.participants.length} Core-qualified participant Role${item.participants.length === 1 ? '' : 's'}`
            : item.participantProjectionState === 'blocked'
              ? 'participant projection blocked'
              : 'participant authority unresolved';
          const participantLines = item.participants.map((participant) => `Participant Role: ${participant.label} → ${participant.reference}`);
          return new OperatorNode({
            kind: 'draft', section: 'outgoing', id: `outgoing:draft:${item.id}`, label: item.draft.title,
            description: item.writtenPath
              ? `${item.routeIncluded ? 'handoff · route included' : 'handoff · written'} · ${participantState}`
              : 'handoff · preview only',
            tooltip: [item.draft.path, item.participantProjectionDetail, ...participantLines, ACTIVE_SPEAKER_NON_AUTHORITY].filter(Boolean).join('\n'),
            contextValue: item.writtenPath ? (item.routeIncluded ? 'tiinex.outgoingDraftRoute' : 'tiinex.outgoingDraftWritten') : 'tiinex.outgoingDraft',
            collapsible: vscode.TreeItemCollapsibleState.Collapsed,
            draftId: item.id, workspaceId
          });
        });
    }

    const index = await this.logicalCarrierIndex(section, packagePath);
    if (!index) return [];
    const workspace = index.workspaces.find((item) => item.workspaceId === workspaceId);
    if (!workspace) return [];
    const nodes: OperatorNode[] = [];
    for (const link of this.packageHandoffLinks(section, workspaceId, packagePath)) {
      const artifact = workspace.artifacts.find((item) => normalizePath(item.path) === link.handoffPath);
      const pointer = index.carrierArtifacts.find((item) => normalizePath(item.path) === link.pointerPath);
      if (artifact) {
        const route = section === 'incoming' ? qualifiedRoutes(this.incomingState(packagePath)?.orientation).find((item) => normalizePath(item.pointerPath) === normalizePath(link.pointerPath)) : undefined;
        const grounding = route ? this.incomingState(packagePath)?.groundingByRouteId.get(route.id) : undefined;
        const projected = grounding ? receivedGroundingProjection(grounding) : null;
        const groundingDescription = projected
          ? [projected.readiness, projected.completion && `completion ${projected.completion}`, projected.returnTransition && `return ${projected.returnTransition}`].filter(Boolean).join(' · ')
          : section === 'incoming' ? 'not grounded' : '';
        const groundingTooltip = projected
          ? [`Core readiness: ${projected.readiness || '(not projected)'}`, `Completion: ${projected.completion || '(not projected)'}`, `Return transition: ${projected.returnTransition || '(not projected)'}`, `Return timing: ${projected.returnTiming || '(not projected)'}`].join('\n')
          : '';
        const node = new OperatorNode({
          kind: 'artifact', section, id: `${section}:resolved-handoff:${packagePath}:${link.pointerPath}`,
          label: artifact.title || path.posix.basename(link.handoffPath), description: ['handoff', groundingDescription].filter(Boolean).join(' · '), tooltip: [artifact.path, groundingTooltip].filter(Boolean).join('\n'),
          contextValue: `tiinex.${section}ResolvedHandoff`, artifact, packagePath, workspaceId,
          groupName: `resolved-handoff:${link.pointerPath}`,
          collapsible: pointer ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None
        });
        node.iconPath = new vscode.ThemeIcon('git-pull-request');
        nodes.push(node);
      } else {
        const route = section === 'incoming' ? qualifiedRoutes(this.incomingState(packagePath)?.orientation).find((item) => normalizePath(item.pointerPath) === normalizePath(link.pointerPath)) : undefined;
        const grounding = route ? this.incomingState(packagePath)?.groundingByRouteId.get(route.id) : undefined;
        const projected = grounding ? receivedGroundingProjection(grounding) : null;
        const groundingDescription = projected
          ? [projected.readiness, projected.completion && `completion ${projected.completion}`, projected.returnTransition && `return ${projected.returnTransition}`].filter(Boolean).join(' · ')
          : section === 'incoming' ? 'not grounded' : '';
        const groundingTooltip = projected
          ? [`Core readiness: ${projected.readiness || '(not projected)'}`, `Completion: ${projected.completion || '(not projected)'}`, `Return transition: ${projected.returnTransition || '(not projected)'}`, `Return timing: ${projected.returnTiming || '(not projected)'}`].join('\n')
          : '';
        const node = new OperatorNode({
          kind: 'projectedFile', section, id: `${section}:resolved-handoff:${packagePath}:${link.pointerPath}`,
          label: path.posix.basename(link.handoffPath), description: ['handoff · checkout required', groundingDescription].filter(Boolean).join(' · '), tooltip: [link.handoffPath, groundingTooltip].filter(Boolean).join('\n'),
          contextValue: `tiinex.${section}ResolvedHandoffUnavailable`, packagePath, workspaceId,
          groupName: `resolved-handoff:${link.pointerPath}`,
          collapsible: pointer ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None
        });
        node.iconPath = new vscode.ThemeIcon('git-pull-request');
        nodes.push(node);
      }
    }
    return nodes;
  }

  private async logicalHandoffProvenance(section: OperatorSection, workspaceId: string, packagePath: string, pointerPath: string): Promise<OperatorNode[]> {
    const index = await this.logicalCarrierIndex(section, packagePath);
    const pointer = index?.carrierArtifacts.find((item) => normalizePath(item.path) === normalizePath(pointerPath));
    if (!pointer) return [];
    const node = fileArtifactNode(section, pointer, packagePath);
    node.data.workspaceId = workspaceId;
    return [node];
  }

  private resolveCarrierPointerTarget(index: IndexedCarrierPackage, pointer: IndexedArtifact): { workspaceId: string; targetPath: string; artifact?: IndexedArtifact } | null {
    if (pointer.kind !== 'pointer') return null;
    const carrierRole = markdownFieldValue(pointer.markdown, 'Carrier Role').toLocaleLowerCase();
    const workspaceId = markdownFieldValue(pointer.markdown, 'Workspace Id') || markdownFieldValue(pointer.markdown, 'Target Workspace Id') || carrierArtifactWorkspaceId(pointer);
    const targetPath = normalizePath(
      markdownFieldValue(pointer.markdown, 'Handoff Workspace Path') ||
      markdownFieldValue(pointer.markdown, 'Target Inner Path')
    );
    if (!workspaceId || !targetPath) return null;
    if (carrierRole && carrierRole !== 'handoff-route' && carrierRole !== 'endpoint-role') return null;
    const workspace = index.workspaces.find((item) => item.workspaceId === workspaceId);
    if (!workspace) return null;
    const artifact = workspace.artifacts.find((item) => normalizePath(item.path) === targetPath);
    return { workspaceId, targetPath, artifact };
  }

  private async pointerTargetChildren(section: OperatorSection, node: OperatorNode, index: IndexedCarrierPackage | null): Promise<OperatorNode[] | null> {
    const pointer = node.data.artifact;
    if (node.data.kind !== 'artifact' || pointer?.kind !== 'pointer') return null;
    if (!index) return [];
    const target = this.resolveCarrierPointerTarget(index, pointer);
    if (!target) return [];
    if (target.artifact) {
      const child = resolvedArtifactFileNode(section, target.artifact, node.data.packagePath || index.packagePath);
      child.data.workspaceId = target.workspaceId;
      return [child];
    }
    const child = new OperatorNode({
      kind: 'projectedFile', section, id: `${section}:pointer-target:${index.packagePath}:${pointer.path}:${target.targetPath}`,
      label: path.posix.basename(target.targetPath), description: 'checkout required', tooltip: target.targetPath,
      packagePath: node.data.packagePath || index.packagePath, workspaceId: target.workspaceId,
      contextValue: `tiinex.${section}PointerTargetUnavailable`
    });
    return [child];
  }

  private async artifactsForNode(section: OperatorSection, node: OperatorNode): Promise<IndexedArtifact[]> {
    if (section === 'discovery') {
      const packageNode = this.ancestorPackagePath(node) || node.data.packagePath;
      const index = packageNode ? await this.carrier(packageNode) : null;
      if (!index) return [];
      if (node.data.groupName === 'carrier-files' || node.data.groupName?.startsWith('carrier:')) return artifactsForLineageMode(index.carrierArtifacts, this.lineage(section));
      const workspace = index.workspaces.find((item) => item.workspaceId === node.data.workspaceId || node.data.groupName?.startsWith(`${item.workspaceId}:`) || node.data.pathPrefix?.startsWith(`${item.workspaceId}:`));
      return artifactsForLineageMode(workspace?.artifacts || [], this.lineage(section));
    }
    if (section === 'incoming') {
      const incoming = this.incomingState(node.data.packagePath || '');
      if (!incoming) return [];
      if (node.data.groupName === 'carrier-files' || node.data.groupName?.startsWith('carrier:')) return artifactsForLineageMode(incoming.index.carrierArtifacts, this.lineage(section));
      const workspace = incoming.index.workspaces.find((item) => item.workspaceId === node.data.workspaceId || node.data.groupName?.startsWith(`${item.workspaceId}:`) || node.data.pathPrefix?.startsWith(`${item.workspaceId}:`));
      return artifactsForLineageMode(workspace?.artifacts || [], this.lineage(section));
    }
    if (section === 'outgoing' && this.outgoing) {
      const workspaceId = node.data.workspaceId || node.data.groupName?.split(':')[0] || node.data.pathPrefix?.split(':')[0] || '';
      const workspace = this.outgoing.workspaces.find((item) => item.workspaceId === workspaceId);
      if (!workspace) return [];
      if (workspace.stagedRoot) return artifactsForLineageMode((await indexLocalWorkspace(workspace.stagedRoot, workspaceId)).artifacts, this.lineage(section));
      if (workspace.source === 'incoming' && workspace.packagePath) {
        const incoming = this.incomingState(workspace.packagePath);
        const carried = incoming?.index.workspaces.find((item) => item.workspaceId === workspace.workspaceId);
        return artifactsForLineageMode(carried?.artifacts || [], this.lineage(section));
      }
      if (!workspace.root) return [];
      return artifactsForLineageMode((await indexLocalWorkspace(workspace.root, workspaceId)).artifacts, this.lineage(section));
    }
    return [];
  }

  private artifactProjectionChildren(section: OperatorSection, node: OperatorNode, artifacts: IndexedArtifact[]): OperatorNode[] {
    if (node.data.kind === 'workspace') {
      const children = this.artifactNodesForWorkspace(section, node.data.workspaceId || '', artifacts, node.data.packagePath || '');
      for (const child of children) { child.data.packagePath = node.data.packagePath; child.data.workspaceId = node.data.workspaceId; }
      return children;
    }
    if (node.data.kind === 'group') {
      let children: OperatorNode[] = [];
      if (node.data.groupName === 'carrier-files') children = this.fileArtifactRoots(section, 'carrier', artifacts, node.data.packagePath || '');
      else {
        const [, group] = String(node.data.groupName || '').split(':', 2);
        if (group) children = artifacts.filter((artifact) => logicalGroupForArtifact(artifact) === group).sort((a, b) => a.title.localeCompare(b.title)).map((artifact) => artifactNode(section, artifact, node.data.packagePath || ''));
      }
      for (const child of children) { child.data.packagePath = node.data.packagePath; child.data.workspaceId = node.data.workspaceId; }
      return children;
    }
    if (node.data.kind === 'directory') {
      const prefix = String(node.data.pathPrefix || '').split(':').slice(1).join(':');
      const scope = String(node.data.pathPrefix || '').split(':')[0];
      const children = directoryChildren(section, scope, artifacts, prefix, node.data.packagePath || '');
      for (const child of children) { child.data.packagePath = node.data.packagePath; child.data.workspaceId = node.data.workspaceId; }
      return children;
    }
    return [];
  }

  private ancestorPackagePath(node: OperatorNode): string { return node.data.packagePath || ''; }

  private async openArtifactNode(node: OperatorNode): Promise<void> {
    const artifact = node.data.artifact;
    if (!artifact) return;
    try {
      const standalone = node.data.section === 'incoming' ? this.standaloneIncoming.get(node.data.packagePath || '') : undefined;
      if (standalone) { await this.openStandaloneMarkdown(standalone.choice, artifact.path, artifactPrefersMarkdownPreview(artifact.path,artifact.kind)); return; }
      if (node.data.section === 'incoming' || node.data.section === 'discovery') {
        const index = node.data.section === 'incoming'
          ? this.incomingState(node.data.packagePath || '')?.index || null
          : node.data.packagePath ? await this.carrier(node.data.packagePath) : null;
        if (!index) throw new Error('tiinex.material.package-unavailable');
        await this.openCarrierMarkdown(index, artifact.workspaceId, artifact.path, artifactPrefersMarkdownPreview(artifact.path, artifact.kind));
        return;
      }
      if (node.data.section === 'outgoing') {
        const workspace = this.outgoing?.workspaces.find((item) => item.workspaceId === artifact.workspaceId);
        if (!workspace) throw new Error(`tiinex.material.workspace-unavailable:${artifact.workspaceId}`);
        if (workspace.stagedRoot) {
          await this.openLocalMarkdown(workspace.stagedRoot, artifact.path, artifactPrefersMarkdownPreview(artifact.path, artifact.kind));
          return;
        }
        if (workspace.source === 'incoming' && workspace.packagePath) {
          const index = this.incomingState(workspace.packagePath)?.index || await this.carrier(workspace.packagePath);
          await this.openCarrierMarkdown(index, artifact.workspaceId, artifact.path, artifactPrefersMarkdownPreview(artifact.path, artifact.kind));
          return;
        }
        if (workspace.standaloneKind === 'archive' && workspace.root) {
          const direct = this.standaloneIncoming.get(workspace.standaloneSource || '');
          if (!direct) throw new Error('tiinex.material.source-unavailable');
          await this.openStandaloneMarkdown(direct.choice,artifact.path,artifactPrefersMarkdownPreview(artifact.path,artifact.kind)); return;
        }
        if (workspace.root) {
          await this.openLocalMarkdown(workspace.root, artifact.path, artifactPrefersMarkdownPreview(artifact.path, artifact.kind));
          return;
        }
      }
      throw new Error('tiinex.material.source-unavailable');
    } catch (error) {
      await vscode.window.showErrorMessage(`Tiinex artifact navigation blocked: ${shortMessage(error)}`);
    }
  }

  private async openWorkspaceMarkdownNode(node: OperatorNode): Promise<void> {
    const workspaceId = node.data.workspaceId || '';
    const filePath = normalizePath(node.data.filePath || '');
    if (!workspaceId || !filePath || !/\.md$/i.test(filePath)) return;
    try {
      const standalone = node.data.section === 'incoming' ? this.standaloneIncoming.get(node.data.packagePath || '') : undefined;
      if (standalone) { await this.openStandaloneMarkdown(standalone.choice,filePath,artifactPrefersMarkdownPreview(filePath)); return; }
      if (node.data.section === 'incoming' || node.data.section === 'discovery') {
        const index = node.data.section === 'incoming'
          ? this.incomingState(node.data.packagePath || '')?.index || null
          : node.data.packagePath ? await this.carrier(node.data.packagePath) : null;
        if (!index) throw new Error('tiinex.material.package-unavailable');
        await this.openCarrierMarkdown(index, workspaceId, filePath, artifactPrefersMarkdownPreview(filePath));
        return;
      }
      const workspace = this.outgoing?.workspaces.find((item) => item.workspaceId === workspaceId);
      if (!workspace) throw new Error(`tiinex.material.workspace-unavailable:${workspaceId}`);
      if (workspace.stagedRoot) {
        await this.openLocalMarkdown(workspace.stagedRoot, filePath, artifactPrefersMarkdownPreview(filePath));
        return;
      }
      if (workspace.source === 'incoming' && workspace.packagePath) {
        const index = this.incomingState(workspace.packagePath)?.index || await this.carrier(workspace.packagePath);
        await this.openCarrierMarkdown(index, workspaceId, filePath, artifactPrefersMarkdownPreview(filePath));
        return;
      }
      if (workspace.standaloneKind === 'archive' && workspace.root) {
        const direct = this.standaloneIncoming.get(workspace.standaloneSource || '');
        if (!direct) throw new Error('tiinex.material.source-unavailable');
        await this.openStandaloneMarkdown(direct.choice,filePath,artifactPrefersMarkdownPreview(filePath)); return;
      }
      if (workspace.root) {
        await this.openLocalMarkdown(workspace.root, filePath, artifactPrefersMarkdownPreview(filePath));
        return;
      }
      throw new Error('tiinex.material.source-unavailable');
    } catch (error) {
      await vscode.window.showErrorMessage(`Tiinex artifact navigation blocked: ${shortMessage(error)}`);
    }
  }

  private async openLocalMarkdown(root: string, filePath: string, preferPreview = false): Promise<void> {
    const absolute = safeTarget(path.resolve(root), normalizePath(filePath));
    const info = await stat(absolute);
    if (!info.isFile()) throw new Error(`tiinex.material.local-file-unavailable:${filePath}`);
    const uri = vscode.Uri.file(absolute);
    if (preferPreview) {
      try {
        await vscode.commands.executeCommand('markdown.showPreview', uri);
        await vscode.commands.executeCommand('workbench.action.keepEditor');
        return;
      } catch { /* Fall back to the exact Markdown source below. */ }
    }
    const document = await vscode.workspace.openTextDocument(uri);
    await vscode.window.showTextDocument(document, { preview: false, preserveFocus: false });
  }

  private async openStandaloneMarkdown(choice: PackageWorkspaceChoice, filePath: string, preferPreview = false): Promise<void> {
    const uri = await this.materialProvider.uriForStandalone(choice.root,choice.workspaceId,filePath);
    if (preferPreview) {
      try { await vscode.commands.executeCommand('markdown.showPreview',uri); await vscode.commands.executeCommand('workbench.action.keepEditor'); return; }
      catch { /* Fall back to the same read-only material. */ }
    }
    const document = await vscode.workspace.openTextDocument(uri);
    await vscode.window.showTextDocument(document,{preview:false,preserveFocus:false});
  }

  private async openCarrierMarkdown(index: IndexedCarrierPackage, workspaceId: string, filePath: string, preferPreview = false): Promise<void> {
    const uri = await this.materialProvider.uriFor(index, workspaceId, filePath);
    if (preferPreview) {
      try {
        await vscode.commands.executeCommand('markdown.showPreview', uri);
        await vscode.commands.executeCommand('workbench.action.keepEditor');
        return;
      } catch { /* Fall back to the exact Markdown source below. */ }
    }
    const document = await vscode.workspace.openTextDocument(uri);
    await vscode.window.showTextDocument(document, { preview: false, preserveFocus: false });
  }

  private async openVirtualMarkdown(id: string, markdown: string): Promise<void> {
    const uri = this.previewProvider.put(id, markdown);
    try {
      await vscode.commands.executeCommand('markdown.showPreview', uri);
      await vscode.commands.executeCommand('workbench.action.keepEditor');
    } catch {
      const document = await vscode.workspace.openTextDocument(uri);
      await vscode.window.showTextDocument(document, { preview: false, preserveFocus: false });
    }
  }
}

function artifactIcon(artifact: IndexedArtifact): string {
  const kind = String(artifact.kind || '').toLocaleLowerCase();
  if (kind.includes('handoff')) return 'git-pull-request';
  if (kind.includes('task')) return 'checklist';
  if (kind.includes('role') || kind.includes('party')) return 'person';
  if (kind.includes('pointer')) return 'references';
  if (kind.includes('schema')) return 'symbol-structure';
  if (kind.includes('validator')) return 'beaker';
  if (kind.includes('tool')) return 'tools';
  return 'markdown';
}

function treeFolderIcon(label: string): string {
  const value = label.toLocaleLowerCase();
  if (value === 'lineage') return 'references';
  if (value === 'handoffs') return 'git-pull-request';
  if (value === 'files') return 'files';
  if (value === '.topics') return 'symbol-namespace';
  if (value.includes('schema')) return 'symbol-structure';
  if (value.includes('role') || value.includes('part')) return 'organization';
  if (value.includes('handoff')) return 'git-pull-request';
  if (value.includes('task')) return 'checklist';
  if (value === 'src') return 'file-code';
  if (value === 'test' || value === 'tests') return 'beaker';
  if (value.includes('workspace')) return 'repo';
  return 'folder';
}

function fileTreeIcon(label: string): string {
  const value = label.toLocaleLowerCase();
  if (value.endsWith('.ts') || value.endsWith('.tsx') || value.endsWith('.js') || value.endsWith('.mjs') || value.endsWith('.cjs')) return 'file-code';
  if (value.endsWith('.json') || value.endsWith('.jsonc')) return 'json';
  if (value.endsWith('.md')) return 'markdown';
  if (value.endsWith('.zip')) return 'file-zip';
  if (value === 'license' || value === 'notice') return 'law';
  return 'file';
}

type LogicalWorkspaceGroupKind = 'feed' | 'lineage' | 'files';

function logicalWorkspaceGroupNode(section: OperatorSection, workspaceId: string, packagePath: string, kind: LogicalWorkspaceGroupKind, label: string): OperatorNode {
  const node = new OperatorNode({
    kind: 'group', section, id: `${section}:logical:${packagePath}:${workspaceId}:${kind}`, label,
    groupName: `${workspaceId}:logical:${kind}`, workspaceId, packagePath,
    contextValue: `tiinex.${section}Logical${label}`, collapsible: vscode.TreeItemCollapsibleState.Collapsed
  });
  node.iconPath = new vscode.ThemeIcon(treeFolderIcon(label));
  return node;
}

function parseLogicalWorkspaceGroup(value: string): { workspaceId: string; kind: LogicalWorkspaceGroupKind } | null {
  const match = String(value || '').match(/^(.+):logical:(feed|lineage|files)$/);
  return match ? { workspaceId: match[1], kind: match[2] as LogicalWorkspaceGroupKind } : null;
}

function workspaceFileTreeChildren(section: OperatorSection, workspaceId: string, files: IndexedWorkspaceFile[], prefix: string, packagePath = ''): OperatorNode[] {
  const normalizedPrefix = normalizePath(prefix);
  const directories = new Set<string>();
  const direct = new Map<string, IndexedWorkspaceFile>();
  for (const entry of files) {
    const value = normalizePath(entry.path);
    if (!value || (normalizedPrefix && value === normalizedPrefix)) continue;
    if (normalizedPrefix && !value.startsWith(`${normalizedPrefix}/`)) continue;
    const remainder = normalizedPrefix ? value.slice(normalizedPrefix.length + 1) : value;
    const slash = remainder.indexOf('/');
    if (slash >= 0) { directories.add(remainder.slice(0, slash)); continue; }
    if (entry.directory) directories.add(remainder);
    else direct.set(remainder, entry);
  }
  const nodes = [...directories].filter(Boolean).sort((a, b) => a.localeCompare(b)).map((name) => {
    const next = normalizedPrefix ? `${normalizedPrefix}/${name}` : name;
    const node = new OperatorNode({
      kind: 'directory', section, id: `${section}:logical-file-dir:${packagePath}:${workspaceId}:${next}`, label: name,
      pathPrefix: `logical-files:${next}`, workspaceId, packagePath, contextValue: `tiinex.${section}Directory`,
      collapsible: vscode.TreeItemCollapsibleState.Collapsed
    });
    node.iconPath = new vscode.ThemeIcon(treeFolderIcon(name));
    return node;
  });
  for (const [name, entry] of [...direct.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    nodes.push(new OperatorNode({
      kind: 'file', section, id: `${section}:logical-file:${packagePath}:${workspaceId}:${entry.path}`, label: name,
      description: entry.bytes ? formatBytes(entry.bytes) : '', tooltip: entry.path, filePath: entry.path, workspaceId, packagePath,
      contextValue: `tiinex.${section}File`
    }));
  }
  return nodes;
}


function carrierArtifactWorkspaceId(artifact: IndexedArtifact): string {
  const fields = ['Target Workspace Id', 'Workspace Id', 'Route Workspace Id', 'Handoff Workspace Id'];
  for (const name of fields) {
    const value = markdownFieldValue(artifact.markdown, name);
    if (value) return value;
  }
  const reference = markdownFieldValue(artifact.markdown, 'Role Reference') || markdownFieldValue(artifact.markdown, 'Target Reference');
  const separator = reference.indexOf('::');
  return separator > 0 ? reference.slice(0, separator).trim() : '';
}

function isOuterHandoffPointer(artifact: IndexedArtifact): boolean {
  if (artifact.kind !== 'pointer') return false;
  const role = markdownFieldValue(artifact.markdown, 'Carrier Role').toLocaleLowerCase();
  if (role.includes('handoff')) return true;
  return /handoff[- ]pointer/i.test(`${artifact.path}\n${artifact.title}`);
}

function markdownFieldValue(markdown: string, name: string): string {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = String(markdown || '').match(new RegExp(`^\\s*-\\s+${escaped}:\\s*(.+?)\\s*$`, 'mi'));
  return String(match?.[1] || '').trim().replace(/^`|`$/g, '');
}

function formatBytes(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

function shortRef(value: string): string {
  const ref = String(value || '').trim();
  return /^[a-f0-9]{12,64}$/i.test(ref) ? ref.slice(0, 12) : ref;
}

function artifactNode(section: OperatorSection, artifact: IndexedArtifact, packagePath = ''): OperatorNode {
  const node = new OperatorNode({
    kind: 'artifact', section, id: `${section}:artifact:${packagePath}:${artifact.id}`,
    label: artifact.title || path.posix.basename(artifact.path), description: schemaDisplayLabel(artifact.schemaId), tooltip: artifact.path,
    contextValue: `tiinex.${section}Artifact`, artifact, packagePath, workspaceId: artifact.workspaceId
  });
  node.iconPath = new vscode.ThemeIcon(artifactIcon(artifact));
  return node;
}

function feedArtifactNode(section: OperatorSection, artifact: IndexedArtifact, packagePath = ''): OperatorNode {
  const feedTime = artifactFeedTime(artifact);
  const timeText = feedTime.timestampMs > 0 ? formatArtifactFeedTime(feedTime.timestampMs) : '';
  const typeText = schemaDisplayLabel(artifact.schemaId);
  const node = new OperatorNode({
    kind: 'artifact', section, id: `${section}:feed-artifact:${packagePath}:${artifact.id}`,
    label: artifact.title || path.posix.basename(artifact.path),
    description: [typeText, timeText].filter(Boolean).join(' · '),
    tooltip: [artifact.path, timeText ? `${feedTime.basis === 'modified' ? 'Modified' : 'Created'} ${timestamp(feedTime.timestampMs)}` : 'Source time unavailable'].filter(Boolean).join('\n'),
    contextValue: `tiinex.${section}Artifact`, artifact, packagePath, workspaceId: artifact.workspaceId
  });
  node.iconPath = new vscode.ThemeIcon(artifactIcon(artifact));
  return node;
}

function formatArtifactFeedTime(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const now = new Date();
  const pad = (part: number) => String(part).padStart(2, '0');
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const sameLocalDay = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
  return sameLocalDay ? time : `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${time}`;
}

function fileArtifactNode(section: OperatorSection, artifact: IndexedArtifact, packagePath = ''): OperatorNode {
  const node = new OperatorNode({
    kind: 'artifact', section, id: `${section}:file-artifact:${packagePath}:${artifact.id}`,
    label: path.posix.basename(artifact.path), description: schemaDisplayLabel(artifact.schemaId), tooltip: artifact.path,
    contextValue: `tiinex.${section}Artifact`, artifact, packagePath, workspaceId: artifact.workspaceId,
    collapsible: artifact.kind === 'pointer' ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None
  });
  node.iconPath = new vscode.ThemeIcon(artifactIcon(artifact));
  return node;
}

function resolvedArtifactFileNode(section: OperatorSection, artifact: IndexedArtifact, packagePath = ''): OperatorNode {
  const node = new OperatorNode({
    kind: 'artifact', section, id: `${section}:resolved-file:${packagePath}:${artifact.id}`,
    label: path.posix.basename(artifact.path), description: artifact.kind, tooltip: artifact.path,
    contextValue: `tiinex.${section}ResolvedArtifact`, artifact, packagePath, workspaceId: artifact.workspaceId,
    collapsible: artifact.kind === 'pointer' ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None
  });
  node.iconPath = new vscode.ThemeIcon(artifactIcon(artifact));
  return node;
}

function directoryChildren(section: OperatorSection, scope: string, artifacts: IndexedArtifact[], prefix: string, packagePath = ''): OperatorNode[] {
  const normalizedPrefix = normalizePath(prefix);
  const directories = new Set<string>();
  const direct: IndexedArtifact[] = [];
  for (const artifact of artifacts) {
    const value = normalizePath(artifact.path);
    if (normalizedPrefix && !value.startsWith(`${normalizedPrefix}/`)) continue;
    const remainder = normalizedPrefix ? value.slice(normalizedPrefix.length + 1) : value;
    const slash = remainder.indexOf('/');
    if (slash < 0) direct.push(artifact);
    else directories.add(remainder.slice(0, slash));
  }
  const nodes = [...directories].sort((a, b) => a.localeCompare(b)).map((name) => {
    const next = normalizedPrefix ? `${normalizedPrefix}/${name}` : name;
    const node = new OperatorNode({
      kind: 'directory', section, id: `${section}:dir:${packagePath}:${scope}:${next}`, label: name,
      pathPrefix: `${scope}:${next}`, packagePath, contextValue: `tiinex.${section}Directory`, collapsible: vscode.TreeItemCollapsibleState.Collapsed
    });
    node.iconPath = new vscode.ThemeIcon(treeFolderIcon(name));
    return node;
  });
  nodes.push(...direct.sort((a, b) => a.path.localeCompare(b.path)).map((artifact) => fileArtifactNode(section, artifact, packagePath)));
  return nodes;
}

function logicalLineageChildren(section: OperatorSection, workspaceId: string, artifacts: IndexedArtifact[], prefix: string, packagePath = ''): OperatorNode[] {
  const normalizedPrefix = normalizePath(prefix);
  const directories = new Set<string>();
  const direct: IndexedArtifact[] = [];
  for (const artifact of artifacts) {
    const value = normalizePath(artifact.path);
    if (normalizedPrefix && !value.startsWith(`${normalizedPrefix}/`)) continue;
    const remainder = normalizedPrefix ? value.slice(normalizedPrefix.length + 1) : value;
    const slash = remainder.indexOf('/');
    if (slash < 0) direct.push(artifact);
    else directories.add(remainder.slice(0, slash));
  }
  const nodes = [...directories].sort((a, b) => a.localeCompare(b)).map((name) => {
    const next = normalizedPrefix ? `${normalizedPrefix}/${name}` : name;
    const node = new OperatorNode({
      kind: 'directory', section, id: `${section}:logical-lineage:${packagePath}:${workspaceId}:${next}`, label: name,
      pathPrefix: `logical-lineage:${next}`, workspaceId, packagePath, contextValue: `tiinex.${section}Directory`,
      collapsible: vscode.TreeItemCollapsibleState.Collapsed
    });
    node.iconPath = new vscode.ThemeIcon(treeFolderIcon(name));
    return node;
  });
  nodes.push(...direct.sort((a, b) => a.path.localeCompare(b.path)).map((artifact) => {
    const node = fileArtifactNode(section, artifact, packagePath);
    node.data.workspaceId = workspaceId;
    return node;
  }));
  return nodes;
}

function projectedPendingCarrierFileNode(label: string, description: string, contextValue: string): OperatorNode {
  return new OperatorNode({
    kind: 'projectedFile', section: 'outgoing', id: `outgoing:pending-control:${label}`,
    label, description, tooltip: `${label}\n${description}\nShared Core manufacture owns the exact Package V1 path and bytes.`,
    contextValue
  });
}

function projectedCarrierFileNode(section: OperatorSection, label: string, description = ''): OperatorNode {
  return new OperatorNode({
    kind: 'projectedFile', section, id: `${section}:projected-file:${label}`, label, description, tooltip: label,
    contextValue: `tiinex.${section}ProjectedFile`
  });
}

function messageNode(section: OperatorSection, label: string): OperatorNode {
  return new OperatorNode({ kind: 'message', section, id: `${section}:message:${label}`, label, contextValue: `tiinex.${section}Message` });
}

function roleCandidateKey(candidate: { reference?: string; workspaceId?: string; path?: string; artifactPath?: string; label?: string } | null | undefined): string {
  if (!candidate) return '';
  const reference = String(candidate.reference || '').trim().toLocaleLowerCase();
  if (reference) return reference;
  const workspaceId = String(candidate.workspaceId || '').trim().toLocaleLowerCase();
  const artifactPath = String(candidate.path || candidate.artifactPath || '').replace(/\\/g, '/').replace(/^\.\//, '').toLocaleLowerCase();
  return workspaceId && artifactPath ? `${workspaceId}::${artifactPath}` : String(candidate.label || '').trim().toLocaleLowerCase();
}

function transportMessageNode(label: string): TransportNode {
  const node = new TransportNode({ kind: 'message', id: `transport:message:${label}`, label, contextValue: 'tiinex.transportMessage' });
  node.iconPath = new vscode.ThemeIcon('info');
  return node;
}

function discoveryIdentity(item?: { path: string; mtimeMs: number; bytes: number }): string {
  return item ? `${path.resolve(item.path)}|${item.mtimeMs}|${item.bytes}` : '';
}

function timestamp(value: number): string {
  try {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return '';
    const pad = (part: number) => String(part).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  } catch { return ''; }
}

function nextMajorDimension(value: string): string {
  const match = String(value || '').trim().match(/^(\d{3})(?:-|$)/);
  if (!match) return '';
  const current = Number.parseInt(match[1], 10);
  if (!Number.isFinite(current) || current < 1 || current >= 999) return '';
  return String(current + 1).padStart(3, '0');
}

function carrierMajorDimensionFromLabel(value: string): string {
  const match = String(value || '').trim().match(/(?:^|-)(\d{3})(?:-|$)/);
  return match ? match[1] : '';
}

function projectedOutgoingRoutePointerNodes(input: { draft: OutgoingDraft }): OperatorNode[] {
  const { draft } = input;
  const nodes: OperatorNode[] = [];
  if (draft.participantProjectionState === 'qualified') {
    for (const participant of draft.participants) {
      nodes.push(projectedPendingSemanticNode(
        `Participant Role pointer · ${participant.label}`,
        'Core-qualified · final carrier path pending Pack',
        draft.draft.workspaceId,
        { contextValue: 'tiinex.outgoingParticipantRolePointerProjected', draftId: draft.id, pointerKind: 'participant' }
      ));
    }
  }
  for (const [field, party] of [['From Reference', 'From'], ['To Reference', 'To']] as const) {
    const reference = handoffRoleReference(draft.draft.markdown, field);
    if (!reference) continue;
    nodes.push(projectedPendingSemanticNode(
      `${party} endpoint reference`,
      'Durable Handoff Reference · Core materialization pending Pack',
      draft.draft.workspaceId
    ));
  }
  nodes.push(projectedPendingSemanticNode(
    'Handoff pointer',
    'Core allocation · final carrier path pending Pack',
    draft.draft.workspaceId,
    { contextValue: 'tiinex.outgoingHandoffPointerProjected', draftId: draft.id, pointerKind: 'handoff' }
  ));
  return nodes;
}

function projectedPendingSemanticNode(
  label: string,
  description: string,
  workspaceId: string,
  options: { contextValue?: string; draftId?: string; pointerKind?: 'participant' | 'handoff' } = {}
): OperatorNode {
  return new OperatorNode({
    kind: 'projectedFile', section: 'outgoing', id: `outgoing:pending-carrier:${workspaceId}:${label}`,
    label, description,
    tooltip: `${label}\n${description}\nShared Core manufacture owns the final carrier bytes, cache decision and pointer filename.`,
    workspaceId,
    contextValue: options.contextValue || 'tiinex.outgoingPendingCarrierPointer',
    draftId: options.draftId,
    pointerKind: options.pointerKind
  });
}

function handoffLineValue(markdown: string, field: string): string {
  const escaped = String(field || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = String(markdown || '').match(new RegExp(`^\\s*-\\s+${escaped}:\\s*(.+?)\\s*$`, 'mi'));
  return String(match?.[1] || '').trim();
}

function handoffReferenceValue(markdown: string, field: 'From Reference' | 'To Reference'): string {
  const raw = handoffLineValue(markdown, field);
  if (!raw) return '';
  const link = raw.match(/^\[[^\]]+\]\(([^)]+)\)$/u);
  return String(link?.[1] || raw).trim();
}

function handoffRoleReference(markdown: string, field: 'From Reference' | 'To Reference'): string {
  const escaped = field.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = String(markdown || '').match(new RegExp(`^\\s*-\\s+${escaped}:\\s*(?:\\[[^\\]]+\\]\\()?([^\\s)]+::[^\\s)]+)`, 'mi'));
  return String(match?.[1] || '').trim();
}

function filenameToken(value: string): string {
  return String(value || '')
    .trim()
    .toLocaleLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'unknown';
}

function isExactCommitRef(value: string): boolean { return /^[a-f0-9]{40,64}$/i.test(String(value || '').trim()); }

function payloadCheckoutReason(reason: string): string {
  const labels: Record<string, string> = {
    'workspace-is-dirty': 'commit or discard local changes first',
    'origin-remote-missing': 'origin remote is missing',
    'branch-unresolved': 'current branch is unresolved',
    'head-commit-unresolved': 'HEAD commit is unresolved',
    'upstream-missing': 'branch upstream is missing',
    'head-not-published-to-upstream': 'HEAD is not published to its upstream',
    'not-a-qualified-git-repository': 'no qualified Git checkout is available'
  };
  return labels[reason] || reason;
}

function incomingBlockedDetail(error: unknown, fallback = ''): string {
  const raw = error instanceof Error ? error.message : String(error);
  const code = raw.match(/\btiinex\.[a-z0-9._-]+/i)?.[0] || '';
  const blocking = raw.match(/(?:^|;)blocking=([^;]+)/i)?.[1]?.split(',').map((item) => item.trim()).filter(Boolean) || [];
  const parts = [
    'This carrier was rejected before Incoming activation.',
    code ? `Code: ${code}` : '',
    blocking.length ? `Blocking findings: ${blocking.join(', ')}` : '',
    'No Handoff route was accepted and no Workspace bytes were applied.',
    !code && fallback ? fallback : ''
  ].filter(Boolean);
  return parts.join('\n');
}

function shortMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const first = raw.split(/\r?\n/).find((line) => line.trim()) || raw;
  return first.length > 180 ? `${first.slice(0, 177)}...` : first;
}

function nodeExecutable(): string { return preferredNodeExecutable(vscode.workspace.getConfiguration('tiinex').get('nodePath', '').toString().trim()); }

