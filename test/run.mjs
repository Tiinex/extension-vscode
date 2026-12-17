import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDiscoverySessionEvent, isHandoffPackagePath, waitForStableProbe } from '../dist/core/stableFile.js';
import { workspaceCarrierArgs } from '../dist/core/packageArgs.js';
import { exactRouteByKey, exactWorkspaceIds, routeChoiceKey } from '../dist/core/operatorModel.js';
import { presentOperatorError } from '../dist/core/operatorError.js';
import { LatestWinsKeyedQueue } from '../dist/core/latestWinsQueue.js';
import { canonicalRepositoryRoot, relativeRepositoryPath, repositoryContainsPath, sameRepositoryRoot } from '../dist/core/repositoryPath.js';
import { ignoredPathCollisions, safeRelativePath, safeTarget } from '../dist/core/paths.js';
import { preferredRepositoryParent, routesPreferredForPartyScope } from '../dist/core/receiveUx.js';
import { alphabeticalWorkspaceIds, artifactsForLineageMode, makeIndexedArtifact } from '../dist/core/artifactTree.js';
import { artifactPrefersMarkdownPreview, artifactReferenceAvailable, markdownLinkTargets, materialTargetKey, resolveArtifactReference } from '../dist/core/artifactNavigation.js';
import { receivedHandoffContext, receivedGroundingProjection, withWorkspaceRoots } from '../dist/core/receivedHandoff.js';
import { detectOutgoingSourcePreset, operatorMatchedWorkspaceIds, OUTGOING_SOURCE_PRESET_MODES, outgoingSourcePresetLabel, preferByteIdenticalEmbeddedSelections, projectOutgoingSourcePreset, resolveExclusiveWorkspaceSourceSelection, resolvePrioritizedWorkspaceDuplicates } from '../dist/core/sourceSelection.js';
import { comparePackageRecency, rootOutgoingLabel, rootOutgoingPrefix } from '../dist/core/outgoingUx.js';
import { projectArtifactAuthoringModel } from '../dist/core/artifactAuthoringModel.js';
import { localArtifactReference } from '../dist/core/artifactReferencePicker.js';
import { qualifiedFileAttachmentFields } from '../dist/core/formAttachmentFields.js';
import { artifactAuthoringCandidateCapability, PARTY_REFERENCE_CANDIDATE_SOURCE, partyReferenceAuthoringFillValue, partyReferenceCandidateSatisfiesAffordance } from '../dist/core/artifactAuthoringCandidateSource.js';
import { dedupeTransitionPresetCandidates, qualifiedTransitionPresetCandidates, projectTransitionAuthoringPresets } from '../dist/core/artifactAuthoringPresets.js';
import { incomingReviewPresentation, incomingReviewReady } from '../dist/core/incomingReview.js';
import { incomingSourceStatus, incomingSourceUnavailableMessage } from '../dist/core/incomingSource.js';
import { artifactCreationReady, requireArtifactCreationReady } from '../dist/core/artifactAuthoringQualification.js';
import { mergeTransportRouteSelection, selectedTransportRouteIds, transportPrepared, transportPreparedKey } from '../dist/core/transportQueue.js';
import { gitAutomationBlockerText, gitOperatorResultMarkdown, isTiinexArtifactPath, normalizePostStagePolicy, projectGitOperatorCandidates } from '../dist/core/gitOperator.js';
import { classifyIncomingMergeConflict, planIncomingFileUnion, renderIncomingTextConflict, incomingNeedsMergeAnalysis, incomingCanRequestPreserve, incomingPathOverlapIndex } from '../dist/core/incomingMerge.js';
import { pruneEmptyReplaceDirectories, restorePrunedReplaceDirectories } from '../dist/core/replaceCleanup.js';
import { applyEmptyDirectoryCleanup, nestedWorkspaceRootExclusions, planEmptyDirectoryCleanup } from '../dist/core/emptyDirectoryCleanup.js';
import { planWorkspaceSession, validateWorkspaceTargetMapping } from '../dist/core/workspaceSession.js';
import { representativeWorkspaceChoicesForRoot } from '../dist/core/workspaceChoice.js';
import { qualifiedIncomingRootChoices, exactIncomingWorkspaceMap } from '../dist/core/incomingWorkspaceMapping.js';
import { scopedOperatorPartySources } from '../dist/core/operatorPartySourceScope.js';
import { orderedBoundedMap } from '../dist/core/orderedBoundedMap.js';
import { incomingRestorationEntries } from '../dist/vscode/incomingRestoreEntries.js';
import { IncomingReviewScheduler } from '../dist/vscode/incomingReviewScheduler.js';
import { blockedCarrierHasNewSource, qualifyIncomingWithGrace, isIncomingArrivalError } from '../dist/core/incomingAutoRetry.js';
import { latestPackageNames, packageDisplayName } from '../dist/core/carrierFilename.js';
import { participantProjectionFromManufactureReceipt } from '../dist/core/participantProjection.js';
import { assertStableQualifiedCarrierAllocation, qualifiedCarrierAllocationFromManufactureReceipt } from '../dist/core/carrierAllocation.js';
import { applyExactHandoffEndpointSelection, applyHandoffEndpointAuthoringSelection, endpointCandidatesForAuthoringSource, endpointCandidatesForExplicitSource, exactHandoffEndpointMarkdownLink, mergeExactHandoffEndpointChoices, mergeHandoffEndpointAuthoringChoices } from '../dist/core/handoffEndpointSelection.js';
import { handoffRouteCandidatesForExplicitSource } from '../dist/core/handoffRouteSelection.js';
import { checkIgnoredPaths, commitPreparedGitOperator, commitPreparedReviewedStaged, commitWorkingTree, deriveGitOperatorCommitMessage, dirtyWorkingTreePaths, discardWorkingTree, generateTiinexCommitMessage, listStagedConflictMarkerPaths, listStagedMutationPaths, listStagedPaths, materializeUnmergedFileConflicts, mergeCommitNoCommit, payloadCheckoutEligibility, preflightExistingLocalBranch, prepareGitOperatorCommit, prepareReviewedStagedCommit, pushExactGitOperatorCommit, pushExactLandingCommit, pushExactReviewedStagedCommit, stageCommitPush, stageLandingChanges, stageLandingCommit, stashWorkingTree, unstageLandingPaths } from '../dist/host/git.js';
import { preferredNodeExecutable } from '../dist/host/nodeExecutable.js';
import { hasTiinexEnvelopeFirstLine } from '../dist/core/tiinexMarkdown.js';
import { copyFileToClipboard } from '../dist/host/fileClipboard.js';
import { existingCarrierFilenames, inspectCarrierDestination } from '../dist/host/carrierPublish.js';
import { appendHostCarrierProgressionArgs } from '../dist/tiinex/hostManufactureContract.js';
import { groupPartyReferenceCandidates, presentPartyReferenceCandidates } from '../dist/vscode/partyReferencePresentation.js';
import { bootstrapOnlyCarrierKind, nextBootstrapReplacementFilename, nextEmptyHandoffFilename } from '../dist/core/bootstrapReplacement.js';
import { compareIncomingWorkspaceToLocal, compareIncomingWorkspaceToLocalBatch, completeWorkspaceDelta, createArtifactDraft, inspectArtifactCreationContract, manufactureHandoffPackage, manufactureHandoffPackageDetailed, parseBootstrapDescriptor, prepareBundledRuntime, prepareHostCoreRuntime, projectArtifactMaterialization, projectArtifactSchemaGuide, runTiinexJson, projectEditorAssistanceText, projectHandoffCarrierMajorFrontier, projectHandoffCarrierOutputCollision, projectHandoffCarrierTransportName, projectHandoffEndpoints, projectOperatorContext, projectPackageTransport, projectStagedValidation, projectTransitionCatalog, projectTransitionNeighborhood, projectWorkspaceCarrierEntry, projectWorkspaceLanding, projectWorkspacePackageSources, projectIndependentWorkspacePackageSources, projectWorkspaceSessionRoles } from '../dist/tiinex/bootstrap.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// Windows directory junctions exercise physical alias resolution without
// requiring the privilege needed to create directory symbolic links.
const directoryLinkType = process.platform === 'win32' ? 'junction' : 'dir';
let count = 0;
async function test(name, fn) {
  await fn();
  count += 1;
  console.log(`✓ ${name}`);
}
async function rejectsCode(fn, code) {
  await assert.rejects(fn, (error) => String(error?.message || error).includes(code));
}

await test('Latest To Incoming policy preserves old settings and requires an actual qualified To endpoint', async () => {
  const {latestToIncomingPolicy,hasQualifiedOperatorHandoff}=await import('../dist/core/autoIncoming.js');
  for(const [input,expected] of [[true,'always'],[false,'never'],['never','never'],['always','always'],['operator-handoff','operator-handoff'],[undefined,'never']]) assert.equal(latestToIncomingPolicy(input),expected);
  const role='business::.topics/roles/sigma.trace.md';
  const operator={state:'resolved',recipientTargets:[role]};
  const endpoint={pointerPath:'p',endpointParty:'to',targetCarrierKind:'workspace-archive-entry',targetWorkspaceId:'business',targetInnerPath:'.topics/roles/sigma.trace.md',resolution:{state:'qualified'}};
  const route={state:'qualified',requiredClosure:{state:'qualified'},endpointRolePointers:['p']};
  const orientation={status:'ready',routes:[route],endpointRoles:[endpoint]};
  assert.equal(hasQualifiedOperatorHandoff(orientation,operator),true);
  for(const variant of [{...orientation,status:'blocked'},{...orientation,routes:[]},{...orientation,routes:[{...route,requiredClosure:{state:'blocked'}}]},{...orientation,routes:[{...route,endpointRolePointers:['other']}]},{...orientation,endpointRoles:[{...endpoint,endpointParty:'from'}]},{...orientation,endpointRoles:[{...endpoint,targetWorkspaceId:'other'}]},{...orientation,endpointRoles:[{...endpoint,resolution:{state:'unresolved'}}]}]) assert.equal(hasQualifiedOperatorHandoff(variant,operator),false);
  assert.equal(hasQualifiedOperatorHandoff(orientation,{...operator,state:'unknown'}),false);
  assert.equal(hasQualifiedOperatorHandoff(orientation,{...operator,recipientTargets:['other::.topics/roles/sigma.trace.md']}),false);
});

await test('Workspace import reserves a new child and never replaces an existing directory', async () => {
  const fs=await import('node:fs/promises'),os=await import('node:os');
  const {copyWorkspaceIntoNewChild,workspaceImportChildName}=await import('../dist/host/workspaceImport.js');
  const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'tiinex-import-test-'));
  try {
    const source=path.join(tmp,'source'),parent=path.join(tmp,'parent');
    await fs.mkdir(path.join(source,'.topics/.workspaces'),{recursive:true});
    await fs.mkdir(path.join(source,'empty'));
    await fs.writeFile(path.join(source,'raw.bin'),Buffer.from([0,255,1]));
    await fs.writeFile(path.join(source,'empty.bin'),Buffer.alloc(0));
    await fs.writeFile(path.join(source,'.topics/.workspaces/111.workspace.md'),'descriptor');
    await fs.mkdir(path.join(parent,'repo/.git'),{recursive:true});
    await fs.writeFile(path.join(parent,'repo/.git/HEAD'),'untouched');
    await fs.mkdir(path.join(parent,'111'));
    await fs.writeFile(path.join(parent,'111','existing'),'untouched');
    await assert.rejects(copyWorkspaceIntoNewChild(source,parent,'111'),/EEXIST/);
    assert.equal(await fs.readFile(path.join(parent,'111','existing'),'utf8'),'untouched');
    const target=await copyWorkspaceIntoNewChild(source,parent,'112');
    assert.equal(target,path.join(parent,'112'));
    assert.deepEqual(await fs.readFile(path.join(target,'raw.bin')),Buffer.from([0,255,1]));
    assert.equal((await fs.stat(path.join(target,'empty.bin'))).size,0);
    assert.ok((await fs.stat(path.join(target,'empty'))).isDirectory());
    assert.equal(await fs.readFile(path.join(parent,'repo/.git/HEAD'),'utf8'),'untouched');
    await assert.rejects(copyWorkspaceIntoNewChild(source,source,'child'),/destination-inside-source/);
    for(const id of ['../other','..','CON','name.','name:stream']) assert.throws(()=>workspaceImportChildName(id));
    await fs.mkdir(path.join(source,'.git'));
    await assert.rejects(copyWorkspaceIntoNewChild(source,parent,'113'),/unsupported-local-material/);
    await assert.rejects(fs.stat(path.join(parent,'113')),/ENOENT/);
    await fs.rm(path.join(source,'.git'),{recursive:true});
    if(process.platform!=='win32') { await fs.symlink(path.join(parent,'repo'),path.join(source,'link')); await assert.rejects(copyWorkspaceIntoNewChild(source,parent,'114'),/unsupported-local-material/); }
  } finally {await fs.rm(tmp,{recursive:true,force:true});}
});

await test('Additive Workspace merge preserves existing bytes and rejects conflicts or changed plans before writes', async () => {
  const fs=await import('node:fs/promises'),os=await import('node:os');
  const {planWorkspaceImportMerge,applyWorkspaceImportMerge}=await import('../dist/host/workspaceImport.js');
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'tiinex-merge-test-'));
  try {
    const source=path.join(root,'source'),target=path.join(root,'target');
    await fs.mkdir(path.join(source,'new'),{recursive:true});
    await fs.mkdir(path.join(target,'.git'),{recursive:true});
    await fs.writeFile(path.join(source,'same'),'same');
    await fs.writeFile(path.join(source,'new','binary'),Buffer.from([0,255,1]));
    await fs.writeFile(path.join(source,'empty'),Buffer.alloc(0));
    await fs.writeFile(path.join(target,'same'),'different');
    await fs.writeFile(path.join(target,'.git','HEAD'),'untouched');
    await fs.writeFile(path.join(target,'local'),'local work');
    const conflict=await planWorkspaceImportMerge(source,target);
    assert.deepEqual(conflict.conflicts,['same']);
    await assert.rejects(applyWorkspaceImportMerge(conflict),/merge-conflict/);
    await assert.rejects(fs.stat(path.join(target,'new')),/ENOENT/);
    await fs.writeFile(path.join(target,'same'),'same');
    const stale=await planWorkspaceImportMerge(source,target);
    await fs.writeFile(path.join(target,'empty'),'occupied');
    await assert.rejects(applyWorkspaceImportMerge(stale),/merge-plan-changed/);
    await assert.rejects(fs.stat(path.join(target,'new')),/ENOENT/);
    await fs.unlink(path.join(target,'empty'));
    await applyWorkspaceImportMerge(await planWorkspaceImportMerge(source,target));
    assert.deepEqual(await fs.readFile(path.join(target,'new','binary')),Buffer.from([0,255,1]));
    assert.equal((await fs.stat(path.join(target,'empty'))).size,0);
    assert.equal(await fs.readFile(path.join(target,'.git','HEAD'),'utf8'),'untouched');
    assert.equal(await fs.readFile(path.join(target,'local'),'utf8'),'local work');
    const done=await planWorkspaceImportMerge(source,target); assert.equal(done.additions.length,0); assert.equal(done.conflicts.length,0);
    await assert.rejects(planWorkspaceImportMerge(source,source),/overlapping/);
  } finally {await fs.rm(root,{recursive:true,force:true});}
});

await test('Standalone Outgoing and Handoff leaf actions bind the selected exact source', async () => {
  const {execFileSync}=await import('node:child_process');
  execFileSync(process.execPath,[path.join(HERE,'standalone-outgoing.behavior.cjs')],{stdio:'inherit'});
});

await test('Conversation conversion follows declared preservation and Parent, not sibling filenames; native toolbar and prefix policies stay distinct', async () => {
  const {conversationLeaves,nearestConversationCarrier}=await import('../dist/core/conversationContinuation.js');
  const {sameCarrierPrefix}=await import('../dist/core/carrierFilename.js');
  const base='.topics/conversations/';
  const item=(name,parent,markdown)=>({workspaceId:'111',path:base+name,parentTarget:parent,markdown,title:name});
  const root=item('001.trace.md','','## Preserved Material\n[Older](old.handoff-package.zip)');
  const mid=item('001-1.trace.md','001.trace.md','## Preserved Material\n### Attachment\n[Previous](prior.handoff-package.zip.docx)');
  const leaf=item('001-1-1.trace.md','001-1.trace.md','```md\n## Preserved Material\n[Fake](fake.handoff-package.zip)\n```\n## Preserved Material\n[Other](note.txt)\n## Interpretation Limits\n[Unrelated](outside.handoff-package.zip)');
  const sibling=item('001-2.trace.md','001.trace.md','## Preserved Material\n[Sibling](sibling.handoff-package.zip)');
  const artifacts=[root,mid,leaf,sibling];
  assert.deepEqual(conversationLeaves(artifacts).map(a=>a.path),[leaf.path,sibling.path]);
  assert.deepEqual(nearestConversationCarrier(artifacts,leaf),[base+'prior.handoff-package.zip.docx']);
  assert.deepEqual(nearestConversationCarrier(artifacts,sibling),[base+'sibling.handoff-package.zip']);
  assert.throws(()=>nearestConversationCarrier([root,leaf],leaf),/parent-unavailable/);
  assert.equal(sameCarrierPrefix('tiinex-core-001-1.handoff-package.zip','tiinex-core-002-anchor-to-sigma.handoff-package.zip'),true);
  assert.equal(sameCarrierPrefix('tiinex-core-001.handoff-package.zip','tiinex-chrome-001.handoff-package.zip'),false);
  assert.equal(sameCarrierPrefix('unknown.zip','unknown.zip'),false);
  const manifest=JSON.parse((await import('node:fs')).readFileSync(path.join(HERE,'../package.json'),'utf8'));
  const settings=manifest.contributes.configuration.properties;
  assert.equal(settings['tiinex.incoming.swapTabDuringReplace'].default,true);
  assert.equal(settings['tiinex.incoming.closePreviousPackagesWithSamePrefix'].default,false);
  assert.equal(settings['tiinex.workspaceDiscovery.autoRefresh'].default,true);
  const commands=manifest.contributes.commands;
  for(const [command,view] of [['tiinex.discovery.selectFolder','tiinex.discovery'],['tiinex.discoveryWorkspaces.selectFolder','tiinex.discoveryWorkspaces'],['tiinex.incoming.receiveWorkspace','tiinex.incoming'],['tiinex.outgoing.selectFolder','tiinex.outgoing']]) {
    assert.equal(commands.find(c=>c.command===command).icon,'$(folder-opened)');
    const row=manifest.contributes.menus['view/title'].find(c=>c.command===command);
    assert.equal(row.group,'navigation@80');assert.equal(row.when,'view == '+view);
  }
});

await test('Closed Workspace Discovery rows stay hidden until their own source changes', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const {createDeterministicStoredZip} = await import('../node_modules/@tiinex/core/src/tooling/portable/output/deterministic.zip.js');
  const {discoverStandaloneWorkspaces, WorkspaceDiscoveryDismissals} = await import('../dist/host/workspaceDiscovery.js');
  const root = await fs.mkdtemp(path.join(os.tmpdir(),'tiinex-discovery-close-'));
  try {
    const descriptor='.topics/.workspaces/111.workspace.md';
    const markdown='# Continuity Context\n\n- Current\n  - Current Schema: tiinex.workspace.v1\n\n---\n\n# 111\n';
    const dir=path.join(root,'111'), other=path.join(root,'other'), archive=path.join(root,'111.zip');
    for (const folder of [dir,other]) {
      await fs.mkdir(path.join(folder,'.topics/.workspaces'),{recursive:true});
      await fs.writeFile(path.join(folder,descriptor),markdown);
      await fs.mkdir(path.join(folder,'nested'),{recursive:true});
      await fs.writeFile(path.join(folder,'nested','raw.bin'),Buffer.from([1,2,3]));
    }
    const zip = value=>createDeterministicStoredZip([{name:descriptor,data:markdown},{name:'raw.bin',data:Buffer.from([value])}]);
    await fs.writeFile(archive,zip(1));
    const closed=new WorkspaceDiscoveryDismissals();
    const list=()=>discoverStandaloneWorkspaces(root);
    const names=async()=> (await closed.visible(await list())).map(c=>c.name).sort();
    const candidates=await list();
    await closed.close(candidates.find(c=>c.source===dir));
    await closed.close(candidates.find(c=>c.source===archive));
    assert.deepEqual(await names(),['other']);
    assert.deepEqual(await names(),['other']); // Refresh is not reopen.
    assert.equal(closed.affectsClosedDirectory(path.join(dir,'nested','raw.bin')),true);
    assert.equal(closed.affectsClosedDirectory(path.join(other,'nested','raw.bin')),false);
    assert.equal(closed.affectsClosedDirectory(path.join(dir,'.git','index')),false);
    await fs.mkdir(path.join(dir,'.git')); await fs.writeFile(path.join(dir,'.git','index'),'local git');
    await fs.writeFile(path.join(other,'nested','raw.bin'),'unrelated');
    assert.deepEqual(await names(),['other']);
    const nested=path.join(dir,'nested','raw.bin');
    const prior=await fs.stat(nested);
    await fs.writeFile(nested,Buffer.from([4,5,6]));
    await fs.utimes(nested,prior.atime,prior.mtime);
    assert.deepEqual(await names(),['111','other']);
    assert.equal(closed.affectsClosedDirectory(nested),false);
    await closed.close((await list()).find(c=>c.source===dir));
    await fs.rm(nested);
    assert.deepEqual(await names(),['111','other']);
    await closed.close((await list()).find(c=>c.source===dir));
    await fs.writeFile(nested,Buffer.alloc(0));
    assert.deepEqual(await names(),['111','other']);
    const newZip=zip(2); await fs.writeFile(archive,newZip);
    assert.deepEqual(await names(),['111','111.zip','other']);
    assert.deepEqual(await fs.readFile(archive),Buffer.from(newZip));
    assert.equal(await fs.readFile(path.join(dir,'.git','index'),'utf8'),'local git');
    await closed.clear(await list());
    assert.deepEqual(await names(),[]);
    await fs.writeFile(path.join(other,'nested','raw.bin'),'new content');
    assert.deepEqual(await names(),['other']);
    const later=path.join(root,'later');await fs.mkdir(path.join(later,'.topics/.workspaces'),{recursive:true});await fs.writeFile(path.join(later,descriptor),markdown);
    assert.deepEqual(await names(),['later','other']);
    const manifest=JSON.parse(await fs.readFile(path.join(HERE,'../package.json'),'utf8'));
    assert.equal(manifest.contributes.commands.find(c=>c.command==='tiinex.discoveryWorkspaces.close').icon,'$(close)');
    assert.equal(manifest.contributes.commands.find(c=>c.command==='tiinex.discoveryWorkspaces.clear').icon,'$(clear-all)');
    const clear=manifest.contributes.menus['view/title'].find(c=>c.command==='tiinex.discoveryWorkspaces.clear');
    assert.equal(clear.group,'navigation@50');assert.equal(clear.when,'view == tiinex.discoveryWorkspaces');
    const row=manifest.contributes.menus['view/item/context'].find(c=>c.command==='tiinex.discoveryWorkspaces.close');
    assert.equal(row.group,'inline@9'); assert.equal(row.when,'view == tiinex.discoveryWorkspaces && viewItem == tiinex.discoveryWorkspace');
    const controller=await fs.readFile(path.join(HERE,'../src/operatorTrees.ts'),'utf8');
    assert.match(controller,/register\('tiinex\.discoveryWorkspaces\.close'/);
    assert.match(controller,/if \(autoClear\) await this\.clearWorkspaceDiscovery\(\)/);
    assert.match(controller,/nested\.onDidCreate\(changed\); nested\.onDidChange\(changed\); nested\.onDidDelete\(changed\)/);
  } finally { await fs.rm(root,{recursive:true,force:true}); }
});

await test('Workspace Discovery expands directory and ZIP sources without receiving or packing', async () => {
  const {execFileSync}=await import('node:child_process');
  execFileSync(process.execPath,[path.join(HERE,'workspace-discovery-expansion.behavior.cjs')],{stdio:'inherit'});
});

await test('Workspace discovery has independent folders, pointerless intake and exact archive custody', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const {createDeterministicStoredZip} = await import('../node_modules/@tiinex/core/src/tooling/portable/output/deterministic.zip.js');
  const {discoverStandaloneWorkspaces, standaloneWorkspaceCandidate, withStandaloneWorkspaceRoots, verifyStandaloneArchiveCarrier} = await import('../dist/host/workspaceDiscovery.js');
  const {sha256File} = await import('../dist/host/zip.js');
  const {indexCarrierPackage, bindQualifiedCarrierWorkspaces} = await import('../dist/carrierIndex.js');
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'tiinex-standalone-workspace-test-'));
  try {
    const descriptor='.topics/.workspaces/111.workspace.md';
    const markdown='# Continuity Context\n\n- Current\n  - Current Schema: tiinex.workspace.v1\n\n---\n\n# 111\n';
    const members=[{name:descriptor,data:markdown},{name:'raw.bin',data:Buffer.from([0,255,1])},{name:'empty.bin',data:Buffer.alloc(0)}];
    const standalone=path.join(root,'111.zip'), dir=path.join(root,'directory');
    await fs.mkdir(path.join(dir,'.topics/.workspaces'),{recursive:true});
    for (const m of members) await fs.writeFile(path.join(dir,m.name),m.data);
    await fs.writeFile(standalone,createDeterministicStoredZip(members.map(m=>({...m,name:`111/${m.name}`}))));
    const outer=path.join(root,'candidate.handoff-package.zip'), inner=createDeterministicStoredZip(members);
    const artifactPath='001-3-workspace-111.workspace.md',archivePath='001-3-workspace-111.workspace.zip';
    await fs.writeFile(outer,createDeterministicStoredZip([{name:artifactPath,data:markdown},{name:archivePath,data:inner}]));
    const before=await sha256File(standalone);
    const discovered=await discoverStandaloneWorkspaces(root);
    assert.deepEqual(discovered.map(x=>x.name).sort(),['111.zip','directory']);
    await withStandaloneWorkspaceRoots([await standaloneWorkspaceCandidate(standalone)],async ([source])=>{
      assert.deepEqual([...source.archiveFiles.keys()].sort(),members.map(m=>m.name).sort());
      await verifyStandaloneArchiveCarrier(outer,[{workspaceId:'111',archivePath}],new Map([['111',source]]));
      const damaged=path.join(root,'damaged.zip');
      await fs.writeFile(damaged,createDeterministicStoredZip([{name:archivePath,data:createDeterministicStoredZip(members.map(m=>m.name==='raw.bin'?{...m,data:Buffer.from([0,255,2])}:m))}]));
      await assert.rejects(verifyStandaloneArchiveCarrier(damaged,[{workspaceId:'111',archivePath}],new Map([['111',source]])),/archive-bytes-changed/);
    });
    assert.equal(await sha256File(standalone),before);
    const bad=path.join(root,'outside.workspace.zip');
    await fs.writeFile(bad,createDeterministicStoredZip([{name:`111/${descriptor}`,data:markdown},{name:'unrelated.bin',data:'retained'}]));
    await assert.rejects(withStandaloneWorkspaceRoots([await standaloneWorkspaceCandidate(bad)],async()=>{}),/archive-material-outside-workspace/);
    const index=await indexCarrierPackage(outer);
    const bound=await bindQualifiedCarrierWorkspaces(index,[{workspaceId:'111',artifactPath,archivePath,bindingState:'verified'}]);
    assert.equal(bound.workspaces[0].workspaceId,'111');
    assert.equal(bound.workspaces[0].artifacts[0].id,`111::${descriptor}`);
    await assert.rejects(bindQualifiedCarrierWorkspaces(index,[]),/workspace-binding-cardinality/);
    const manifest=JSON.parse(await fs.readFile(path.join(HERE,'../package.json'),'utf8'));
    for (const [view,command] of [['tiinex.discovery','tiinex.discovery.selectFolder'],['tiinex.discoveryWorkspaces','tiinex.discoveryWorkspaces.selectFolder']]) assert.ok(manifest.contributes.menus['view/title'].some(item=>item.command===command&&item.when===`view == ${view}`));
    assert.ok(manifest.contributes.configuration.properties['tiinex.workspaceDiscovery.folder']);
  } finally {await fs.rm(root,{recursive:true,force:true});}
});

await test('Guided Entry offers only qualified explicit Role assignment modes without removing context choices', async () => {
  const {roleAllowsAssignment}=await import('../dist/core/roleAssignment.js');
  assert.equal(roleAllowsAssignment({assignmentQualification:'qualified',assignmentModes:['explicit-participation']},'explicit-session'),false);
  assert.equal(roleAllowsAssignment({assignmentQualification:'qualified',assignmentModes:['explicit-session']},'explicit-session'),true);
  assert.equal(roleAllowsAssignment({assignmentQualification:'unresolved',assignmentModes:[]},'explicit-participation'),false);
  assert.equal(roleAllowsAssignment({},'explicit-session'),true); // older Core: final render gate remains authoritative
  const tree=await (await import('node:fs/promises')).readFile(path.join(HERE,'../src/operatorTrees.ts'),'utf8');
  assert.match(tree,/primaryCandidates = candidates.filter/);
  assert.match(tree,/groupPartyReferenceCandidates\(available, roleWorkspaces\)/);
  assert.match(tree,/projectWorkspaceCarrierEntry\(runtime, item.packagePath/);
});

await test('Newly created Parent refreshes its own Core catalog and exact selection stays fail-closed', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '../src/operatorTrees.ts'), 'utf8');
  const authoring = await fs.readFile(path.resolve(HERE, '../src/authoring.ts'), 'utf8');
  const selected = tree.slice(tree.indexOf('private async parentArtifactForResource('), tree.indexOf('private async targetDirectoryForResource('));
  const create = tree.slice(tree.indexOf('private async createAuthoredArtifact('), tree.indexOf('private authoringDiscoverySources('));
  assert.match(authoring, /export function invalidateArtifactAuthoringCatalog\(extensionPath: string, root: string\)/);
  assert.match(authoring, /authoringCatalogCache\.delete\(authoringCatalogCacheKey\(extensionPath, root\)\)/);
  assert.match(create, /writePreparedArtifactDraft\(this\.extensionPath, draft\);[\s\S]*?invalidateArtifactAuthoringCatalog\(this\.extensionPath, root\)/);
  assert.match(selected, /if \(!exact\) \{[\s\S]*?invalidateArtifactAuthoringCatalog\(this\.extensionPath, root\);[\s\S]*?await loadArtifactAuthoringCatalog\(this\.extensionPath, root\)/);
  assert.ok(selected.indexOf('if (!exact) throw new Error(`tiinex.authoring.selected-parent-unqualified:') > selected.indexOf('const refreshed = await loadArtifactAuthoringCatalog'), 'miss must still fail closed after one qualified retry');
  assert.match(selected, /const relative = normalizePath\(path\.relative\(root, resource\.fsPath\)\)/);
  assert.match(selected, /catalog\.parents\.find\(/);
});

await test('Attach to Form accepts only Core-qualified file fields, preserving section routing and append meaning', async () => {
  const model = { sections: [
    { key: 'Evidence Material', label: 'Evidence Material', fields: [
      { key: 'Material', label: 'Material', affordance: { control: 'workspace-file-reference-picker', append: true } },
      { key: 'Material Kind', label: 'Material Kind', affordance: { control: 'reference-picker' } }
    ] },
    { key: 'Other', label: 'Other', fields: [{ key: 'Reference', label: 'Reference', affordance: { control: 'workspace-file-reference-picker' } }] }
  ] };
  assert.deepEqual(qualifiedFileAttachmentFields(model), [
    { sectionKey: 'Evidence Material', fieldKey: 'Material', label: 'Evidence Material → Material', append: true },
    { sectionKey: 'Other', fieldKey: 'Reference', label: 'Other → Reference', append: false }
  ]);
  assert.deepEqual(qualifiedFileAttachmentFields({ sections: [{ key: 'T', label: 'T', fields: [{ key: 'a', label: 'a' }] }] }), []);
});

await test('Incoming qualified preview runs before local review comparison; queued reviews serialize and ignore closed packages', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '../src/operatorTrees.ts'), 'utf8');
  const incoming = tree.slice(tree.indexOf('private async setIncoming('), tree.indexOf('private async groundIncomingHandoff('));
  const firstPreview = incoming.indexOf('await this.autoShowIncomingPartyHandoff(state, lookup)');
  const enqueue = incoming.indexOf('this.queueIncomingReviewReadiness(state)', firstPreview);
  assert.ok(firstPreview > 0 && enqueue > firstPreview, 'Qualified preview must precede local comparison scheduling');
  assert.doesNotMatch(incoming.slice(0, firstPreview), /await this.refreshIncomingReviewReadiness\(state\)/);
  assert.match(incoming, /resolveOperatorParty\(this\.extensionPath, undefined, \(\) => this\.localWorkspaceChoices\(\)\)/);
  assert.match(incoming, /this\.config\(\)\.get<'no' \| 'ask' \| 'yes'>\('incoming\.autoShowPartyHandoff', 'ask'\) === 'no' \? undefined/);

  const scheduler = new IncomingReviewScheduler();
  let current = true;
  const events = [];
  let releaseFirst;
  const holdFirst = new Promise((resolve) => { releaseFirst = resolve; });
  scheduler.enqueue(() => current, async () => { events.push('first-start'); await holdFirst; events.push('first-finished'); }, () => events.push('first-rendered'), () => events.push('first-failed'));
  scheduler.enqueue(() => true, async () => { events.push('second-start'); }, () => events.push('second-rendered'), () => events.push('second-failed'));
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(events, ['first-start'], 'Comparison must be serial, never running 17 Core comparisons concurrently');
  current = false;
  releaseFirst();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(events, ['first-start', 'first-finished', 'second-start', 'second-rendered'], 'Closed/old package may not repaint on settlement');

  scheduler.enqueue(() => true, async () => { throw new Error('unavailable'); }, () => events.push('failure-rendered'), () => events.push('failure-reported'));
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(events.slice(-2), ['failure-reported', 'failure-rendered']);
});

await test('Outgoing qualified source selection avoids global operator-context identity and preserves fail-closed mapping', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '../src/operatorTrees.ts'), 'utf8');
  const start = tree.indexOf('private async selectOutgoingWorkspaces(');
  const finish = tree.indexOf('type SourceItem', start);
  assert.ok(start > 0 && finish > start);
  const qualification = tree.slice(start, finish);
  assert.match(qualification, /this\.localWorkspaceChoices\(\)/);
  assert.match(tree, /private async localWorkspaceChoices[\s\S]*?loadQualifiedLocalWorkspaceChoices\(this\.extensionPath\)/);
  assert.doesNotMatch(qualification, /loadLocalWorkspaceChoices\(this\.extensionPath\)/);
  const duplicate = [
    { workspaceId: 'business', root: '/repos/business' },
    { workspaceId: 'business', root: '/repos/alternate-business' }
  ];
  assert.throws(() => exactIncomingWorkspaceMap(duplicate), /workspace-id-ambiguous:business/);
});

await test('Incoming startup projects Loading without blocking activation or resurrecting cancelled roots', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '../src/operatorTrees.ts'), 'utf8');
  const start = tree.slice(tree.indexOf('async start(): Promise<void>'), tree.indexOf('async openIncoming('));
  assert.match(start, /this\.primeIncomingRestore\(\);/);
  assert.match(start, /void this\.restoreIncomingQueue\(\)/);
  assert.doesNotMatch(start, /await this\.restoreIncomingQueue\(\)/);
  assert.match(tree, /epoch !== this\.incomingRestoreEpoch/);
  assert.match(tree, /if \(!this\.incomingPending\.has\(packagePath\)\) continue/);
  const queued = incomingRestorationEntries([
    { packagePath: '/tmp/incoming.zip', reviewDecision: 'accepted' },
    { packagePath: '/tmp/incoming.zip', reviewDecision: 'rejected' },
    { packagePath: '   ' },
    { packagePath: '/tmp/other.zip', reviewDecision: 'rejected' }
  ]);
  assert.deepEqual(queued.map((item) => item.filename), ['incoming.zip', 'other.zip']);
  assert.deepEqual(queued.map((item) => item.reviewDecision), ['accepted', 'rejected']);
});

await test('Operator Party bounded projections run independently with stable order and bounded concurrency', async () => {
  const fs = await import('node:fs/promises');
  const party = await fs.readFile(path.resolve(HERE, '../src/operatorParty.ts'), 'utf8');
  assert.match(party, /orderedBoundedMap\(choices, 3,/);
  assert.match(party, /loadOperatorPartySurfaceForSources\(extensionPath, \[\{ workspaceId: choice\.workspaceId, root: choice\.root \}\]\)/);
  const builder = await fs.readFile(path.resolve(HERE, '../src/packageBuilder.ts'), 'utf8');
  assert.match(builder, /loadPartyReferenceChoicesForSources[\s\S]*?orderedBoundedMap\(explicit, 3, \(source\) => loadPartyReferenceChoicesForSources\(extensionPath, \[source\]\)\)/);
  assert.match(builder, /loadPartyAuthoringReferenceChoicesForSources[\s\S]*?orderedBoundedMap\(explicit, 3, \(source\) =>[\s\S]*?\[source\], currentRoleLeavesOnly\)/);
  let active = 0;
  let peak = 0;
  const values = await orderedBoundedMap([12, 3, 7, 1], 2, async (delay, index) => {
    active += 1; peak = Math.max(peak, active);
    await new Promise((resolve) => setTimeout(resolve, delay));
    active -= 1;
    return index;
  });
  assert.deepEqual(values, [0, 1, 2, 3]);
  assert.equal(peak, 2);
  await assert.rejects(orderedBoundedMap([], 0, async (value) => value), /invalid-parallelism/);
});

await test('Replace defers optional Merge proof until requested; actual Merge and mutation remain qualified', async () => {
  for (const stage of ['yes','no']) for (const clean of [true,false]) for (const branchDiffers of [true,false]) {
    assert.equal(incomingNeedsMergeAnalysis('merge'),true);
    assert.equal(incomingNeedsMergeAnalysis('replace'),false);
    assert.equal(incomingCanRequestPreserve(stage,clean,branchDiffers),stage==='no' && !clean && !branchDiffers);
  }
  const fs = await import('node:fs/promises');
  const apply = await fs.readFile(path.resolve(HERE,'../src/incomingApply.ts'),'utf8');
  const plan = apply.slice(apply.indexOf('async function preparePlan('),apply.indexOf('async function copyIncomingFiles('));
  assert.match(plan,/safePreserveMerge: false/);
  assert.match(plan,/if \(incomingNeedsMergeAnalysis\(strategy\)\) await analyze\(localInventory\)/);
  assert.match(plan,/chooseDirtyResolution\(plan, async \(\) => \{[\s\S]*?await analyze\(freshInventory\)/);
  assert.match(plan,/preOperationIgnoredPaths = await ignoredPaths/);
  assert.match(plan,/plan.mutationPrecondition = await mutationPrecondition/);
  const exact = apply.slice(apply.indexOf('async function exactIncomingCommit('),apply.indexOf('async function chooseStrategy('));
  assert.ok(exact.indexOf('!tree.has(file)') < exact.indexOf('await hashSnapshotForRepository'));
  assert.match(exact,/checkedCommits.has\(commit\)/);
  const {createRequire} = await import('node:module');
  await createRequire(import.meta.url)('./incomingApplyPerformance.behavior.cjs').run();
});

await test('indexed path overlap and file union preserve the prior collision semantics', async () => {
  const norm = s => String(s || '').replace(/\\/g,'/').replace(/^\.\//,'').replace(/^\/+|\/+$/g,'');
  const overlap = (a,b) => !!a && !!b && (a===b || a.startsWith(`${b}/`) || b.startsWith(`${a}/`));
  const sample = ['a','a/b','a/b/c','ab','ab/c','A','a//d','x/y','x','x/yz','./a/b','a\\b','z/','', 'q/å'];
  for (let seed=0; seed<100; seed++) {
    const pick = (offset) => sample.filter((_,i) => (Math.imul(i+offset+1,seed+7) % 17) < 7);
    const input={localFiles:pick(0),localDirectories:pick(1),localSymlinks:pick(2),incomingFiles:pick(3),ignoredPaths:pick(4),exactOverlapPaths:pick(5)};
    const f=input.localFiles.map(norm).filter(Boolean),d=input.localDirectories.map(norm).filter(Boolean),sy=input.localSymlinks.map(norm).filter(Boolean),i=input.incomingFiles.map(norm).filter(Boolean),ig=input.ignoredPaths.map(norm),ex=input.exactOverlapPaths.map(norm);
    const expected={writes:[],conflicts:[],blockedConflicts:[]};
    for (const p of new Set(i)) {
      if (ig.includes(p)) continue;
      if (sy.some(q=>overlap(q,p)) || d.includes(p) || f.some(q=>p.startsWith(`${q}/`))) expected.blockedConflicts.push(p);
      else if (!f.includes(p)) expected.writes.push(p);
      else if (!ex.includes(p)) expected.conflicts.push(p);
    }
    for (const bucket of Object.values(expected)) bucket.sort();
    assert.deepEqual(planIncomingFileUnion(input),expected);
    const indexed=incomingPathOverlapIndex(input.localSymlinks);
    for (const p of sample) assert.equal(indexed(p),sy.some(q=>overlap(q,norm(p))));
  }
});

await test('Independent workspace projection accepts only ordered per-root receipts; legacy combined results are not authority', async () => {
  const roots = [path.resolve('example-one'), path.resolve('example-two')];
  const runtime = {root: path.resolve('.'), entrypoint:'tools/tiinex-portable.mjs', nodeExecutable:process.execPath, dispose:async()=>{}};
  const result = {schema:'tiinex.portable.operation.result.v1',operation:'project-workspace-package-sources',resultSchema:'tiinex.portable.workspace-package-sources.v1',status:'ready',candidates:[],findings:[]};
  const receipt = {schema:'tiinex.portable.independent-workspace-package-sources.v1',status:'ready',roots:roots.map(root=>({root,result,elapsedMs:1}))};
  let calls=0;
  const runner = (value) => async (command,args) => {
    calls++;
    assert.deepEqual(args,[runtime.entrypoint,'project-workspace-package-sources',...roots,'--independent-roots','--compact','--phase-timing']);
    return {code:0,stdout:JSON.stringify(value),stderr:''};
  };
  assert.deepEqual(await projectIndependentWorkspacePackageSources(runtime,roots,runner(receipt)),receipt.roots);
  assert.equal(await projectIndependentWorkspacePackageSources(runtime,roots,runner(result)),null);
  await assert.rejects(projectIndependentWorkspacePackageSources(runtime,roots,runner({...receipt,roots:[...receipt.roots].reverse()})), /independent-root-receipt-invalid/);
  await assert.rejects(projectIndependentWorkspacePackageSources(runtime,roots,runner({...receipt,roots:[receipt.roots[0]]})), /independent-receipt-invalid/);
  await assert.rejects(projectIndependentWorkspacePackageSources(runtime,roots,runner({...receipt,roots:[receipt.roots[0],{root:roots[1],result:{...result,candidates:undefined}}]})), /independent-root-receipt-invalid/);
  assert.equal(calls,5);
  const fs = await import('node:fs/promises');
  const apply = await fs.readFile(path.resolve(HERE,'../src/incomingApply.ts'),'utf8');
  const body = apply.slice(apply.indexOf('export async function applyIncomingWorkspaces'));
  assert.ok(body.indexOf('vscode.window.withProgress') < body.indexOf('await prepareHostCoreRuntime'));
  const tree = await fs.readFile(path.resolve(HERE,'../src/operatorTrees.ts'),'utf8');
  assert.match(tree,/title: 'Tiinex preparing Incoming review'[\s\S]*?return this.guardIncomingSource\(state\)/);
});

await test('Incoming Workspace source discovery is bounded, ordered and still rejects ambiguous qualified identities', async () => {
  const fs = await import('node:fs/promises');
  const builder = await fs.readFile(path.resolve(HERE, '../src/packageBuilder.ts'), 'utf8');
  const functionBody = builder.slice(builder.indexOf('export async function loadIncomingLocalWorkspaceChoices'), builder.indexOf('export async function loadQualifiedLocalWorkspaceChoices'));
  assert.match(functionBody, /orderedBoundedMap\(roots, 3, async \(root\) =>/);
  assert.match(functionBody, /projectWorkspacePackageSources\(runtime, \[root\]\)/);
  assert.match(functionBody, /const choices = rootChoices\.flat\(\)/);
  assert.match(functionBody, /exactIncomingWorkspaceMap\(choices\)/);
  const roots = ['/repo/a', '/repo/b', '/repo/c', '/repo/d'];
  const delays = [20, 2, 8, 1];
  let running = 0;
  let maxRunning = 0;
  const results = await orderedBoundedMap(roots, 3, async (root, index) => {
    running++;
    maxRunning = Math.max(maxRunning, running);
    await new Promise((resolve) => setTimeout(resolve, delays[index]));
    running--;
    return qualifiedIncomingRootChoices(root, [{ workspaceId: `ws${index}`, workspaceTargetPath: `.topics/.workspaces/ws${index}.workspace.md`, rootPath: '.' }]);
  });
  assert.equal(maxRunning, 3);
  const flattened = results.flat();
  assert.deepEqual(flattened.map((x) => x.workspaceId), ['ws0', 'ws1', 'ws2', 'ws3']);
  assert.equal(exactIncomingWorkspaceMap(flattened).size, 4);
  assert.throws(() => exactIncomingWorkspaceMap([...flattened, { ...flattened[0], root: '/different-root' }]), /workspace-id-ambiguous:ws0/);
});

await test('Incoming automatic role preview lazily reuses prefetched qualified Workspace sources', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '../src/operatorTrees.ts'), 'utf8');
  const party = await fs.readFile(path.resolve(HERE, '../src/operatorParty.ts'), 'utf8');
  const autoShow = tree.slice(tree.indexOf('private async autoShowIncomingPartyHandoff'), tree.indexOf('private async openRouteHandoff'));
  assert.match(autoShow, /resolveOperatorParty\(this\.extensionPath, undefined, \(\) => this\.localWorkspaceChoices\(\)\)/);
  assert.match(party, /qualifiedChoices \? qualifiedChoices\(\) : loadQualifiedLocalWorkspaceChoices\(extensionPath\)/);
  assert.match(party, /return resolvedPartyFromQualifiedSurface\(value, surface\)/);
  assert.match(tree, /pickOperatorParty\(this\.extensionPath, \(\) => this\.localWorkspaceChoices\(\)\)/);
  const check = party.slice(party.indexOf('export async function resolveOperatorParty'), party.indexOf('export async function pickOperatorParty'));
  assert.ok(check.indexOf('if (!raw)') < check.indexOf('qualifiedChoices ? qualifiedChoices()'), 'No Party must not start discovery');
  assert.ok(check.indexOf('if (manual.manual)') < check.indexOf('qualifiedChoices ? qualifiedChoices()'), 'Manual Party must not start discovery');
});

await test('Incoming maps 17 Core-qualified per-root Workspace identities 1:1 with relative rootPath, not path guesses', async () => {
  const ids = ['app','business','cli','core','docs','extension-chrome','interop-native','interop-openai','native','provider-github','provider-native','runtime-native','site','verse-atlas','verse-native','verse-playthings','vscode'];
  const all = [];
  for (const id of ids) {
    const root = path.resolve('/repos/Tiinex', id); // exact root from host caller
    const projected = [
      { workspaceId: id, workspaceTargetPath: `.topics/.workspaces/tiinex-${id}.workspace.md`, rootPath: '.', repository: `Tiinex/${id}`, sourceKind: 'local-directory' },
      { workspaceId: `${id}-nested`, workspaceTargetPath: `fixtures/.topics/.workspaces/tiinex-${id}-nested.workspace.md`, rootPath: 'fixtures' }
    ];
    const selected = qualifiedIncomingRootChoices(root, projected);
    assert.equal(selected.length, 1, `${id} should select only its exact top-level artifact`);
    assert.equal(selected[0].workspaceId, id);
    assert.equal(selected[0].root, root);
    all.push(...selected);
  }
  const byId = exactIncomingWorkspaceMap(all);
  assert.equal(byId.size, 17);
  for (const id of ids) assert.equal(byId.get(id).root, path.resolve('/repos/Tiinex', id));
});

await test('Incoming mapping respects renamed roots, rejects foreign host paths and fails closed on ambiguous identities', async () => {
  const root = path.resolve('/private/renamed-Tiinex/workspace-actual');
  const exact = { workspaceId: 'app', workspaceTargetPath: '.topics/.workspaces/tiinex-app.workspace.md', rootPath: '.', repository: 'Tiinex/app' };
  const renamed = qualifiedIncomingRootChoices(root, [exact]);
  assert.equal(renamed.length, 1);
  assert.equal(renamed[0].root, root);
  assert.deepEqual(qualifiedIncomingRootChoices(root, [{ ...exact, hostRoot: '/foreign/workspace' }]), []);
  assert.equal(qualifiedIncomingRootChoices(root, [{ ...exact, hostRoot: root }]).length, 1);
  assert.deepEqual(qualifiedIncomingRootChoices(root, []), []); // missing Workspace stays unmatched
  assert.deepEqual(qualifiedIncomingRootChoices(root, [
    { ...exact, workspaceId: 'app-alternative', workspaceTargetPath: '.topics/.workspaces/other.workspace.md' },
    { ...exact, workspaceId: 'app-second', workspaceTargetPath: '.topics/.workspaces/also-other.workspace.md' }
  ]), []); // ambiguous direct artifacts cannot become arbitrary choices
  assert.throws(() => exactIncomingWorkspaceMap([
    renamed[0], { ...renamed[0], root: path.resolve('/other/qualified-repository') }
  ]), /tiinex.incoming.workspace-id-ambiguous:app/);
});

await test('Operator Party scopes a qualified target to its exact Workspace and never conflates open roots', async () => {
  const choices = [
    { workspaceId: 'business', root: '/repos/Tiinex/business' },
    { workspaceId: 'vscode', root: '/repos/Tiinex/extension-vscode' },
    { workspaceId: 'native', root: '/repos/Tiinex/native' }
  ];
  assert.deepEqual(scopedOperatorPartySources(choices, 'business::.topics/roles/anchor.trace.md'), [choices[0]]);
  assert.deepEqual(scopedOperatorPartySources(choices, 'missing::.topics/roles/anchor.trace.md'), []);
  assert.deepEqual(scopedOperatorPartySources(choices, 'legacy-target-without-workspace-id'), choices);
  const fs = await import('node:fs/promises');
  const party = await fs.readFile(path.resolve(HERE, '../src/operatorParty.ts'), 'utf8');
  assert.match(party, /loadQualifiedLocalWorkspaceChoices\(extensionPath\)/);
  assert.doesNotMatch(party, /loadLocalWorkspaceChoices\(extensionPath\)/);
  assert.match(party, /loadOperatorPartySurfaceForSources\(extensionPath, \[\{ workspaceId: choice\.workspaceId, root: choice\.root \}\]\)/);
});

await test('Incoming packageBuilder does not conflate Core rootPath with a host repository path', async () => {
  const fs = await import('node:fs/promises');
  const builder = await fs.readFile(path.resolve(HERE, '../src/packageBuilder.ts'), 'utf8');
  assert.match(builder, /qualifiedIncomingRootChoices\(root, projected\.candidates \|\| \[\]\)/);
  const fn = builder.slice(builder.indexOf('export async function loadIncomingLocalWorkspaceChoices'), builder.indexOf('export async function loadLocalWorkspaceChoices'));
  assert.doesNotMatch(fn, /sameRepositoryRoot\(String\(item\.(?:rootPath|localRepository)/);
  assert.match(fn, /exactIncomingWorkspaceMap\(choices\)/);
});

await test('Incoming Replace consumes the same per-root qualification as Incoming preview', async () => {
  const fs = await import('node:fs/promises');
  const apply = await fs.readFile(path.resolve(HERE, '../src/incomingApply.ts'), 'utf8');
  const builder = await fs.readFile(path.resolve(HERE, '../src/packageBuilder.ts'), 'utf8');
  assert.match(apply, /import \{ loadIncomingLocalWorkspaceChoices, PackageWorkspaceChoice \} from '\.\/packageBuilder'/);
  const body = apply.slice(apply.indexOf('export async function applyIncomingWorkspaces'));
  assert.match(body, /const locals = await loadIncomingLocalWorkspaceChoices\(extensionPath, runtime\)/);
  assert.doesNotMatch(body, /loadLocalWorkspaceChoices\(extensionPath\)/);
  assert.match(builder, /export async function loadIncomingLocalWorkspaceChoices[\s\S]*?projectWorkspacePackageSources\(runtime, \[root\]\)/);
  assert.match(builder, /exactIncomingWorkspaceMap\(choices\)/); // fail closed on real collisions
});

await test('New Artifact schema picker ignores an unrelated unversioned VS Code root without guessing Workspace identity', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '../src/operatorTrees.ts'), 'utf8');
  const builder = await fs.readFile(path.resolve(HERE, '../src/packageBuilder.ts'), 'utf8');
  const authoring = tree.slice(tree.indexOf('  private async localWorkspaceChoices(force = false)'), tree.indexOf('  private async pickLocalAuthoringWorkspace()'));
  assert.match(authoring, /loadQualifiedLocalWorkspaceChoices\(this\.extensionPath\)/);
  assert.doesNotMatch(authoring, /loadLocalWorkspaceChoices\(this\.extensionPath\)/);
  assert.match(builder, /export async function loadQualifiedLocalWorkspaceChoices[\s\S]*?return loadIncomingLocalWorkspaceChoices\(extensionPath\)/);
  const valid = qualifiedIncomingRootChoices('/repos/project/core', [{ workspaceId: 'core', rootPath: '.', workspaceTargetPath: '.topics/.workspaces/tiinex-core.workspace.md' }]);
  const plain = qualifiedIncomingRootChoices('/repos/project/Unversioned', []);
  assert.equal(valid.length, 1);
  assert.deepEqual(plain, []);
  assert.equal(exactIncomingWorkspaceMap([...valid, ...plain]).size, 1);
  assert.throws(() => exactIncomingWorkspaceMap([...valid, ...valid]), /workspace-id-ambiguous/);
});

await test('Incoming source status distinguishes current, changed and missing carriers without resurrecting stale qualification', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-incoming-source-test-'));
  const file = path.join(root, 'source.handoff-package.zip');
  try {
    await fs.writeFile(file, 'A');
    const qualified = await fs.stat(file);
    const identity = { packagePath: file, bytes: qualified.size, mtimeMs: qualified.mtimeMs };
    assert.equal(await incomingSourceStatus(identity), 'current');
    await fs.writeFile(file, 'B-more-bytes');
    assert.equal(await incomingSourceStatus(identity), 'changed');
    await fs.unlink(file);
    assert.equal(await incomingSourceStatus(identity), 'missing');
    assert.match(incomingSourceUnavailableMessage('missing'), /Restore it and refresh Incoming/);
    await fs.writeFile(file, 'A');
    // Restoration requires requalification even if the user restores identical
    // contents. The caller never treats a stored receipt as authority.
    assert.equal(await incomingSourceStatus({ ...identity, mtimeMs: -1 }), 'changed');
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});

await test('Incoming activation, independent local comparison, retry and preview have separate fail-closed boundaries', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '../src/operatorTrees.ts'), 'utf8');
  const builder = await fs.readFile(path.resolve(HERE, '../src/packageBuilder.ts'), 'utf8');
  assert.match(tree, /private async refreshIncomingReviewReadiness[\s\S]*?state\.reviewReady = false;[\s\S]*?catch \(error\)/);
  assert.match(tree, /if \(await incomingSourceStatus\(state\.index\) !== 'current'\) continue;[\s\S]*?await this\.autoShowIncomingPartyHandoff\(state\);[\s\S]*?this\.incomingPreviewRetryPaths\.delete\(key\)/);
  assert.match(tree, /loadIncomingLocalWorkspaceChoices\(this\.extensionPath\)/);
  assert.match(builder, /loadIncomingLocalWorkspaceChoices[\s\S]*?projectWorkspacePackageSources\(runtime, \[root\]\)/);
  assert.match(tree, /this\.incomingPending\.clear\(\);[\s\S]*?for \(const \[key, value\] of blocked\)/);
  assert.match(tree, /private async guardIncomingSource[\s\S]*?this\.incomingPending\.set/);
});

await test('carrier filename collision, transport identity and Major frontier decisions stay behind the shared Core operation seam', async () => {
  const runtime = { root: '/core', entrypoint: '/core/tools/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => {} };
  const calls = [];
  const runner = async (command, args) => {
    calls.push({ command, args });
    if (args.includes('project-handoff-carrier-output-collision')) return { code: 0, stdout: JSON.stringify({ status: 'ready', state: 'collision-suffixed', filename: 'tiinex-core-002 (1).handoff-package.zip', collisionInstance: 2 }), stderr: '' };
    return { code: 0, stdout: JSON.stringify({ status: 'ready', state: 'ready', selected: { packagePath: '/out/002.zip', dimension: '002' }, nextMajorDimension: '003' }), stderr: '' };
  };
  const collision = await projectHandoffCarrierOutputCollision(runtime, 'tiinex-core-002.handoff-package.zip', ['tiinex-core-002.handoff-package.zip'], runner);
  assert.equal(collision.filename, 'tiinex-core-002 (1).handoff-package.zip');
  const frontier = await projectHandoffCarrierMajorFrontier(runtime, 'tiinex-core', [{ packagePath: '/out/002.zip', filename: 'tiinex-core-002.handoff-package.zip', packageSha256: 'a'.repeat(64), carrierLineage: { prefix: 'tiinex-core', dimension: '002' } }], runner);
  assert.equal(frontier.nextMajorDimension, '003');
  assert.ok(calls.some((call) => call.args.includes('project-handoff-carrier-output-collision')));
  assert.ok(calls.some((call) => call.args.includes('project-handoff-carrier-major-frontier')));
});

await test('bootstrap replacement filename allocation and Transport title wiring stay deterministic and host-bounded', async () => {
  assert.equal(nextBootstrapReplacementFilename([]), 'tiinex-bootstrap-replacement-001.handoff-package.zip');
  assert.equal(nextBootstrapReplacementFilename(['tiinex-bootstrap-replacement-001.handoff-package.zip', 'other.zip', 'tiinex-bootstrap-replacement-007.handoff-package.zip']), 'tiinex-bootstrap-replacement-008.handoff-package.zip');
  assert.equal(nextEmptyHandoffFilename([]), 'tiinex-empty-001.handoff-package.zip');
  assert.equal(nextEmptyHandoffFilename(['tiinex-empty-001.handoff-package.zip', 'tiinex-bootstrap-replacement-050.handoff-package.zip', 'tiinex-empty-009.handoff-package.zip']), 'tiinex-empty-010.handoff-package.zip');
  assert.equal(bootstrapOnlyCarrierKind('tiinex-empty-010.handoff-package.zip'), 'empty');
  assert.equal(bootstrapOnlyCarrierKind('tiinex-bootstrap-replacement-050.handoff-package.zip'), 'replacement');
  assert.equal(bootstrapOnlyCarrierKind('tiinex-bootstrap-replacement.handoff-package.zip'), 'replacement');
  assert.equal(bootstrapOnlyCarrierKind('tiinex-029.handoff-package.zip'), '');
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  const bootstrapSource = await fs.readFile(path.join(root, 'src', 'tiinex', 'bootstrap.ts'), 'utf8');
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  assert.match(tree, /manufactureHandoffPackage/);
  assert.match(tree, /--carrier-mode', 'bootstrap'/);
  assert.match(tree, /--bootstrap-replacement/);
  assert.match(tree, /register\('tiinex\.transport\.buildEmptyHandoff'/);
  assert.match(tree, /buildBootstrapCarrier\('empty'\)/);
  assert.match(tree, /kind === 'replacement' \? \['--bootstrap-replacement'\] : \[\]/);
  assert.match(bootstrapSource, /selectedBootstrapContentRoots/);
  assert.match(tree, /--content-sources/);
  assert.match(bootstrapSource, /state\?\.contentPackages/);
  assert.match(tree, /this\.outgoingFolder\(\) \|\| await this\.selectOutgoingFolder/);
  assert.match(tree, /transportPackageBootstrapReplacement/);
  assert.match(tree, /transportPackageBootstrapOnly/);
  assert.match(tree, /item\.genericTransportText/);
  const commands = manifest.contributes?.commands || [];
  const command = (id) => commands.find((item) => item.command === id);
  assert.equal(command('tiinex.transport.buildBootstrapReplacement')?.icon, '$(file-zip)');
  assert.equal(command('tiinex.transport.buildBootstrapReplacement')?.enablement, '!tiinex.transport.bootstrapCarrierBuilding');
  assert.equal(command('tiinex.transport.buildEmptyHandoff')?.title, 'Build Empty Handoff Package');
  assert.equal(command('tiinex.transport.buildEmptyHandoff')?.enablement, '!tiinex.transport.bootstrapCarrierBuilding');
  assert.equal(command('tiinex.transport.copyText')?.icon, '$(arrow-right)');
  assert.equal(command('tiinex.transport.copyBootstrapReplacementText'), undefined);
  const titles = manifest.contributes?.menus?.['view/title'] || [];
  assert.ok(titles.some((item) => item.command === 'tiinex.transport.buildBootstrapReplacement' && item.when === 'view == tiinex.transport'));
  assert.ok(titles.some((item) => item.command === 'tiinex.transport.buildEmptyHandoff' && item.when === 'view == tiinex.transport'));
  assert.ok(!titles.some((item) => item.command === 'tiinex.transport.copyText'), 'Copy Transport Text belongs to the replacement package row, not the Transport title');
  const rows = manifest.contributes?.menus?.['view/item/context'] || [];
  assert.ok(rows.some((item) => item.command === 'tiinex.transport.copyText' && item.when === 'view == tiinex.transport && viewItem == tiinex.transportPackageBootstrapReplacement'));
  assert.ok(rows.some((item) => item.command === 'tiinex.transport.copyText' && item.when === 'view == tiinex.transport && viewItem == tiinex.transportPackageBootstrapOnly'));
  assert.ok(rows.some((item) => item.command === 'tiinex.transport.copyPackage' && item.when === 'view == tiinex.transport && viewItem == tiinex.transportPackageBootstrapOnly'));
  assert.ok(rows.some((item) => item.command === 'tiinex.transport.close' && item.when === 'view == tiinex.transport && viewItem == tiinex.transportPackageBootstrapOnly'));
  assert.ok(!rows.some((item) => item.command === 'tiinex.transport.guidedEntry' && String(item.when || '').includes('tiinex.transportPackageBootstrapReplacement')), 'Bootstrap replacement rows must not expose Guided Entry');
  assert.ok(rows.some((item) => item.command === 'tiinex.transport.guidedEntry' && item.when === 'view == tiinex.transport && viewItem == tiinex.transportPackageBootstrapOnly'), 'Empty bootstrap-only rows should expose Guided Entry and WHERE selection');
});

await test('participant projection exposes only exact Core-qualified semantic Role material', async () => {
  const receipt = {
    status: 'ready', transportExecutable: true, activeSpeakerLabel: 'host-local-only', findings: [],
    plan: { requirements: { participantRoles: [{
      requirementName: 'Reviewer',
      referenceTarget: 'business::.topics/roles/reviewer.role.md',
      targetWorkspaceId: 'business',
      targetPath: '.topics/roles/reviewer.role.md'
    }] } }
  };
  assert.deepEqual(participantProjectionFromManufactureReceipt(receipt), {
    state: 'qualified',
    roles: [{ label: 'Reviewer', authoringLabel: 'Reviewer', reference: 'business::.topics/roles/reviewer.role.md', workspaceId: 'business', path: '.topics/roles/reviewer.role.md' }],
    detail: '1 Core-qualified semantic participant Role.',
    findings: []
  });
  assert.equal(participantProjectionFromManufactureReceipt({ status: 'ready', transportExecutable: true, plan: { requirements: { participantRoles: [] } } }).state, 'not-established');
  assert.deepEqual(participantProjectionFromManufactureReceipt({ status: 'ready', transportExecutable: true, findings: [], planSummary: { semanticParticipantRoutes: [{ state: 'qualified', participants: [{ label: 'Sigma', reference: 'business::.topics/roles/sigma.trace.md', workspaceId: 'business', path: '.topics/roles/sigma.trace.md' }] }] } }), {
    state: 'qualified',
    roles: [{ label: 'Sigma', authoringLabel: 'Sigma', reference: 'business::.topics/roles/sigma.trace.md', workspaceId: 'business', path: '.topics/roles/sigma.trace.md' }],
    detail: '1 Core-qualified semantic participant Role.',
    findings: []
  });
  assert.equal(participantProjectionFromManufactureReceipt({ status: 'blocked', findings: [{ severity: 'error', code: 'participant.blocked', message: 'No exact Role material.' }] }).state, 'blocked');
  assert.equal(participantProjectionFromManufactureReceipt({ status: 'ready', transportExecutable: true, plan: { requirements: { participantRoles: [{ requirementName: 'Reviewer' }] } } }).state, 'blocked');
});


await test('Evidence reference picker formats exact relative links, handles special characters, and refuses outside-workspace files', async () => {
  const root = path.resolve('/example/workspace');
  assert.equal(localArtifactReference(root, '.topics/work/readme', path.join(root, '.topics/presentation/readme/overview.gif')), '[overview.gif](../../presentation/readme/overview.gif)');
  assert.equal(localArtifactReference(root, '.topics/work/readme', path.join(root, 'media/My (1) capture.gif')), '[My (1) capture.gif](../../../media/My%20(1)%20capture.gif)');
  assert.throws(() => localArtifactReference(root, '.topics/work/readme', '/elsewhere/secret.txt'), /reference-outside-workspace/);
  assert.throws(() => localArtifactReference(root, '../outside', path.join(root, 'README.md')), /reference-outside-workspace/);
});

await test('schema-grounded form help attaches exact Core field lines and rejects invented source authority', async () => {
  const contract = { status: 'ready', target: { schemaId: 'tiinex.evidence.v1', label: 'Evidence' }, creation: { inputBindings: [
    { input: 'Material', kind: 'ordinary-field', section: 'Evidence Material', requirement: 'required' },
    { input: 'Material Kind', kind: 'ordinary-field', section: 'Evidence Material', requirement: 'required' }
  ] } };
  const guide = { factoryDescriptor: { sections: [{ group: 'Evidence Material', fieldConstraints: [] }] } };
  const fieldHelp = { schemaId: 'tiinex.evidence.v1', fields: [
    { status: 'qualified', input: 'Material', group: 'Evidence Material', field: 'Material',
      source: { schemaId: 'tiinex.evidence.v1', schemaPath: '.topics/.schemas/core/evidence/tiinex.evidence.v1.schema.md',
        repository: 'Tiinex/docs', commit: 'qualified-commit', groupLine: 120, fieldLine: 145,
        contextScope: 'schema-validation-group', excerpt: 'Required Fields\n- Material' } },
    { status: 'unresolved', input: 'Material Kind', group: 'Evidence Material', field: 'Material Kind', source: null }
  ] };
  const model = projectArtifactAuthoringModel({ contract }, { guide }, fieldHelp);
  const material = model.sections[0].fields.find((field) => field.key === 'Material');
  const kind = model.sections[0].fields.find((field) => field.key === 'Material Kind');
  assert.equal(material.sourceHelp?.fieldLine, 145);
  assert.equal(material.sourceHelp?.repository, 'Tiinex/docs');
  assert.equal(kind.sourceHelp, undefined, 'Unresolved fields cannot borrow another field provenance');
  const mismatched = projectArtifactAuthoringModel({ contract }, { guide }, { fields: [{
    status: 'qualified', input: 'Material', group: 'Wrong Group', field: 'Material', source: fieldHelp.fields[0].source
  }] });
  assert.equal(mismatched.sections[0].fields[0].sourceHelp, undefined);
  const wrongSchema = projectArtifactAuthoringModel({ contract }, { guide }, { schemaId: 'tiinex.task.v1', fields: fieldHelp.fields });
  assert.equal(wrongSchema.sections[0].fields[0].sourceHelp, undefined, 'Mixed schema results must never bind');
  const source = await (await import('node:fs/promises')).readFile(path.resolve(HERE, '../src/artifactAuthoringPanel.ts'), 'utf8');
  assert.match(source, /schema-provenance/);
  assert.match(source, /Schema reference/);
  assert.match(source, /field-source-help/);
  assert.doesNotMatch(source, /Group-level context; not every rule applies to this field/, 'Do not lead with group-scope debugging instead of field-specific guidance');
});

await test('Generic authoring exposes Add/Remove only for a qualified repeatable binding, never for legacy Evidence ordinary fields', async () => {
  const old = projectArtifactAuthoringModel({target:{schemaId:'tiinex.evidence.v1'},creation:{inputBindings:[
    { input:'Material', kind:'ordinary-field',section:'Evidence Material',field:'Material',requirement:'required' },
    { input:'Material Kind',kind:'ordinary-field',section:'Evidence Material',field:'Material Kind',requirement:'required' }
  ]}}, {factoryDescriptor:{sections:[{group:'Evidence Material',fieldConstraints:[]}]}});
  assert.equal(old.sections.find(s=>s.key==='Evidence Material')?.kind,'fields');
  const futureNativeOwnedProjection = projectArtifactAuthoringModel({target:{schemaId:'experimental.only'},creation:{inputBindings:[
    { input:'Evidence Material',kind:'named-declaration-section',section:'Evidence Material',
      requiredFields:['Material','Material Kind'],optionalFields:['Description','Material Provenance','Material Limits'] }
  ]}}, {factoryDescriptor:{declarations:[{group:'Evidence Material',fieldConstraints:[]}]}});
  const group=futureNativeOwnedProjection.sections.find(s=>s.key==='Evidence Material');
  assert.equal(group?.kind,'repeatable');
  assert.deepEqual(group.fields.filter(f=>f.required).map(f=>f.key),['Material','Material Kind']);
  assert.deepEqual(group.fields.filter(f=>!f.required).map(f=>f.key),['Description','Material Provenance','Material Limits']);
  // The synthetic projection is not operative: only the owning Native schema
  // plus Core contract qualification may authorize this shape in a real form.
});

await test('Incoming Replace selection starts before expensive exact-byte delta comparison', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '../src/operatorTrees.ts'), 'utf8');
  const host = await fs.readFile(path.resolve(HERE, '../src/vscode/incomingWorkspacePicker.ts'), 'utf8');
  const method = tree.slice(tree.indexOf('private async mergeReplaceIncoming('), tree.indexOf('private async autoShowIncomingPartyHandoff('));
  assert.match(method, /await pickIncomingWorkspaces\(choices, async \(\) =>/);
  assert.ok(method.indexOf('await pickIncomingWorkspaces(choices, async () =>') < method.indexOf('const delta = await this.packageDeltaView(state.index);'), 'Core delta work starts only after displaying workspace picker');
  assert.match(method, /incomingWorkspacePickBusy/);
  assert.match(host, /picker\.show\(\)/);
  assert.ok(host.indexOf('picker.show()') < host.indexOf('projectExactMatches().then'), 'The chooser opens before Core comparison');
  assert.match(host, /if \(!userEdited\)/); // late results may not erase user input
});

await test('Core-projected local evidence reference affordances are the only file picker controls', async () => {
  const contract = { status: 'ready', target: { schemaId: 'tiinex.evidence.v1', label: 'Evidence' }, creation: {
    inputBindings: [
      { input: 'Supported Claim Or Question', kind: 'ordinary-group', section: 'Supported Claim Or Question', requiredFields: ['Supported Claim Or Question', 'Evidence Role'], optionalFields: ['Target Artifact', 'Claim Reference'] },
      { input: 'Material', kind: 'ordinary-field', section: 'Evidence Material', requirement: 'required' }
    ],
    authoringAffordances: [
      { input: 'Material', control: 'workspace-file-reference-picker', append: true, displayLabel: 'Add file reference', manualAllowed: true },
      { input: 'Target Artifact', control: 'workspace-file-reference-picker', manualAllowed: true }
    ]
  } };
  const guide = { factoryDescriptor: { sections: [{ group: 'Supported Claim Or Question', fieldConstraints: [] }, { group: 'Evidence Material', fieldConstraints: [] }] } };
  const model = projectArtifactAuthoringModel(contract, guide);
  const material = model.sections.find((section) => section.key === 'Evidence Material').fields.find((field) => field.key === 'Material');
  const target = model.sections.find((section) => section.key === 'Supported Claim Or Question').fields.find((field) => field.key === 'Target Artifact');
  assert.equal(material.affordance?.append, true);
  assert.equal(target.affordance?.control, 'workspace-file-reference-picker');
  assert.equal(model.sections.find((section) => section.key === 'Supported Claim Or Question').fields.find((field) => field.key === 'Evidence Role').affordance, undefined);
  const fs = await import('node:fs/promises');
  const panel = await fs.readFile(path.resolve(HERE, '../src/artifactAuthoringPanel.ts'), 'utf8');
  const tree = await fs.readFile(path.resolve(HERE, '../src/operatorTrees.ts'), 'utf8');
  assert.match(panel, /authoring-reference-picked/);
  assert.match(panel, /reference-pick/);
  assert.match(tree, /localArtifactReference/);
});

await test('artifact authoring candidate sources expose reusable Party-reference capability without Handoff coupling', async () => {
  assert.equal(artifactAuthoringCandidateCapability(PARTY_REFERENCE_CANDIDATE_SOURCE), 'party-reference');
  assert.equal(artifactAuthoringCandidateCapability('qualified-handoff-endpoints'), 'party-reference');
  assert.equal(artifactAuthoringCandidateCapability('future-unknown-source'), null);
});


await test('Party-reference authoring assist preserves Core-known kind and Core-qualified internal Workspace Reference without upgrading semantic authority', async () => {
  const fields = new Map([
    ['From Kind', { required: true, allowedValues: ['party', 'role', 'unknown'] }],
    ['From Reference', { required: false, allowedValues: [] }]
  ]);
  const fills = { 'From Kind': 'kind', 'From Reference': 'reference' };
  const exact = { label: 'Sigma Role — Current', authoringLabel: 'Sigma', kind: 'role', reference: 'business::.topics/roles/sigma.trace.md', qualification: 'qualified-exact' };
  const assist = { label: 'Anchor Role — Current', authoringLabel: 'Anchor', kind: 'role', reference: 'business::.topics/roles/anchor.trace.md', qualification: 'authoring-assist' };
  assert.equal(partyReferenceAuthoringFillValue('kind', exact, fields.get('From Kind')), 'role');
  assert.equal(partyReferenceAuthoringFillValue('reference', exact, fields.get('From Reference')), 'business::.topics/roles/sigma.trace.md');
  assert.equal(partyReferenceAuthoringFillValue('kind', assist, fields.get('From Kind')), 'role');
  assert.equal(partyReferenceAuthoringFillValue('reference', assist, fields.get('From Reference')), 'business::.topics/roles/anchor.trace.md');
  assert.equal(partyReferenceCandidateSatisfiesAffordance(fills, assist, fields), true);
  assert.equal(partyReferenceCandidateSatisfiesAffordance(fills, assist, new Map([
    ['From Kind', { required: true, allowedValues: ['party', 'role'] }],
    ['From Reference', { required: false, allowedValues: [] }]
  ])), true);
});

await test('Transition presets preserve independent Core representations, block false execution and keep exact origin identity', async () => {
  const candidate = (representationKey, canonicalIdentifier, label, defaults = { Purpose: label }) => ({
    representationKey, canonicalIdentifier, version: '1', label, purpose: `${label} purpose`,
    authoringProfile: {
      state: 'qualified', defaults,
      boundary: { explicitSelectionRequired: true, recommendation: 'not-projected', executionAuthorized: false }
    }
  });
  const input = [
    candidate('composed-native:a', 'tiinex.handoff.perform-work.v1', 'Perform bounded work', { Purpose: 'native source' }),
    candidate('explicit:a', 'tiinex.handoff.perform-work.v1', 'Perform bounded work', { Purpose: 'explicit different source' }),
    candidate('explicit:b', 'tiinex.handoff.discuss-review.v1', 'Discuss / review'),
    candidate('composed-native:b', 'tiinex.handoff.discuss-review.v1', 'Discuss / review'),
    { ...candidate('explicit:blocked', 'tiinex.handoff.blocked.v1', 'Blocked'), authoringProfile: { state: 'qualified', defaults: { Purpose: 'Blocked' }, boundary: { explicitSelectionRequired: true, recommendation: 'not-projected', executionAuthorized: true } } },
    candidate('explicit:a', 'tiinex.handoff.perform-work.v1', 'Duplicate of exact source')
  ];
  const deduped = dedupeTransitionPresetCandidates(input);
  assert.equal(deduped.length, 5, 'Core-provided independent representations may share identifier/version');
  const qualified = qualifiedTransitionPresetCandidates(input);
  assert.equal(qualified.length, 4, 'Only explicit non-executable Core-qualified candidate representations');
  assert.deepEqual(qualified.filter((x) => x.canonicalIdentifier === 'tiinex.handoff.perform-work.v1')
    .map((x) => x.authoringProfile.defaults.Purpose).sort(), ['explicit different source', 'native source']);
  // Filter BEFORE deduplication: a blocked representation must never hide a
  // separate qualified one that shares the same public canonical identifier.
  const withBlockedCollision = [
    { ...candidate('explicit:x', 'tiinex.shared.v1', 'Blocked version'), authoringProfile: { state:'blocked', defaults:{Purpose:'no'}, boundary:{explicitSelectionRequired:true,recommendation:'not-projected',executionAuthorized:false} } },
    candidate('explicit:y','tiinex.shared.v1','Usable version')
  ];
  assert.equal(qualifiedTransitionPresetCandidates(withBlockedCollision).length,1);
  assert.equal(qualifiedTransitionPresetCandidates(withBlockedCollision)[0].representationKey,'explicit:y');
});

await test('Role and Identity picker presentation groups by the same qualified Workspace title and keeps labels/path concise', async () => {
  const workspaces = [
    { workspaceId: 'business', title: 'Tiinex Business' },
    { workspaceId: 'docs', title: 'Tiinex Docs' }
  ];
  const candidates = [
    { label: 'Anchor Role', authoringLabel: 'Anchor', kind: 'role', workspaceId: 'business', path: '.topics/roles/anchor.trace.md' },
    { label: 'Tiinex — Organization', authoringLabel: 'Tiinex', kind: 'party', schemaId: 'tiinex.party.organization.v1', workspaceId: 'business', path: '.topics/001-tiinex.trace.md' },
    { label: 'Writer Role — Current', authoringLabel: 'Writer', kind: 'role', workspaceId: 'docs', path: '.topics/roles/writer.trace.md' }
  ];
  const presented = presentPartyReferenceCandidates(candidates, workspaces);
  assert.deepEqual(presented.map((item) => [item.groupLabel, item.label, item.description]), [
    ['Tiinex Business · Roles', 'Anchor', '.topics/roles/anchor.trace.md'],
    ['Tiinex Business · Organizations', 'Tiinex', '.topics/001-tiinex.trace.md'],
    ['Tiinex Docs · Roles', 'Writer', '.topics/roles/writer.trace.md']
  ]);
  assert.deepEqual(groupPartyReferenceCandidates(candidates, workspaces).map((group) => group.label), [
    'Tiinex Business · Roles',
    'Tiinex Business · Organizations',
    'Tiinex Docs · Roles'
  ]);
});

await test('Incoming local review decision becomes available immediately when every carried Workspace is exact and hides Replace through decision context', async () => {
  const exact = [{ workspaceId: 'business', state: 'exact' }, { workspaceId: 'vscode', state: 'exact' }];
  assert.equal(incomingReviewReady(false, exact), true);
  assert.equal(incomingReviewReady(true, exact), true);
  assert.equal(incomingReviewReady(true, [{ workspaceId: 'business', state: 'exact' }, { workspaceId: 'vscode', state: 'changed' }]), false);
  assert.equal(incomingReviewPresentation(true, '').contextValue, 'tiinex.incomingPackageDecision');
  assert.equal(incomingReviewPresentation(true, '', true).contextValue, 'tiinex.incomingPackageReviewPending');
  assert.equal(incomingReviewPresentation(true, 'accepted').contextValue, 'tiinex.incomingPackageAccepted');
  assert.equal(incomingReviewPresentation(true, 'rejected').contextValue, 'tiinex.incomingPackageRejected');
  assert.equal(incomingReviewPresentation(true, 'rejected').descriptionPrefix, 'REJECTED · local review');
  assert.equal(incomingReviewPresentation(true, 'accepted').descriptionPrefix, 'ACCEPTED · local review');
});


await test('generic authoring UX keeps Party, Transition and host-state hydration independent and preserves post-Replace review decisions', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const panel = await fs.readFile(path.join(root, 'src', 'artifactAuthoringPanel.ts'), 'utf8');
  assert.match(panel, /field\.affordance\?\.control==='reference-picker'/);
  assert.match(panel, /data-endpoint-assist/);
  assert.match(panel, /Manual…/);
  assert.match(panel, /Core-discovered Party \/ Role choices/);
  assert.match(panel, /Core-qualified internal/);
  assert.match(panel, /completion-signal Return To recipient/);
  assert.match(panel, /Return To does not create From\/To endpoint-role material/);
  assert.match(panel, /if\(suggestion\)out\[field\]=suggestion/);
  assert.match(panel, /<optgroup label=/);
  assert.match(panel, /endpointSuggestionOptions/);
  assert.match(panel, /authoring-ready/);
  assert.match(panel, /authoring-party-state/);
  assert.match(panel, /authoring-transition-state/);
  assert.match(panel, /authoring-host-state/);
  const webviewScript = panel.slice(panel.indexOf('<script nonce='), panel.indexOf('</script>'));
  assert.match(webviewScript, /function escapeHtml\(value\)/, 'webview runtime must define its own HTML escaping helper before lazy controls render');
  assert.ok(webviewScript.indexOf('function escapeHtml(value)') < webviewScript.indexOf('renderEndpointControls();'), 'webview escaping helper must exist before initial smart-control rendering');
  assert.doesNotMatch(panel, /function hydrateTransitions\(payload\)\{[^}]*applyTemplate\(\)/, 'async Transition hydration must not re-apply defaults over operator edits');
  assert.ok(panel.indexOf('panel.webview.onDidReceiveMessage') < panel.indexOf('panel.webview.html = html'), 'webview message receiver must be registered before HTML can emit authoring-ready');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  assert.match(tree, /schemaTransitionNeighborhood\(schemaId/);
  assert.match(tree, /return projectTransitionAuthoringPresets\(transitionDefinitions\)/);
  assert.match(tree, /templateLabel: initialPresentation\.templateLabel/);
  assert.match(tree, /fastTransitionPromise/);
  assert.match(tree, /authoringAssistPromise/);
  assert.match(tree, /enrichedTransitionPromise/);
  assert.match(tree, /latestSlices/);
  assert.match(tree, /refreshOpenAuthoringHostStates/);
  assert.match(tree, /semanticTopicsRoots/);
  assert.match(tree, /hostCompositionRoots/);
  assert.match(tree, /workspace\.workspaceFolders/);
  assert.match(tree, /stageAllWorkspaces\(\)/);
  assert.match(tree, /inspectDirtyWorkspaces\(\)/);
  assert.match(tree, /resetDirtyWorkspaces\(inspected\.dirtyRoots, inspected\.roots\.length\)/);
  assert.match(tree, /Reject and Reset/);
  const applyMethod = tree.slice(tree.indexOf('private async runIncomingApply'), tree.indexOf('private async resumeIncomingMultiRootSession'));
  assert.match(applyMethod, /incomingSourceStatus\(item\.index\)/, 'Replace/Merge must validate the exact qualified carrier identity before preserving orientation');
  assert.match(applyMethod, /if \(stale\.some\(\(value\) => value !== 'current'\)\) \{\s*await this\.refreshIncoming\(\)/, 'Source changes require Core requalification');
  assert.match(applyMethod, /this\.queueIncomingReviewReadiness\(item\)/, 'Local changes must schedule fresh exact review instead of trusting stale deltas');
  assert.match(tree, /restoreIncomingQueue/);
  assert.match(tree, /tiinex\.incoming\.queue\.v1/);
  assert.match(tree, /persistIncomingQueue/);
  assert.match(tree, /await this\.refreshIncomingReviewReadiness\(state\)/);
  assert.match(tree, /groupPartyReferenceCandidates/);
  assert.doesNotMatch(tree.slice(tree.indexOf('private async guidedEntryTransportText'), tree.indexOf('private closeTransport')), /projectWorkspaceSessionRoles\(/, 'Guided Entry must reuse the shared current Role\/Identity discovery projection');
  assert.doesNotMatch(tree, /Promise\.all\(\[transitionDefinitionsPromise, authoringAssistPromise\]\)/);
  assert.match(tree, /await this\.refreshOutgoing\(\);/);
  assert.match(tree, /Reject local review of/);
  assert.match(tree, /\{ modal: true \}/);
  assert.match(tree, /incomingReviewActions\.has\(packageKey\)/);
  assert.match(tree, /incomingReviewActions\.add\(packageKey\)/);
  assert.match(tree, /'tiinex\.incoming\.reviewActionPending', this\.incomingReviewActions\.size > 0/);
  assert.ok(tree.indexOf('showWarningMessage(\n          `Reject local review of') < tree.indexOf('await this.refreshIncomingReviewReadiness(state);'), 'Reject confirmation must precede expensive readiness refresh');
  assert.ok(tree.includes('finally {\n      this.incomingReviewActions.delete(packageKey)'), 'Incoming review single-flight gate must always release in finally');
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  const menus = manifest.contributes?.menus?.['view/item/context'] || [];
  const menu = (command) => menus.find((item) => item.command === command);
  const commands = manifest.contributes?.commands || [];
  const command = (id) => commands.find((item) => item.command === id);
  assert.match(menu('tiinex.incoming.replace')?.when || '', /tiinex\.incomingPackage/);
  assert.equal(menu('tiinex.incoming.accept')?.when, 'view == tiinex.incoming && viewItem == tiinex.incomingPackageDecision && !tiinex.incoming.reviewActionPending');
  assert.equal(menu('tiinex.incoming.reject')?.when, 'view == tiinex.incoming && viewItem == tiinex.incomingPackageDecision && !tiinex.incoming.reviewActionPending');
  assert.equal(command('tiinex.incoming.reject')?.icon, '$(trash)');
  assert.equal(command('tiinex.incoming.close')?.icon, '$(close)');
  assert.equal(menu('tiinex.incoming.close')?.when, String.raw`view == tiinex.incoming && viewItem =~ /^tiinex\.incomingPackage/`);
  assert.ok(menus.some((item) => item.command === 'tiinex.discovery.close' && item.when === 'view == tiinex.discovery && viewItem == tiinex.discoveryPackage'));
  assert.match(tree, /discoverySuppressedPaths\.add\(resolved\)/);
  assert.match(tree, /ordinal: routes\.length \+ 1/);
  assert.match(tree, /ordinal: index \+ 1/);
  assert.match(tree, /packageParentOrdinal = topology\.ordinal/);
  assert.match(tree, /selected\.reference \|\| `\$\{workspaceId\}::\$\{rolePath\}`/);
  assert.match(tree, /parentDimension && this\.outgoing\.packageParentOrdinal > 0 \? `\$\{parentDimension\}-\$\{this\.outgoing\.packageParentOrdinal\}`/);
  assert.match(tree, /confirmPartialEndpointPackaging/);
  assert.match(tree, /Pack Partial/);
  assert.match(tree, /packageLocalRoleClosure/);
  const partialGate = tree.slice(tree.indexOf('private async confirmPartialEndpointPackaging'), tree.indexOf('private async packageOutgoing'));
  assert.doesNotMatch(partialGate, /'Pack Partial',\s*'Cancel'/, 'VS Code modal already provides one Cancel action');
});

await test('Handoff endpoint host scoping preserves exact same-label choices and rejects nested fixture paths', async () => {
  const source = { workspaceId: 'business', root: '/repo/business' };
  const candidate = (artifactPath, reference, workspaceId = 'business') => ({
    id: `${workspaceId}:${artifactPath}`, target: reference, reference, kind: 'role',
    label: 'Sigma Role — Canonical Holder Cutover Continuation', authoringLabel: 'Sigma',
    workspaceId, artifactPath, schemaId: 'tiinex.party.role.v1', qualification: 'qualified-exact'
  });
  const exact = endpointCandidatesForExplicitSource(source, [
    candidate('.topics/roles/sigma-a.trace.md', 'business::.topics/roles/sigma-a.trace.md'),
    candidate('.topics/roles/sigma-b.trace.md', 'business::.topics/roles/sigma-b.trace.md'),
    candidate('test/extension-host/fixtures/source-workspace/.topics/roles/sigma-fixture.trace.md', 'business::test/extension-host/fixtures/source-workspace/.topics/roles/sigma-fixture.trace.md'),
    candidate('.topics/roles/other.trace.md', 'other::.topics/roles/other.trace.md', 'other'),
    { ...candidate('.topics/roles/unqualified.trace.md', 'business::.topics/roles/unqualified.trace.md'), qualification: 'degraded' }
  ]);
  assert.equal(exact.length, 2);
  assert.deepEqual(exact.map((item) => item.artifactPath), ['.topics/roles/sigma-a.trace.md', '.topics/roles/sigma-b.trace.md']);
  const merged = mergeExactHandoffEndpointChoices([exact, [exact[0]]]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].label, 'Sigma Role — Canonical Holder Cutover Continuation');
  assert.equal(merged[0].authoringLabel, 'Sigma');
  assert.equal(merged[1].label, 'Sigma Role — Canonical Holder Cutover Continuation');
  assert.equal(merged[1].authoringLabel, 'Sigma');
});


await test('Handoff authoring endpoint choices preserve exact Core target References without upgrading authoring-assist candidates', async () => {
  const source = { workspaceId: 'business', root: '/repo/business' };
  const exact = endpointCandidatesForAuthoringSource(source, [{
    id: 'sigma-current', target: 'business::.topics/roles/sigma-current.trace.md', reference: 'business::.topics/roles/sigma-current.trace.md', kind: 'role',
    label: 'Sigma Role — Current', authoringLabel: 'Sigma', workspaceId: 'business', artifactPath: '.topics/roles/sigma-current.trace.md',
    schemaId: 'tiinex.party.role.v1', qualification: 'qualified-exact'
  }]);
  const assist = endpointCandidatesForAuthoringSource(source, [{
    id: 'anchor-history', target: 'business::.topics/roles/anchor-history.trace.md', reference: '', kind: 'role',
    label: 'Anchor Role — Historical', authoringLabel: 'Anchor', workspaceId: 'business', artifactPath: '.topics/roles/anchor-history.trace.md',
    schemaId: 'tiinex.party.role.v1', qualification: 'authoring-assist'
  }]);
  assert.equal(exact[0]?.reference, 'business::.topics/roles/sigma-current.trace.md');
  assert.equal(endpointCandidatesForAuthoringSource(source, [{...exact[0], reference:''}])[0]?.reference, '', 'Core-only target never manufactures a missing explicit Reference');
  assert.equal(String(assist[0]?.reference || ''), '');
  const merged = mergeHandoffEndpointAuthoringChoices([assist, exact, [{ ...assist[0], artifactPath: '.topics/roles/anchor-other.trace.md', label: 'Anchor Role — Other' }]]);
  assert.equal(merged.length, 3);
  assert.equal(merged[0]?.qualification, 'qualified-exact');
  assert.equal(merged.filter((item) => item.artifactPath === '.topics/roles/sigma-current.trace.md').length, 1);
});

await test('Handoff endpoint authoring serializes qualified dropdown identity as exact schema-required Markdown Link', async () => {
  assert.equal(exactHandoffEndpointMarkdownLink({
    label: 'Glimmer Role',
    authoringLabel: 'Glimmer',
    reference: 'business::.topics/roles/001-5-glimmer-role.trace.md'
  }), '[Glimmer](business::.topics/roles/001-5-glimmer-role.trace.md)');
  assert.throws(() => exactHandoffEndpointMarkdownLink({ label: 'bad]label', reference: 'business::.topics/roles/x.trace.md' }), /endpoint-link-label-invalid/);
  assert.throws(() => exactHandoffEndpointMarkdownLink({ label: 'Glimmer', reference: 'business::.topics/roles/bad path.trace.md' }), /endpoint-link-target-invalid/);
});

await test('Handoff endpoint dropdown writes References into the exact Core-projected group container', async () => {
  const values = {
    From: 'Manual From', 'From Kind': 'role',
    To: 'Manual To', 'To Kind': 'role',
    'Completion Expectation': { 'Signal Kind': 'return', 'Signal Meaning': 'Return result.', 'Return To': 'Manual Return' },
    'Interpretation Limits': { 'Does Not Mean': 'No broader authority.', 'Must Not Be Used To Claim': 'No acceptance implied.' }
  };
  applyExactHandoffEndpointSelection(values, 'From', {
    label: 'Glimmer Role', value: 'Glimmer', kind: 'role',
    reference: 'business::.topics/roles/001-5-glimmer-role.trace.md'
  });
  applyExactHandoffEndpointSelection(values, 'Return To', {
    label: 'Anchor Role', value: 'Anchor', kind: 'role',
    reference: 'business::.topics/roles/001-1-anchor-role.trace.md'
  });
  assert.equal(values['From Reference'], '[Glimmer](business::.topics/roles/001-5-glimmer-role.trace.md)');
  assert.equal(values.From, 'Glimmer');
  assert.equal(values['Completion Expectation']['Return To'], 'Anchor');
  assert.equal(values['Completion Expectation']['Return To Reference'], '[Anchor](business::.topics/roles/001-1-anchor-role.trace.md)');
  assert.equal(Object.prototype.hasOwnProperty.call(values, 'Return To Reference'), false);
});

await test('Handoff authoring-assist endpoint preserves known Role kind without inventing an exact Reference', async () => {
  const values = { 'Handoff Parties': { From: 'Sigma', 'From Kind': 'role', To: 'Manual', 'To Kind': 'unknown', 'To Reference': '[stale](bad)' } };
  applyHandoffEndpointAuthoringSelection(values, 'To', { label: 'Anchor Role', value: 'Anchor', kind: 'role', reference: '' });
  assert.equal(values['Handoff Parties'].To, 'Anchor');
  assert.equal(values['Handoff Parties']['To Kind'], 'role');
  assert.equal(Object.hasOwn(values['Handoff Parties'], 'To Reference'), false);
});

await test('Return To authoring-assist preserves completion recipient label without inventing endpoint kind or Reference', async () => {
  const values = { 'Completion Expectation': { 'Signal Kind': 'return', 'Signal Meaning': 'Return result.', 'Return To': 'Manual', 'Return To Reference': '[stale](bad)' } };
  applyHandoffEndpointAuthoringSelection(values, 'Return To', { label: 'Anchor Role', value: 'Anchor', kind: 'role', reference: '' });
  assert.equal(values['Completion Expectation']['Return To'], 'Anchor');
  assert.equal(Object.hasOwn(values['Completion Expectation'], 'Return To Reference'), false);
  assert.equal(Object.hasOwn(values['Completion Expectation'], 'Return To Kind'), false);
});

await test('Handoff route host scoping consumes Core qualification and rejects nested fixture paths', async () => {
  const source = { workspaceId: 'business', root: '/repo/business' };
  const candidate = (artifactPath, qualification = 'qualified-exact', leaf = false) => ({
    path: artifactPath,
    title: path.basename(artifactPath),
    from: 'Anchor',
    to: 'Kodax',
    purpose: 'route test',
    qualification,
    leaf
  });
  const routes = handoffRouteCandidatesForExplicitSource(source, [
    candidate('.topics/handoffs/a.trace.md', 'qualified-exact', false),
    candidate('.topics/handoffs/b.trace.md', 'qualified-exact', true),
    candidate('.topics/handoffs/a.trace.md', 'qualified-exact', false),
    candidate('test/extension-host/fixtures/source-workspace/.topics/handoffs/fixture.trace.md', 'qualified-exact', true),
    candidate('.topics/handoffs/degraded.trace.md', 'qualified-degraded', true)
  ], [candidate('.topics/handoffs/a.trace.md')]);
  assert.deepEqual(routes.map((item) => ({ workspaceId: item.workspaceId, path: item.path, leaf: item.leaf })), [
    { workspaceId: 'business', path: '.topics/handoffs/a.trace.md', leaf: true },
    { workspaceId: 'business', path: '.topics/handoffs/b.trace.md', leaf: true }
  ]);
});

await test('carrier continuation allocation is consumed only from exact Core manufacture projection', async () => {
  const preview = {
    carrierAllocation: { state: 'qualified', allocationMode: 'qualified-parent-route-pointer-ordinal', siblingIndex: 1, childDimension: '002-1', reasonCode: '' },
    carrierProjection: { lineage: { dimension: '002-1' } }
  };
  assert.deepEqual(qualifiedCarrierAllocationFromManufactureReceipt(preview), {
    state: 'qualified', allocationMode: 'qualified-parent-route-pointer-ordinal', siblingIndex: 1, childDimension: '002-1', projectionDimension: '002-1', reasonCode: ''
  });
  assert.throws(() => qualifiedCarrierAllocationFromManufactureReceipt({
    carrierAllocation: { state: 'blocked', reasonCode: 'selected-parent-route-required-for-parallel-topology' }
  }), /selected-parent-route-required-for-parallel-topology/);
  assert.throws(() => qualifiedCarrierAllocationFromManufactureReceipt({
    carrierAllocation: { state: 'qualified', childDimension: '002-1' },
    carrierProjection: { lineage: { dimension: '002-2' } }
  }), /carrier-allocation-projection-mismatch/);
  assert.doesNotThrow(() => assertStableQualifiedCarrierAllocation(preview, structuredClone(preview)));
  const changed = structuredClone(preview);
  changed.carrierAllocation.siblingIndex = 2;
  assert.throws(() => assertStableQualifiedCarrierAllocation(preview, changed), /carrier-allocation-preview-build-mismatch:siblingIndex/);
});

await test('participant projection preview requests full Core manufacture evidence without weakening compact Pack receipts', async () => {
  const calls = [];
  const runtime = { root: '/core', entrypoint: '/core/tools/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => {} };
  const runner = async (command, args) => {
    calls.push({ command, args });
    return { code: 0, stdout: JSON.stringify({ status: 'ready', transportExecutable: true }), stderr: '' };
  };
  await manufactureHandoffPackageDetailed(runtime, ['--workspace', '/repo'], runner);
  await manufactureHandoffPackage(runtime, ['--workspace', '/repo'], runner);
  assert.equal(calls[0].args.includes('--compact'), false);
  assert.equal(calls[1].args.includes('--compact'), true);
});


await test('artifact navigation resolves relative, qualified and external links without guessing', async () => {
  const handoffPath = '.topics/refactor/orchestration/001-3-6-4-1-1-anchor-to-kodax.trace.md';
  const taskPath = '.topics/refactor/orchestration/001-3-6-4-1-task.trace.md';
  const local = resolveArtifactReference('extension-vscode', handoffPath, '001-3-6-4-1-task.trace.md#objective');
  assert.deepEqual(local, { kind: 'relative', raw: '001-3-6-4-1-task.trace.md#objective', workspaceId: 'extension-vscode', path: taskPath, fragment: 'objective' });
  const cross = resolveArtifactReference('extension-vscode', taskPath, 'business::.topics/initiatives/root.trace.md');
  assert.equal(cross.kind, 'workspace');
  assert.equal(cross.workspaceId, 'business');
  assert.equal(cross.path, '.topics/initiatives/root.trace.md');
  const carrierRelative = resolveArtifactReference('@carrier', 'routes/001-pointer.trace.md', '../001-workspace.workspace.md');
  assert.deepEqual(carrierRelative, { kind: 'relative', raw: '../001-workspace.workspace.md', workspaceId: '@carrier', path: '001-workspace.workspace.md', fragment: '' });
  const http = resolveArtifactReference('extension-vscode', taskPath, 'https://github.com/Tiinex/docs/blob/abc/file.md');
  assert.equal(http.kind, 'external');
  assert.equal(http.external, 'https://github.com/Tiinex/docs/blob/abc/file.md');
  assert.equal(resolveArtifactReference('extension-vscode', taskPath, 'command:workbench.action.closeActiveEditor').kind, 'invalid');
  assert.equal(resolveArtifactReference('extension-vscode', '.topics/x.trace.md', '../../../../outside.md').kind, 'invalid');
  const available = new Set([
    materialTargetKey('extension-vscode', taskPath),
    materialTargetKey('business', '.topics/initiatives/root.trace.md'),
    materialTargetKey('@carrier', '001-workspace.workspace.md')
  ]);
  assert.equal(artifactReferenceAvailable(local, available), true);
  assert.equal(artifactReferenceAvailable(cross, available), true);
  assert.equal(artifactReferenceAvailable(carrierRelative, available), true);
  assert.equal(artifactReferenceAvailable(resolveArtifactReference('extension-vscode', taskPath, 'missing.trace.md'), available), false);
});

await test('artifact navigation integration is source-backed instead of ephemeral-preview-backed', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  assert.match(tree, /const MATERIAL_SCHEME = 'tiinex-material'/);
  assert.match(tree, /readExactZipEntryFromFile\(source\.outer/);
  assert.match(tree, /availableTargets/);
  assert.match(tree, /vscode\.Uri\.file\(absolute\)/);
  assert.match(tree, /registerDocumentLinkProvider\(\{ scheme: 'file', language: 'markdown' \}/);
  assert.match(tree, /loadLocalWorkspaceChoices\(this\.extensionPath\)/);
  const openArtifact = tree.slice(tree.indexOf('private async openArtifactNode'), tree.indexOf('private async openWorkspaceMarkdownNode'));
  assert.match(openArtifact, /openLocalMarkdown/);
  assert.match(openArtifact, /openCarrierMarkdown/);
  assert.equal(artifactPrefersMarkdownPreview('.topics/work/001-handoff.trace.md', 'artifact'), true);
  assert.equal(artifactPrefersMarkdownPreview('.topics/work/001-task.trace.md', 'handoff'), true);
  assert.equal(artifactPrefersMarkdownPreview('.topics/work/001-task.trace.md', 'task'), false);
  assert.doesNotMatch(openArtifact, /openVirtualMarkdown/);
  assert.match(tree, /markdown\.showPreview/);
  const materialProvider = tree.slice(tree.indexOf('class MaterialProvider'), tree.indexOf('export class TiinexOperatorTrees'));
  assert.doesNotMatch(materialProvider, /Preview content is no longer available/);
});

await test('artifact navigation extracts inline Markdown targets but ignores fenced examples and images', async () => {
  const markdown = '# Handoff\n[Parent](../parent.trace.md) and [Business](business::.topics/root.trace.md)\n![image](ignore.png)\n```md\n[Example](ignore.trace.md)\n```\n';
  assert.deepEqual(markdownLinkTargets(markdown).map((item) => item.target), ['../parent.trace.md', 'business::.topics/root.trace.md']);
});

await test('Windows multi-root comparison treats equivalent Git API and git.exe roots as the same repository', async () => {
  const apiRoot = 'C:\\Users\\micro\\Documents\\Repos\\Tiinex\\business';
  const gitRoot = 'c:/Users/micro/Documents/Repos/Tiinex/business/';
  assert.equal(sameRepositoryRoot(apiRoot, gitRoot, 'win32'), true);
  assert.equal(canonicalRepositoryRoot(apiRoot, 'win32'), 'c:/users/micro/documents/repos/tiinex/business');
  assert.equal(repositoryContainsPath(apiRoot, 'C:/Users/micro/Documents/Repos/Tiinex/business/.topics/x.trace.md', 'win32'), true);
  assert.equal(relativeRepositoryPath(apiRoot, 'C:/Users/micro/Documents/Repos/Tiinex/business/.topics/x.trace.md', 'win32'), '.topics/x.trace.md');
  assert.equal(repositoryContainsPath(apiRoot, 'C:/Users/micro/Documents/Repos/Tiinex/site/x', 'win32'), false);
});

await test('Incoming repository session stays single-root for one repo and opens multi-root only for multiple repo targets', async () => {
  assert.equal(planWorkspaceSession(['/repos/a'], ['/repos/a']).transition, 'none');
  assert.equal(planWorkspaceSession(['/repos/a'], ['/repos/a', '/repos/a']).distinctTargetRootCount, 1);
  assert.equal(planWorkspaceSession(['/repos/a'], ['/repos/b']).transition, 'single-root-unavailable');
  const multi = planWorkspaceSession(['/repos/a'], ['/repos/a', '/repos/b']);
  assert.equal(multi.transition, 'dedicated-multi-root');
  assert.deepEqual(multi.missingRoots, [path.resolve('/repos/b')]);
  assert.equal(planWorkspaceSession(['/repos/a', '/repos/b'], ['/repos/a', '/repos/b']).transition, 'none');
});

await test('Incoming mutation roots fail closed when full Workspace snapshots alias or overlap', async () => {
  assert.equal(validateWorkspaceTargetMapping([
    { workspaceId: 'a', root: '/repos/a' },
    { workspaceId: 'b', root: '/repos/b' }
  ]).status, 'ready');
  const aliased = validateWorkspaceTargetMapping([
    { workspaceId: 'a', root: '/repos/shared' },
    { workspaceId: 'b', root: '/repos/shared' }
  ]);
  assert.equal(aliased.status, 'blocked');
  assert.deepEqual(aliased.duplicateRoots[0].workspaceIds, ['a', 'b']);
  const nested = validateWorkspaceTargetMapping([
    { workspaceId: 'parent', root: '/repos/project' },
    { workspaceId: 'child', root: '/repos/project/vendor/child' }
  ]);
  assert.equal(nested.status, 'blocked');
  assert.equal(nested.overlappingRoots.length, 1);
});

await test('VS Code main-host tooling avoids Code.exe for portable Node tooling unless explicitly overridden', async () => {
  assert.equal(preferredNodeExecutable('', 'C:\\Users\\Sigma\\AppData\\Local\\Programs\\Microsoft VS Code\\Code.exe', 'win32'), 'node.exe');
  assert.equal(preferredNodeExecutable('', 'C:\\Program Files\\nodejs\\node.exe', 'win32'), 'C:\\Program Files\\nodejs\\node.exe');
  assert.equal(preferredNodeExecutable('D:\\tools\\node.exe', 'C:\\VSCode\\Code.exe', 'win32'), 'D:\\tools\\node.exe');
  assert.equal(preferredNodeExecutable('', '/usr/bin/node', 'linux'), '/usr/bin/node');
});

await test('Receive UX chooses the most common repository parent and treats Operator Party recipient scope as presentation filtering only', async () => {
  const roots = [
    'C:\\Users\\Sigma\\Repos\\Tiinex\\business',
    'C:\\Users\\Sigma\\Repos\\Tiinex\\core',
    'C:\\Users\\Sigma\\Repos\\Tiinex\\docs',
    'D:\\scratch\\other'
  ];
  assert.equal(preferredRepositoryParent(roots, 'win32'), 'C:\\Users\\Sigma\\Repos\\Tiinex');
  const routes = [
    { id: 'a', from: 'Anchor', to: 'Sigma' },
    { id: 'b', from: 'Anchor', to: 'Loom' }
  ];
  assert.deepEqual(routesPreferredForPartyScope(routes, ['sigma']).map((item) => item.id), ['a']);
  assert.deepEqual(routesPreferredForPartyScope(routes, ['nobody']).map((item) => item.id), ['a', 'b']);
  assert.deepEqual(routesPreferredForPartyScope(routes, []).map((item) => item.id), ['a', 'b']);
});

await test('Outgoing Parent source presets project the five deterministic operator modes', async () => {
  const sources = [
    { key: 'local:core', workspaceId: 'core', priority: 0, source: 'local' },
    { key: 'local:docs', workspaceId: 'docs', priority: 1, source: 'local' },
    { key: 'local:local-only', workspaceId: 'local-only', priority: 2, source: 'local' },
    { key: 'incoming:core', workspaceId: 'core', priority: 3, source: 'incoming' },
    { key: 'incoming:docs', workspaceId: 'docs', priority: 4, source: 'incoming' },
    { key: 'incoming:remote', workspaceId: 'remote', priority: 5, source: 'incoming' }
  ];
  const parent = ['incoming:core', 'incoming:docs', 'incoming:remote'];
  const expected = new Map([
    ['incoming-only', ['incoming:core', 'incoming:docs', 'incoming:remote']],
    ['none', []],
    ['prefer-local', ['local:core', 'local:docs', 'local:local-only', 'incoming:remote']],
    ['prefer-incoming', ['incoming:core', 'incoming:docs', 'incoming:remote', 'local:local-only']],
    ['local-only', ['local:core', 'local:docs', 'local:local-only']]
  ]);
  assert.deepEqual(OUTGOING_SOURCE_PRESET_MODES, ['incoming-only', 'none', 'prefer-local', 'prefer-incoming', 'local-only']);
  for (const mode of OUTGOING_SOURCE_PRESET_MODES) {
    const projected = projectOutgoingSourcePreset(mode, sources, parent).sort();
    assert.deepEqual(projected, [...expected.get(mode)].sort(), mode);
    assert.equal(detectOutgoingSourcePreset(projected, sources, parent), mode);
    assert.equal(typeof outgoingSourcePresetLabel(mode), 'string');
  }
});

await test('Incoming operator defaults allow multiple matching Workspaces and Outgoing duplicate selection uses top-source priority', async () => {
  const matches = operatorMatchedWorkspaceIds([
    { workspaceId: 'business', from: 'Anchor', to: 'Sigma' },
    { workspaceId: 'vscode', from: 'Sigma', to: 'Anchor' },
    { workspaceId: 'core', from: 'Anchor', to: 'Loom' },
    { workspaceId: 'vscode', from: 'Other', to: 'Sigma' }
  ], 'sigma');
  assert.deepEqual(matches.sort(), ['business', 'vscode']);
  assert.deepEqual(operatorMatchedWorkspaceIds([{ workspaceId: 'vscode', from: 'Sigma', to: 'Anchor' }], 'Sigma'), []);
  assert.deepEqual(operatorMatchedWorkspaceIds([{ workspaceId: 'docs', from: 'Anchor', to: 'Loom' }], 'Sigma'), []);
  const resolution = resolvePrioritizedWorkspaceDuplicates(
    ['incoming-old:docs', 'incoming-new:docs', 'local:docs', 'incoming-new:core'],
    [
      { key: 'local:docs', workspaceId: 'docs', priority: 0 },
      { key: 'incoming-new:docs', workspaceId: 'docs', priority: 1 },
      { key: 'incoming-new:core', workspaceId: 'core', priority: 2 },
      { key: 'incoming-old:docs', workspaceId: 'docs', priority: 3 }
    ]
  );
  assert.deepEqual(resolution.selectedKeys.sort(), ['incoming-new:core', 'local:docs']);
  assert.deepEqual(resolution.deselectedKeys.sort(), ['incoming-new:docs', 'incoming-old:docs']);
  assert.deepEqual(resolution.duplicateWorkspaceIds, ['docs']);
  assert.deepEqual(preferByteIdenticalEmbeddedSelections(
    ['local:core', 'local:docs'],
    [
      { key: 'local:core', workspaceId: 'core', priority: 0, source: 'local' },
      { key: 'local:docs', workspaceId: 'docs', priority: 1, source: 'local' },
      { key: 'incoming:core', workspaceId: 'core', priority: 2, source: 'incoming', byteIdentical: true },
      { key: 'incoming:docs', workspaceId: 'docs', priority: 3, source: 'incoming', byteIdentical: false }
    ]
  ).sort(), ['incoming:core', 'local:docs']);
  const exclusiveSources = [
    { key: 'local:core', workspaceId: 'core', priority: 0, source: 'local' },
    { key: 'local:docs', workspaceId: 'docs', priority: 1, source: 'local' },
    { key: 'incoming:core', workspaceId: 'core', priority: 2, source: 'incoming', byteIdentical: true },
    { key: 'incoming:docs', workspaceId: 'docs', priority: 3, source: 'incoming', byteIdentical: false }
  ];
  assert.deepEqual(resolveExclusiveWorkspaceSourceSelection(
    ['incoming:docs'], ['incoming:docs', 'local:docs'], exclusiveSources
  ).sort(), ['local:docs']);
  assert.deepEqual(resolveExclusiveWorkspaceSourceSelection(
    ['local:docs'], ['local:docs', 'incoming:docs'], exclusiveSources
  ).sort(), ['incoming:docs']);
  assert.deepEqual(resolveExclusiveWorkspaceSourceSelection(
    ['incoming:core'], ['incoming:core', 'local:core'], exclusiveSources
  ).sort(), ['local:core']);
  assert.deepEqual(resolveExclusiveWorkspaceSourceSelection(
    ['incoming:core', 'incoming:docs'], ['incoming:core', 'incoming:docs', 'local:core', 'local:docs'], exclusiveSources
  ).sort(), ['local:core', 'local:docs']);
});

await test('Outgoing transport identity stays separate from internal carrier lineage', async () => {
  assert.equal(rootOutgoingPrefix('test-test-002'), 'test-test');
  assert.equal(rootOutgoingLabel('test-test-002'), 'test-test-001');
  assert.equal(rootOutgoingLabel('TEST test'), 'test-test-001');
  const runtime = { root: '/core', entrypoint: '/core/tools/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => {} };
  const calls = [];
  const runner = async (command, args) => {
    calls.push({ command, args });
    return { code: 0, stdout: JSON.stringify({ status: 'ready', state: 'ready', mode: 'continuation', filename: 'tiinex-core-vscode-003-1-1.handoff-package.zip' }), stderr: '' };
  };
  const result = await projectHandoffCarrierTransportName(runtime, 'tiinex-core-vscode-003-1.handoff-package.zip', 'continuation', 1, [], runner);
  assert.equal(result.filename, 'tiinex-core-vscode-003-1-1.handoff-package.zip');
  assert.ok(calls.some((call) => call.args.includes('project-handoff-carrier-transport-name')));
});


await test('VS Code parent/source UI presents exact transport filenames and Core-qualified Workspace titles', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  const builder = await fs.readFile(path.join(root, 'src', 'packageBuilder.ts'), 'utf8');
  assert.match(tree, /label: `\$\(archive\) \$\{state\.index\.filename\}`/);
  assert.match(tree, /description: 'Continue this exact Incoming package'/);
  assert.match(tree, /const sourceName = incoming\.index\.filename\.replace/);
  assert.match(tree, /projectHandoffCarrierTransportName/);
  assert.doesNotMatch(tree, /incomingDisplayName|inheritedOutgoingLabel|majorOutgoingLabel|carrierPrefixForDimension/);
  assert.match(tree, /label: local\.title \|\| local\.workspaceId/);
  assert.match(builder, /title\?: string/);
  assert.match(builder, /title: item\.title/);
});

await test('outgoing destination adapter reports filesystem facts without inventing carrier naming semantics', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-collision-test-'));
  const source = path.join(folder, 'source.zip');
  const filename = 'tiinex-core-005.handoff-package.zip';
  try {
    await fs.writeFile(source, 'prepared');
    assert.equal(await inspectCarrierDestination(source, folder, filename), 'absent');
    await fs.writeFile(path.join(folder, filename), 'prepared');
    assert.equal(await inspectCarrierDestination(source, folder, filename), 'identical');
    await fs.writeFile(path.join(folder, filename), 'different');
    assert.equal(await inspectCarrierDestination(source, folder, filename), 'different');
    assert.deepEqual((await existingCarrierFilenames(folder)).sort(), [filename, 'source.zip'].sort());
  } finally { await fs.rm(folder, { recursive: true, force: true }); }

  const items = [
    { filename: 'older.handoff-package.zip', mtimeMs: 10 },
    { filename: 'newer-b.handoff-package.zip', mtimeMs: 20 },
    { filename: 'newer-a.handoff-package.zip', mtimeMs: 20 }
  ].sort(comparePackageRecency);
  assert.deepEqual(items.map((item) => item.filename), ['newer-a.handoff-package.zip', 'newer-b.handoff-package.zip', 'older.handoff-package.zip']);
});

await test('Outgoing workspace picker chooses one representative qualified Workspace per open VS Code root', async () => {
  const interop = representativeWorkspaceChoicesForRoot('/repos/interop-native', [
    { workspaceId: 'interop-native', workspaceTargetPath: '.topics/.workspaces/tiinex-interop-native.workspace.md' },
    { workspaceId: 'interop', workspaceTargetPath: '.topics/.workspaces/tiinex-interop.workspace.md' }
  ]);
  assert.deepEqual(interop.map((item) => item.workspaceId), ['interop-native']);

  const vscodeRoot = representativeWorkspaceChoicesForRoot('/repos/extension-vscode', [
    { workspaceId: 'extension-vscode', workspaceTargetPath: '.topics/.workspaces/tiinex-extension-vscode.workspace.md' },
    { workspaceId: 'vscode', workspaceTargetPath: '.topics/.workspaces/tiinex-vscode.workspace.md' }
  ]);
  assert.deepEqual(vscodeRoot.map((item) => item.workspaceId), ['extension-vscode']);

  const unchanged = representativeWorkspaceChoicesForRoot('/repos/single', [
    { workspaceId: 'single', workspaceTargetPath: '.topics/.workspaces/tiinex-single.workspace.md' }
  ]);
  assert.deepEqual(unchanged.map((item) => item.workspaceId), ['single']);

  const sigmaRenamedCheckout = representativeWorkspaceChoicesForRoot('/tmp/random-checkout-name', [
    { workspaceId: 'vscode', workspaceTargetPath: '.topics/.workspaces/tiinex-vscode.workspace.md' },
    { workspaceId: '001-3-acceptance', workspaceTargetPath: '001-3-acceptance.workspace.md' },
    { workspaceId: 'extension-host-acceptance', workspaceTargetPath: 'test/extension-host/fixtures/source-workspace/.topics/.workspaces/extension-host-acceptance.workspace.md' }
  ]);
  assert.deepEqual(sigmaRenamedCheckout.map((item) => item.workspaceId), ['vscode'], 'an explicit renamed checkout root must expose its one direct canonical Workspace, not recursively discovered fixture Workspaces');

  const ambiguousCanonicalRoot = representativeWorkspaceChoicesForRoot('/tmp/random-checkout-name', [
    { workspaceId: 'alpha', workspaceTargetPath: '.topics/.workspaces/tiinex-alpha.workspace.md' },
    { workspaceId: 'beta', workspaceTargetPath: '.topics/.workspaces/tiinex-beta.workspace.md' }
  ]);
  assert.deepEqual(ambiguousCanonicalRoot, [], 'multiple direct canonical Workspaces are an operator-root ambiguity and must fail closed');
});

await test('package route identity is separate from Workspace inclusion and contains no authoring Parent state', async () => {
  const routes = [
    { pointerless: true, label: 'none' },
    { pointerless: false, workspaceId: 'site', path: '.topics/child.trace.md', label: 'child' }
  ];
  const pointerless = routeChoiceKey(routes[0]);
  const handoff = routeChoiceKey(routes[1]);
  assert.equal(pointerless, 'workspace-carrier:none');
  assert.equal(handoff, 'handoff:site:.topics/child.trace.md');
  assert.equal(exactRouteByKey(routes, handoff).label, 'child');
  const selected = exactWorkspaceIds([{ workspaceId: 'vscode' }, { workspaceId: 'site' }], ['vscode', 'site', 'site']);
  assert.deepEqual(selected.map((item) => item.workspaceId), ['site', 'vscode']);
  assert.throws(() => exactWorkspaceIds([{ workspaceId: 'site' }], ['business']), /workspace-selection-unresolved/);
});

await test('extension contributes stable Discovery, Incoming, Outgoing and Transport TreeView actions', async () => {
  const fs = await import('node:fs/promises');
  const manifest = JSON.parse(await fs.readFile(path.resolve(HERE, '..', 'package.json'), 'utf8'));
  const container = manifest.contributes?.viewsContainers?.activitybar?.find((item) => item.id === 'tiinex');
  assert.equal(container?.title, 'Tiinex');
  assert.equal(container?.icon, 'media/tiinex.svg');
  const views = manifest.contributes?.views?.tiinex || [];
  assert.deepEqual(views.map((item) => item.id), ['tiinex.discovery', 'tiinex.discoveryWorkspaces', 'tiinex.incoming', 'tiinex.outgoing', 'tiinex.transport']);
  assert.equal(views.some((item) => item.type === 'webview'), false);
  const commands = new Map((manifest.contributes?.commands || []).map((item) => [item.command, item]));
  assert.equal(commands.get('tiinex.discovery.setIncoming')?.icon, '$(arrow-down)');
  assert.equal(commands.get('tiinex.outgoing.new')?.icon, '$(add)');
  assert.equal(commands.get('tiinex.outgoing.selectWorkspaces')?.icon, '$(list-selection)');
  assert.equal(commands.get('tiinex.outgoing.package')?.title, 'Pack');
  assert.equal(commands.get('tiinex.outgoing.package')?.icon, '$(package)');
  assert.equal(commands.get('tiinex.discovery.clear')?.title, 'Tiinex: Clear Discovery');
  assert.equal(commands.get('tiinex.discovery.clear')?.icon, '$(clear-all)');
  assert.equal(commands.get('tiinex.incoming.merge')?.title, 'Merge');
  assert.equal(commands.get('tiinex.incoming.merge')?.icon, '$(git-merge)');
  assert.equal(commands.get('tiinex.incoming.replace')?.title, 'Replace');
  assert.equal(commands.get('tiinex.incoming.replace')?.icon, '$(replace-all)');
  assert.equal(commands.get('tiinex.discovery.displayOptions')?.icon, '$(settings)');
  assert.equal(commands.get('tiinex.incoming.displayOptions')?.icon, '$(settings)');
  assert.equal(commands.get('tiinex.outgoing.displayOptions')?.icon, '$(settings)');
  assert.equal(commands.get('tiinex.outgoing.copyTransportText')?.icon, '$(copy)');
  assert.equal(commands.get('tiinex.transport.refresh')?.icon, '$(refresh)');
  assert.equal(commands.get('tiinex.transport.send')?.title, 'Send to Transport');
  assert.equal(commands.get('tiinex.transport.copyPackage')?.title, 'Open Folder');
  assert.equal(commands.get('tiinex.transport.copyPackage')?.icon, '$(folder-opened)');
  assert.equal(commands.get('tiinex.transport.copyText')?.title, 'Guided Handoff');
  assert.equal(commands.get('tiinex.transport.copyText')?.icon, '$(arrow-right)');
  assert.equal(commands.get('tiinex.transport.guidedEntry')?.title, 'Guided Entry');
  assert.notEqual(commands.get('tiinex.transport.copyPackage')?.icon, commands.get('tiinex.transport.copyText')?.icon);
  assert.equal(commands.get('tiinex.transport.close')?.title, 'Remove');
  assert.equal(manifest.contributes?.configuration?.properties?.['tiinex.discovery.autoClearDiscovery']?.enum?.join(','), 'no,yes');
  const titleMenus = manifest.contributes?.menus?.['view/title'] || [];
  const titleCommands = new Set(titleMenus.map((item) => item.command));
  for (const command of ['tiinex.discovery.displayOptions', 'tiinex.discovery.selectFolder', 'tiinex.discovery.clear', 'tiinex.discovery.refresh', 'tiinex.incoming.displayOptions', 'tiinex.incoming.refresh', 'tiinex.outgoing.new', 'tiinex.outgoing.selectWorkspaces', 'tiinex.outgoing.displayOptions', 'tiinex.outgoing.selectFolder', 'tiinex.outgoing.refresh', 'tiinex.transport.refresh']) assert.equal(titleCommands.has(command), true);
  for (const legacy of ['tiinex.discovery.toggleProjection', 'tiinex.discovery.toggleLineage', 'tiinex.discovery.toggleDelta', 'tiinex.incoming.toggleProjection', 'tiinex.incoming.toggleLineage', 'tiinex.incoming.toggleDelta', 'tiinex.outgoing.toggleProjection', 'tiinex.outgoing.toggleLineage']) assert.equal(titleCommands.has(legacy), false);
  assert.equal(titleCommands.has('tiinex.outgoing.package'), false);
  assert.equal(titleCommands.has('tiinex.incoming.mergeSelected'), false);
  assert.equal(titleCommands.has('tiinex.outgoing.newBlank'), false);
  assert.equal(titleCommands.has('tiinex.outgoing.newFromIncoming'), false);
  const groupOrder = (command) => Number(String(titleMenus.find((item) => item.command === command)?.group || '').split('@')[1]);
  assert.ok(groupOrder('tiinex.discovery.displayOptions') < groupOrder('tiinex.discovery.selectFolder'));
  assert.ok(groupOrder('tiinex.discovery.selectFolder') < groupOrder('tiinex.discovery.refresh'));
  assert.ok(groupOrder('tiinex.discovery.clear') < groupOrder('tiinex.discovery.selectFolder'));
  assert.ok(groupOrder('tiinex.discovery.clear') < groupOrder('tiinex.discovery.refresh'));
  assert.ok(groupOrder('tiinex.outgoing.new') < groupOrder('tiinex.outgoing.selectWorkspaces'));
  assert.ok(groupOrder('tiinex.outgoing.selectWorkspaces') < groupOrder('tiinex.outgoing.displayOptions'));
  assert.ok(groupOrder('tiinex.outgoing.displayOptions') < groupOrder('tiinex.outgoing.selectFolder'));
  assert.ok(groupOrder('tiinex.outgoing.selectFolder') < groupOrder('tiinex.outgoing.refresh'));
  const itemMenus = manifest.contributes?.menus?.['view/item/context'] || [];
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.discovery.setIncoming' && /discoveryPackage/.test(item.when || '')));
  const incomingMergeMenu = itemMenus.find((item) => item.command === 'tiinex.incoming.merge');
  const incomingReplaceMenu = itemMenus.find((item) => item.command === 'tiinex.incoming.replace');
  assert.equal(incomingMergeMenu?.when, 'false');
  for (const contextValue of ['tiinex.incomingPackage', 'tiinex.incomingWorkspace', 'tiinex.incomingWorkspaceArchive']) {
    assert.match(incomingReplaceMenu?.when || '', new RegExp(contextValue));
  }
  assert.equal(incomingMergeMenu?.group, 'inline@1');
  assert.equal(incomingReplaceMenu?.group, 'inline@2');
  for (const exactContext of ['tiinex.incomingWorkspaceExact', 'tiinex.incomingWorkspaceArchiveExact']) {
    assert.doesNotMatch(incomingReplaceMenu?.when || '', new RegExp(exactContext));
  }
  const incomingCloseMenu = itemMenus.find((item) => item.command === 'tiinex.incoming.close');
  assert.equal(incomingCloseMenu?.when, String.raw`view == tiinex.incoming && viewItem =~ /^tiinex\.incomingPackage/`, 'one anchored menu prefix covers qualified Loading/Decision/Package states');
  assert.equal(incomingCloseMenu?.group, 'inline@9');
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.outgoing.package' && /outgoingRoot/.test(item.when || '') && !/canPackage/.test(item.when || '') && item.group === 'inline@1'));
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.outgoing.close' && /outgoingRoot/.test(item.when || '')));
  const newHandoffMenu = itemMenus.find((item) => item.command === 'tiinex.outgoing.newHandoff');
  assert.match(newHandoffMenu?.when || '', /outgoingWorkspaceDescriptorEmbedded/);
  assert.match(newHandoffMenu?.when || '', /outgoingWorkspaceDescriptorCheckout/);
  assert.doesNotMatch(newHandoffMenu?.when || '', /outgoingWorkspaceArchive/);
  assert.equal(newHandoffMenu?.group, 'inline@1');
  const attachFromWorkspaceMenu = itemMenus.find((item) => item.command === 'tiinex.outgoing.attachHandoffFromWorkspace');
  assert.match(attachFromWorkspaceMenu?.when || '', /outgoingWorkspaceDescriptorEmbedded/);
  assert.match(attachFromWorkspaceMenu?.when || '', /outgoingWorkspaceDescriptorCheckout/);
  assert.doesNotMatch(attachFromWorkspaceMenu?.when || '', /outgoingWorkspaceArchive/);
  assert.equal(attachFromWorkspaceMenu?.group, 'inline@2');
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.outgoing.attachHandoff' && /outgoing(Local|Incoming)HandoffUnattached/.test(item.when || '')));
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.outgoing.detachHandoff' && /outgoing(Local|Incoming)HandoffAttached/.test(item.when || '')));
  assert.equal(itemMenus.some((item) => item.command === 'tiinex.outgoing.removeParticipantPointer'), false);
  assert.equal((manifest.contributes?.commands || []).some((item) => item.command === 'tiinex.outgoing.removeParticipantPointer'), false);
  assert.equal(manifest.activationEvents.includes('onCommand:tiinex.outgoing.removeParticipantPointer'), false);
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.outgoing.removeHandoffPointer' && /outgoingHandoffPointerProjected/.test(item.when || '')));
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.outgoing.copyTransportText' && /outgoingHandoffAttached/.test(item.when || '') && item.group === 'inline@1'));
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.outgoing.omitWorkspacePayload' && /outgoingWorkspaceDescriptorEmbedded/.test(item.when || '')));
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.outgoing.embedWorkspacePayload' && /outgoingWorkspaceDescriptorCheckout/.test(item.when || '')));
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.transport.send' && /discoveryPackage/.test(item.when || '')));
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.transport.send' && /incomingPackage/.test(item.when || '')));
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.transport.send' && /discoveryResolvedHandoff/.test(item.when || '')));
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.transport.send' && /incomingResolvedHandoff/.test(item.when || '')));
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.transport.copyPackage' && /transportPackage/.test(item.when || '') && item.group === 'inline@1'));
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.transport.guidedEntry' && /transportPackagePointerless/.test(item.when || '') && item.group === 'inline@2'));
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.transport.guidedEntry' && /viewItem == tiinex\.transportPackage/.test(item.when || '') && !/Pointerless/.test(item.when || '') && item.group === 'inline@3'));
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.transport.copyText' && item.when === 'view == tiinex.transport && viewItem == tiinex.transportPackageBootstrapReplacement'), 'bootstrap replacement is explicitly text-copyable');
  assert.equal(itemMenus.some((item) => item.command === 'tiinex.transport.copyText' && item.when === 'view == tiinex.transport && viewItem == tiinex.transportPackage'), false);
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.transport.close' && /transportPackage/.test(item.when || '') && item.group === 'inline@9'));
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.transport.copyPackage' && /transportRoute/.test(item.when || '')));
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.transport.copyText' && /transportRoute/.test(item.when || '')));
  const explorerMenus = manifest.contributes?.menus?.['explorer/context'] || [];
  assert.ok(explorerMenus.some((item) => item.submenu === 'tiinex.explorer.actions' && item.group === '1_tiinex@1'));
  assert.ok((manifest.contributes?.submenus || []).some((item) => item.id === 'tiinex.explorer.actions' && item.label === 'Tiinex'));
  const tiinexExplorerMenus = manifest.contributes?.menus?.['tiinex.explorer.actions'] || [];
  assert.ok(tiinexExplorerMenus.some((item) => item.command === 'tiinex.artifact.new' && /explorerResourceIsFolder/.test(item.when || '')));
  assert.ok(tiinexExplorerMenus.some((item) => item.command === 'tiinex.artifact.newFeedback' && /explorerResourceIsFolder/.test(item.when || '')));
  assert.ok(tiinexExplorerMenus.some((item) => item.command === 'tiinex.artifact.newHandoff' && /explorerResourceIsFolder/.test(item.when || '')));
  assert.ok(tiinexExplorerMenus.some((item) => item.command === 'tiinex.artifact.attachHandoff' && /resourceFilename\s*=~\s*\/\\\.trace\\\.md\$\//.test(item.when || '')));
  const viewTitleMenus = manifest.contributes?.menus?.['view/title'] || [];
  assert.equal(viewTitleMenus.some((item) => ['tiinex.artifact.new', 'tiinex.artifact.newFeedback', 'tiinex.artifact.newHandoff'].includes(item.command) && item.when === 'view == tiinex.discovery'), false);
  assert.equal(commands.get('tiinex.artifact.new')?.title, 'Tiinex: New Artifact');
  assert.equal(commands.get('tiinex.artifact.newFeedback')?.title, 'Tiinex: New Feedback');
  assert.equal(commands.get('tiinex.artifact.newHandoff')?.title, 'Tiinex: New Handoff');
  assert.equal(commands.get('tiinex.artifact.attachHandoff')?.title, 'Attach Handoff to Outgoing');
  assert.equal(commands.get('tiinex.artifact.attachHandoff')?.icon, '$(link)');
  assert.equal(commands.get('tiinex.outgoing.attachHandoffFromWorkspace')?.title, 'Attach Handoff to Outgoing');
  const treeSource = await fs.readFile(path.resolve(HERE, '..', 'src', 'operatorTrees.ts'), 'utf8');
  assert.match(treeSource, /label: '\$\(add\) Blank'/);
  assert.doesNotMatch(treeSource, /actionNode\('incoming'[\s\S]*Review Merge Plan/);
  assert.doesNotMatch(treeSource, /actionNode\('incoming'[\s\S]*Review Replace Plan/);
  assert.doesNotMatch(treeSource, /actionNode\('outgoing'[\s\S]*Pack…/);
  assert.doesNotMatch(treeSource, /actionNode\('outgoing'[\s\S]*New Handoff…/);
  assert.match(treeSource, /revealOutgoingPanel/);
  assert.match(treeSource, /workbench\.view\.extension\.tiinex/);
  assert.match(treeSource, /filter\(\(workspace\) => !state\.appliedWorkspaceIds\.has\(workspace\.workspaceId\)\)/);
  assert.match(treeSource, /No Outgoing carrier is open\. Create one and continue attaching this Handoff\?/);
  assert.match(treeSource, /packageParentPath = await this\.pickOutgoingParent\(\)/);
  assert.match(treeSource, /this\.sortIncomingByDiscoveryOrder\(\)/);
  assert.match(treeSource, /showDisplayOptions\('incoming'\)/);
  assert.match(treeSource, /canPickMany: true/);
  assert.match(treeSource, /tiinex\.incomingWorkspaceExact/);
  assert.match(treeSource, /qualified match/);
  assert.match(treeSource, /queueBuiltTransportPackage\(built\.outputPath, true\)/);
  assert.match(treeSource, /Persisted host receipts are never semantic authority/);
  assert.doesNotMatch(treeSource, /rememberManufacturedTransportReceipt|manufacturedTransportReceipt|tiinex\.transport\.receipts\.v1/);
  assert.match(treeSource, /projectPackageTransport\(runtime, resolved/);
  assert.match(treeSource, /for \(const item of orientationRoutes\)/);
  assert.match(treeSource, /const pointerPath = normalizePath\(String\(item\.pointerPath \|\| ''\)\)/);
  assert.match(treeSource, /projectPackageTransport\(runtime, resolved, pointerPath\)/);
  assert.doesNotMatch(treeSource, /projectPackageTransport\(runtime, resolved, `\$\{workspaceId\}:\$\{handoffPath\}`\)/);
  assert.doesNotMatch(treeSource, /const base = orientationRoutes\.length \? await projectPackageTransport\(runtime, resolved\) : null/);
  assert.match(treeSource, /tiinex\.transport\.queue\.v1/);
  assert.match(treeSource, /tiinex\.transport\.prepared\.v1/);
  assert.match(treeSource, /restoreTransportQueue[\s\S]*qualifyTransportPackage/);
  assert.doesNotMatch(treeSource, /tiinex\.transport\.receipts\.v1/);
  assert.doesNotMatch(treeSource, /Cold start: read Start directly/);
  assert.doesNotMatch(treeSource, /chooseOutgoingCarrierParent|chooseNextMajorParent|carrierFilenameForCollisionInstance/);
  assert.match(treeSource, /resolveRootOutgoingAllocation\(prefix/);
  assert.match(treeSource, /resolveRootOutgoingAllocation[\s\S]*projectHandoffCarrierMajorAllocation\(runtime, prefix, existing\)/);
  assert.match(treeSource, /bumpOutgoingMajor[\s\S]*resolveRootOutgoingAllocation\(prefix, folder\)/);
  const outgoingUxSource = await fs.readFile(path.resolve(HERE, '..', 'src', 'core', 'outgoingUx.ts'), 'utf8');
  assert.doesNotMatch(outgoingUxSource, /chooseNextMajorParent|carrierFilenameForCollisionInstance/);
  assert.match(treeSource, /ensureRootOutgoingAllocation\(outputDirectory\)/);
  assert.match(treeSource, /packageParentDimension/);
  assert.match(treeSource, /localMajorParent/);
  assert.equal(Boolean(manifest.contributes?.problemMatchers), false);
  const extensionSource = await fs.readFile(path.resolve(HERE, '..', 'src', 'extension.ts'), 'utf8');
  assert.match(extensionSource, /trees\.beginHandoffAuthoring\(\)/);
  assert.doesNotMatch(extensionSource, /Use the \+ action on an Outgoing Workspace/);
  assert.equal(Boolean(manifest.contributes?.taskDefinitions), false);
});

await test('Operator Party uses one canonical picker setting with None/manual modes, visible view actions, Authors default, and Core scope matching', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  const source = await fs.readFile(path.join(root, 'src', 'operatorParty.ts'), 'utf8');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  const authoring = await fs.readFile(path.join(root, 'src', 'authoring.ts'), 'utf8');
  const handoffSchema = await fs.readFile(path.join(root, '..', 'native', '.topics', '.schemas', 'coordination', 'handoff', 'tiinex.handoff.v1.schema.js'), 'utf8').catch(() => '');
  assert.match(source, /unknown::/);
  assert.match(source, /label: 'None'/);
  assert.match(source, /Manual \/ Unknown/);
  assert.match(source, /candidate\.target/);
  assert.match(source, /inspect<string>\('operator\.party'\)/);
  assert.match(source, /ConfigurationTarget\.Workspace/);
  assert.match(source, /ConfigurationTarget\.Global/);
  assert.match(tree, /resolveOperatorParty\(this\.extensionPath, undefined, \(\) => this\.localWorkspaceChoices\(\)\)/);
  assert.match(tree, /authors,/);
  assert.match(authoring, /--authors|authors/);
  assert.match(tree, /incoming\.autoShowPartyHandoff/);
  const autoShowStart = tree.indexOf('private async autoShowIncomingPartyHandoff');
  const autoShowEnd = tree.indexOf('private async openRouteHandoff', autoShowStart);
  const autoShow = tree.slice(autoShowStart, autoShowEnd);
  assert.match(autoShow, /policy === 'ask'/);
  assert.match(autoShow, /showInformationMessage\([\s\S]*\{ modal: true \}[\s\S]*'Open Handoff'/, 'Ask must be an explicit modal confirmation before any preview/reveal');
  assert.match(autoShow, /if \(accepted !== 'Open Handoff'\) return;/);
  const titleActions = manifest.contributes.menus['view/title'].filter((item) => item.command === 'tiinex.operator.pickParty');
  assert.deepEqual(titleActions.map((item) => item.when), ['view == tiinex.incoming']);
  if (handoffSchema) assert.match(handoffSchema, /input: 'Return To'.*control: 'reference-picker'/);
});

await test('Discovery settings are non-mutating and ordinary builds avoid relinking the active extension', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  const properties = manifest.contributes.configuration.properties;
  assert.equal(properties['tiinex.operator.party'].type, 'string');
  assert.match(properties['tiinex.operator.party'].pattern, /unknown::/);
  assert.match(properties['tiinex.operator.party'].patternErrorMessage, /Pick Operator Party/);
  assert.equal(Object.hasOwn(properties, 'tiinex.operator.role'), false);
  assert.equal(properties['tiinex.discovery.folder'].default, '');
  assert.equal(properties['tiinex.discovery.autoRefresh'].default, false);
  assert.equal(properties['tiinex.discovery.latestToIncoming'].default, 'never');
  assert.deepEqual(properties['tiinex.discovery.latestToIncoming'].enum, ['never','always','operator-handoff']);
  assert.equal(properties['tiinex.incoming.autoShowPartyHandoff'].default, 'ask');
  assert.deepEqual(properties['tiinex.incoming.autoShowPartyHandoff'].enum, ['no', 'ask', 'yes']);
  assert.match(properties['tiinex.incoming.autoShowPartyHandoff'].description, /Core-projected scope/);
  assert.equal(Object.hasOwn(properties, 'tiinex.incoming.autoShowRoleHandoff'), false);
  assert.equal(properties['tiinex.landing.stage'].default, 'yes');
  assert.deepEqual(properties['tiinex.landing.stage'].enum, ['no', 'yes']);
  assert.equal(Object.hasOwn(properties, 'tiinex.handoffInbox.path'), false);
  assert.equal(Object.hasOwn(properties, 'tiinex.handoff.discovery'), false);
  assert.equal(Object.hasOwn(properties, 'tiinex.landing.openHandoff'), false);
  assert.match(manifest.scripts['dev:link'], /ensure-windows-main-host-dev-extension-link\.ps1/);
  assert.equal(manifest.scripts['dev:build'], 'tsc -p tsconfig.json');
  assert.doesNotMatch(manifest.scripts['dev:build'], /clean|dev:link|ensure-windows-main-host-dev-extension-link/);
  assert.match(manifest.scripts['dev:unlink'], /ensure-windows-main-host-dev-extension-link\.ps1 -Unlink/);
  assert.equal(manifest.scripts['dev:setup'], 'npm run dev:link');
  const tasks = JSON.parse(await fs.readFile(path.join(root, '.vscode', 'tasks.json'), 'utf8'));
  for (const item of tasks.tasks) {
    if (item.type === 'npm') assert.ok(typeof item.script === 'string' && Object.hasOwn(manifest.scripts, item.script), `VS Code task ${item.label} references missing npm script ${item.script}`);
    if (item.command === 'powershell') {
      const fileIndex = item.args?.indexOf('-File') ?? -1;
      if (fileIndex >= 0) await fs.stat(path.join(root, item.args[fileIndex + 1]));
    }
  }
  const install = tasks.tasks.find((item) => item.label === 'Tiinex: npm install');
  const link = tasks.tasks.find((item) => item.label === 'Tiinex: Link this checkout');
  const build = tasks.tasks.find((item) => item.label === 'Tiinex: Build linked extension');
  assert.equal(install.command, 'node');
  assert.deepEqual(install.args, ['scripts/core-mode.mjs', 'install']);
  const localCore = tasks.tasks.find((item) => item.label === 'Tiinex: Use local Core');
  const latestCore = tasks.tasks.find((item) => item.label === 'Tiinex: Switch Core to Latest');
  assert.equal(localCore.command, 'node');
  assert.deepEqual(localCore.args, ['scripts/core-mode.mjs', 'local']);
  assert.equal(latestCore.command, 'node');
  assert.deepEqual(latestCore.args, ['scripts/core-mode.mjs', 'published']);
  const coreModeScript = await fs.readFile(path.join(root, 'scripts', 'core-mode.mjs'), 'utf8');
  assert.match(coreModeScript, /dependency-mode\.json/);
  assert.match(coreModeScript, /installForMode/);
  assert.match(coreModeScript, /--no-save/);
  assert.match(coreModeScript, /--package-lock=false/);
  assert.deepEqual(link.dependsOn, ['Tiinex: npm install']);
  assert.equal(link.dependsOrder, 'sequence');
  assert.deepEqual(build.dependsOn, ['Tiinex: npm install']);
  assert.equal(build.dependsOrder, 'sequence');
  assert.equal(build.group?.isDefault, true);
  assert.ok(tasks.tasks.some((item) => item.label === 'Tiinex: Unlink this checkout' && item.args?.includes('-Unlink')));
  const linker = await fs.readFile(path.join(root, 'scripts', 'ensure-windows-main-host-dev-extension-link.ps1'), 'utf8');
  assert.match(linker, /targetId = 'tiinex\.tiinex-vscode'/);
  assert.match(linker, /extensionsJsonPath/);
  assert.match(linker, /New-Item -ItemType Junction/);
  assert.match(linker, /\.vscode\\link/);
  assert.match(linker, /\$registryAlreadyLinked = \$targetEntries\.Count -eq 1 -and \$matchingDevelopmentEntries\.Count -eq 1/);
  assert.match(linker, /if \(-not \$registryAlreadyLinked\) \{/);
  assert.match(linker, /RegistryUpdated = \(-not \$registryAlreadyLinked\)/);
  assert.match(linker, /\[AllowEmptyCollection\(\)\]\[object\[\]\]\$PreviousEntries/);
  assert.match(linker, /\[AllowEmptyCollection\(\)\]\[object\[\]\]\$Entries/);
  const gitignore = await fs.readFile(path.join(root, '.gitignore'), 'utf8');
  assert.match(gitignore, /^\.vscode\/link\/$/m);
  assert.match(gitignore, /^\*\.zip$/m);
  await assert.rejects(fs.access(path.join(root, 'test', 'extension-host', 'fixtures', 'incoming-pointerless.handoff-package.zip')));
});

await test('extension activation synchronously registers all native Tiinex views and refresh commands before async startup', async () => {
  const { createRequire } = await import('node:module');
  const require = createRequire(import.meta.url);
  const Module = require('node:module');
  const root = path.resolve(HERE, '..');
  const beforeCache = new Set(Object.keys(require.cache));
  const registeredCommands = [];
  const registeredViews = [];
  const registeredDocumentSchemes = [];
  let closeDocumentSubscriptions = 0;
  const activationErrors = [];

  class EventEmitter {
    constructor() { this.event = () => ({ dispose() {} }); }
    fire() {}
    dispose() {}
  }
  class TreeItem {
    constructor(label, collapsibleState) { this.label = label; this.collapsibleState = collapsibleState; }
  }
  class ThemeIcon { constructor(id) { this.id = id; } }
  class Disposable {
    constructor(dispose = () => {}) { this.disposeCallback = dispose; }
    dispose() { this.disposeCallback(); }
  }
  const disposable = () => new Disposable();
  const vscode = {
    EventEmitter,
    TreeItem,
    ThemeIcon,
    Disposable,
    TreeItemCollapsibleState: { None: 0, Collapsed: 1, Expanded: 2 },
    window: {
      createTreeView(id) {
        registeredViews.push(id);
        return { dispose() {}, onDidChangeVisibility() { return disposable(); }, reveal: async () => {} };
      },
      showErrorMessage: async (value) => { activationErrors.push(String(value)); },
      createOutputChannel() { throw new Error('activation-startup-probe-stop'); }
    },
    workspace: {
      registerTextDocumentContentProvider(scheme) { registeredDocumentSchemes.push(scheme); return disposable(); },
      onDidChangeConfiguration() { return disposable(); },
      onDidChangeWorkspaceFolders() { return disposable(); },
      onDidCreateFiles() { return disposable(); },
      onDidDeleteFiles() { return disposable(); },
      onDidRenameFiles() { return disposable(); },
      onDidSaveTextDocument() { return disposable(); },
      onDidCloseTextDocument() { closeDocumentSubscriptions++; return disposable(); }
    },
    languages: { registerDocumentLinkProvider() { return disposable(); } },
    commands: {
      registerCommand(id) { registeredCommands.push(id); return disposable(); },
      executeCommand: async () => undefined
    }
  };

  const originalLoad = Module._load;
  Module._load = function(request, parent, isMain) {
    if (request === 'vscode') return vscode;
    return originalLoad.call(this, request, parent, isMain);
  };
  try {
    const extension = require(path.join(root, 'dist', 'extension.js'));
    const context = {
      extensionPath: root,
      subscriptions: [],
      workspaceState: { get() { return 2; }, update: async () => {} }
    };
    await extension.activate(context);
  } finally {
    Module._load = originalLoad;
    for (const key of Object.keys(require.cache)) if (!beforeCache.has(key)) delete require.cache[key];
  }

  assert.deepEqual(registeredViews, ['tiinex.discovery', 'tiinex.discoveryWorkspaces', 'tiinex.incoming', 'tiinex.outgoing', 'tiinex.transport']);
  assert.ok(registeredDocumentSchemes.includes('tiinex-transport'), 'transport receipt preview must register its read-only content provider');
  assert.ok(closeDocumentSubscriptions >= 1, 'transport preview must release closed document material');
  for (const command of ['tiinex.discovery.refresh', 'tiinex.incoming.refresh', 'tiinex.outgoing.refresh', 'tiinex.transport.refresh']) {
    assert.ok(registeredCommands.includes(command), `${command} must be registered during activation`);
  }
  assert.equal(registeredCommands.includes('tiinex.outgoing.removeParticipantPointer'), false, 'activation must not expose participant weakening');
  assert.ok(activationErrors.some((value) => value.includes('Tiinex activation degraded: activation-startup-probe-stop')));
});

await test('participant controller selects zero/one/many qualified extras and still confirms only the exact Core-qualified result', async () => {
  const { createRequire } = await import('node:module');
  const require = createRequire(import.meta.url);
  const Module = require('node:module');
  const root = path.resolve(HERE, '..');
  const beforeCache = new Set(Object.keys(require.cache));
  const warnings = [];
  const errors = [];
  let selectionMode = 'all';
  const vscode = {
    QuickPickItemKind: { Separator: -1 },
    window: {
      showQuickPick: async (items) => {
        const selectable = items.filter((item) => item.role);
        return selectionMode === 'all' ? selectable : selectionMode === 'partial' ? selectable.slice(0, 1) : selectionMode === 'none' ? [] : undefined;
      },
      showWarningMessage: async (value) => { warnings.push(String(value)); },
      showErrorMessage: async (value) => { errors.push(String(value)); },
      showInformationMessage: async () => undefined
    }
  };
  const originalLoad = Module._load;
  Module._load = function(request, parent, isMain) {
    if (request === 'vscode') return vscode;
    return originalLoad.call(this, request, parent, isMain);
  };
  try {
    const controller = require(path.join(root, 'dist', 'vscode', 'outgoingParticipantController.js'));
    const projection = {
      state: 'qualified',
      roles: [
        { label: 'Sigma', reference: 'business::.topics/roles/sigma.trace.md', workspaceId: 'business', path: '.topics/roles/sigma.trace.md' },
        { label: 'Reviewer', reference: 'business::.topics/roles/reviewer.trace.md', workspaceId: 'business', path: '.topics/roles/reviewer.trace.md' }
      ],
      detail: '2 Core-qualified semantic participant Roles.',
      findings: []
    };
    selectionMode = 'none';
    assert.deepEqual(await controller.selectAdditionalParticipantRoles(projection.roles), []);
    selectionMode = 'partial';
    assert.deepEqual((await controller.selectAdditionalParticipantRoles(projection.roles))?.map((item) => item.label), ['Reviewer']);
    selectionMode = 'all';
    assert.deepEqual((await controller.selectAdditionalParticipantRoles(projection.roles))?.map((item) => item.label), ['Reviewer', 'Sigma']);
    assert.equal(await controller.acceptCoreParticipantProjection(projection, [projection.roles[0]]), projection);
    const incompleteProjection = { ...projection, roles: [projection.roles[1]] };
    assert.equal(await controller.acceptCoreParticipantProjection(incompleteProjection, [projection.roles[0]]), null);
    assert.ok(errors.some((value) => value.includes('did not project the explicitly selected Role reference')));
    const blocked = { state: 'blocked', roles: [], detail: 'Core rejected participant authority.', findings: [{ severity: 'error', code: 'participant.blocked', message: 'Core rejected participant authority.' }] };
    assert.equal(await controller.acceptCoreParticipantProjection(blocked), null);
    assert.ok(errors.some((value) => value.includes('Core rejected participant authority')));
  } finally {
    Module._load = originalLoad;
    for (const key of Object.keys(require.cache)) if (!beforeCache.has(key)) delete require.cache[key];
  }
});

await test('Receive orchestration keeps Workspace mutation explicit and makes unasserted branch state visible', async () => {
  const fs = await import('node:fs/promises');
  const source = await fs.readFile(path.resolve(HERE, '..', 'src', 'landing.ts'), 'utf8');
  const gitSource = await fs.readFile(path.resolve(HERE, '..', 'src', 'host', 'git.ts'), 'utf8');
  const gitApi = await fs.readFile(path.resolve(HERE, '..', 'src', 'vscode', 'gitApi.ts'), 'utf8');
  for (const text of ['Add Repository', 'Skip Workspace', 'Switch Branch', 'Stash', 'Commit', 'Discard', 'Copy Commit Message', 'Use Current Branch', 'Declared Ref: (none)']) assert.match(source, new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(source, /preferredRepositoryParent/);
  assert.match(source, /projectWorkspaceLanding\(runtime, packagePath, candidateFacts, candidateSelections, \[workspaceId\]\)/);
  assert.match(source, /stageLandingChanges\(root, protectedPaths\)/);
  assert.match(source, /landingStagePolicy\(\)/);
  const landingStagePolicySource = await fs.readFile(path.resolve(HERE, '..', 'src', 'vscode', 'landingStagePolicy.ts'), 'utf8');
  assert.match(landingStagePolicySource, /getConfiguration\('tiinex\.landing'\)\.get\('stage', 'yes'\)/);
  assert.match(source, /function postStagePolicy\(\): string/);
  const postLandingStart = source.indexOf('async function postLandingGit');
  const stageDisabledGate = source.indexOf("if (landingStagePolicy() === 'no')", postLandingStart);
  const stageLandingCall = source.indexOf('stageLandingChanges(root, protectedPaths)', postLandingStart);
  assert.ok(stageDisabledGate >= 0 && stageLandingCall > stageDisabledGate);
  assert.match(source, /Post-landing policy: stage=\$\{landingStagePolicy\(\)\}, postStage=\$\{postStagePolicy\(\)\}/);
  assert.match(source, /tiinex\.git\.observePostStage/);
  assert.match(source, /Use Tiinex Commit from Source Control/);
  assert.match(source, /Select every Workspace Tiinex may replace/);
  assert.match(source, /canPickMany: true/);
  assert.match(source, /trustedLandingCommitMessage/);
  assert.doesNotMatch(source, /generateTiinexCommitMessage/);
  assert.doesNotMatch(source, /policy\('commit'\)|policy\('push'\)|pushable = \[\.\.\.commits\.entries/);
  assert.doesNotMatch(source, /requiredWorkspaceIds\.every/);
  const landingCommitBlock = gitSource.slice(gitSource.indexOf('export async function stageLandingCommit'), gitSource.indexOf('export async function pushExactLandingCommit'));
  assert.doesNotMatch(landingCommitBlock, /generateTiinexCommitMessage|tiinex-commit-message|nodeExecutable/);
  assert.match(source, /routesPreferredForPartyScope/);
  assert.match(source, /resolveOperatorParty/);
  assert.doesNotMatch(source, /openReceivedHandoffs|landing\.openHandoff/);
  assert.doesNotMatch(source, /openTextDocument\([^\n]*pointerPath/);
  assert.match(gitApi, /workspace\.updateWorkspaceFolders/);
  assert.match(gitApi, /workspace\.workspaceFile/);
});

await test('received carrier context stays qualified when only a subset of carried Workspaces is landed locally', async () => {
  const orientation = {
    workspaces: [{ id: 'business' }, { id: 'core' }, { id: 'extension-vscode' }],
    routes: [{
      id: 'route-1', state: 'qualified', workspaceId: 'extension-vscode',
      workspaceRelativeHandoffPath: '.topics/handoff.trace.md', pointerPath: '001-pointer.trace.md', from: 'Anchor', to: 'Sigma',
      requiredClosure: { state: 'qualified', requiredCount: 2, qualifiedCount: 2, requirements: [
        { state: 'qualified', resolution: { workspaceId: 'business' } },
        { state: 'qualified', resolution: { workspaceId: 'extension-vscode' } }
      ] }
    }]
  };
  const grounding = {
    status: 'ready', readiness: { state: 'grounded-to-act' },
    authority: { route: { id: 'route-1', pointerPath: '001-pointer.trace.md', workspaceId: 'extension-vscode' } },
    currentWork: { frontier: [{ id: 'extension-vscode/.topics/task.trace.md', path: 'extension-vscode/.topics/task.trace.md', title: 'Task' }] }
  };
  const received = receivedHandoffContext('/carrier.zip', orientation, grounding, 'route-1');
  const partial = withWorkspaceRoots(received, { 'extension-vscode': '/repos/vscode' });
  assert.deepEqual(partial.carriedWorkspaceIds, ['business', 'core', 'extension-vscode']);
  assert.deepEqual(partial.requiredWorkspaceIds, ['business', 'extension-vscode']);
  assert.deepEqual(partial.workspaceRoots, { 'extension-vscode': path.resolve('/repos/vscode') });
  assert.deepEqual(receivedGroundingProjection({
    readiness: { state: 'grounded-to-act' },
    completionQualification: { state: 'not-established', returnTransition: 'not-established-by-grounding', returnTiming: 'not-qualified-by-grounding' }
  }), {
    readiness: 'grounded-to-act',
    completion: 'not-established',
    returnTransition: 'not-established-by-grounding',
    returnTiming: 'not-qualified-by-grounding'
  });
});

await test('native tree operator keeps projection choices separate from canonical item actions', async () => {
  const fs = await import('node:fs/promises');
  const source = await fs.readFile(path.resolve(HERE, '..', 'src', 'operatorTrees.ts'), 'utf8');
  assert.match(source, /tiinex\.incoming\.groundHandoff/);
  assert.match(source, /groundPackageForReview/);
  assert.match(source, /receivedGroundingProjection/);
  assert.match(source, /TreeProjectionMode/);
  assert.match(source, /TreeLineageMode/);
  assert.match(source, /showDisplayOptions\('discovery'\)/);
  assert.match(source, /showDisplayOptions\('incoming'\)/);
  assert.match(source, /showDisplayOptions\('outgoing'\)/);
  assert.match(source, /contextValue = applied \? 'tiinex\.incomingWorkspaceApplied' : exact \? 'tiinex\.incomingWorkspaceExact' : 'tiinex\.incomingWorkspace'/);
  assert.match(source, /tiinex\.incomingWorkspaceArchiveApplied/);
  assert.match(source, /tiinex\.incomingWorkspaceArchiveExact/);
  assert.match(source, /contextValue = 'tiinex\.outgoingWorkspace'/);
  assert.match(source, /logicalWorkspaceRootChildren/);
  assert.match(source, /fileArtifactRoots/);
  assert.match(source, /workspaceState\.get<TreeProjectionMode>\(`tiinex\.tree\.\$\{section\}\.projection`, 'files'\)/);
  assert.match(source, /workspaceState\.get<TreeLineageMode>\(`tiinex\.tree\.\$\{section\}\.lineage`, 'lineage'\)/);
  assert.match(source, /this\.discoveryView\.description = this\.modeLabel\('discovery'\)/);
  assert.match(source, /this\.incomingView\.description = this\.modeLabel\('incoming'\)/);
  assert.match(source, /this\.outgoingView\.description = this\.modeLabel\('outgoing'\)/);
  assert.doesNotMatch(source, /WebviewViewProvider|registerWebviewViewProvider/);
  const extension = await fs.readFile(path.resolve(HERE, '..', 'src', 'extension.ts'), 'utf8');
  assert.match(extension, /new TiinexOperatorTrees/);
  assert.doesNotMatch(extension, /HandoffInboxWatcher|TiinexOperatorView|registerWebviewViewProvider/);
  for (const retired of ['src/operatorView.ts', 'src/inbox.ts', 'src/core/operatorWebview.ts']) {
    await assert.rejects(() => fs.stat(path.resolve(HERE, '..', retired)), { code: 'ENOENT' });
  }
  const manifest = JSON.parse(await fs.readFile(path.resolve(HERE, '..', 'package.json'), 'utf8'));
  assert.equal(manifest.contributes.commands.some((item) => item.command === 'tiinex.incoming.groundHandoff'), true);
  assert.equal(manifest.contributes.menus['view/item/context'].some((item) => item.command === 'tiinex.incoming.groundHandoff' && item.when.includes('tiinex.incomingResolvedHandoff')), true);
  const titles = new Map(manifest.contributes.commands.map((item) => [item.command, item.title]));
  assert.equal(titles.get('tiinex.openOperator'), 'Tiinex: Open Operator');
  assert.equal(titles.get('tiinex.landHandoffPackage'), 'Tiinex: Open Handoff Package as Incoming');
  assert.equal(titles.get('tiinex.buildHandoffPackage'), 'Tiinex: Package Outgoing');
  const hiddenPalette = new Set((manifest.contributes.menus.commandPalette || []).filter((item) => item.when === 'false').map((item) => item.command));
  for (const command of ['tiinex.discovery.setIncoming', 'tiinex.incoming.mergeReplace', 'tiinex.incoming.close', 'tiinex.outgoing.close', 'tiinex.outgoing.newHandoff', 'tiinex.outgoing.previewDraft', 'tiinex.outgoing.writeDraft', 'tiinex.outgoing.includeRoute', 'tiinex.outgoing.excludeRoute']) assert.equal(hiddenPalette.has(command), true);
  const contributedCommands = new Set(manifest.contributes.commands.map((item) => item.command));
  assert.equal(contributedCommands.has('tiinex.incoming.mergeWorkspace'), false);
  assert.equal(contributedCommands.has('tiinex.outgoing.new'), true);
  assert.equal(contributedCommands.has('tiinex.incoming.mergeReplace'), true);
  assert.equal(contributedCommands.has('tiinex.outgoing.selectWorkspaces'), true);
});

await test('operator README and deterministic GIF runbook describe the stabilized Major 001 surfaces', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const readme = await fs.readFile(path.join(root, 'README.md'), 'utf8');
  const capture = await fs.readFile(path.join(root, 'docs', 'GIF-CAPTURE.md'), 'utf8');
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  const lock = JSON.parse(await fs.readFile(path.join(root, 'package-lock.json'), 'utf8'));
  assert.match(readme, /support native display options/);
  assert.match(readme, /Exact local matches are identified/);
  assert.match(readme, /docs\/GIF-CAPTURE\.md/);
  if (process.env.TIINEX_LOCAL_CORE_ACCEPTANCE === '1') {
    assert.match(manifest.dependencies['@tiinex/core'], /^file:/);
    assert.equal(lock.packages[''].dependencies['@tiinex/core'], manifest.dependencies['@tiinex/core']);
    assert.equal(lock.packages['node_modules/@tiinex/core'].link === true, false);
    const installedCore = JSON.parse(await fs.readFile(path.join(root, 'node_modules', '@tiinex', 'core', 'package.json'), 'utf8'));
    assert.equal(lock.packages['node_modules/@tiinex/core'].version, installedCore.version);
  } else {
    assert.equal(manifest.dependencies['@tiinex/core'], lock.packages['node_modules/@tiinex/core'].version);
    assert.equal(lock.packages[''].dependencies['@tiinex/core'], manifest.dependencies['@tiinex/core']);
    assert.match(lock.packages['node_modules/@tiinex/core'].version, /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/);
  }
  for (const section of ['Clip 1 — Display Options', 'Clip 2 — Incoming exact qualified match', 'Clip 3 — Outgoing Handoff and Pack safety', 'Clip 4 — Staging and commit-message ergonomics']) assert.match(capture, new RegExp(section));
  assert.match(capture, /does not replace the required Sigma Windows observation/);
  assert.match(capture, /exact current Tiinex primary-logo bytes/);
});

await test('Discovery indexes explicit folders and auto-refresh never invokes landing', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '..', 'src', 'operatorTrees.ts'), 'utf8');
  const index = await fs.readFile(path.resolve(HERE, '..', 'src', 'carrierIndex.ts'), 'utf8');
  assert.match(tree, /You need to select a discovery folder/);
  assert.match(tree, /Select Discovery: Packages folder/);
  assert.match(tree, /discovery\.autoRefresh/);
  assert.match(tree, /discovery\.latestToIncoming/);
  assert.match(tree, /refreshDiscovery\(false, false\)/);
  assert.match(tree, /watch\(folder/);
  assert.match(tree, /discoveryIdentity/);
  assert.match(tree, /current\.mtimeMs === existing\.mtimeMs && current\.size === existing\.bytes/);
  assert.match(index, /carrierDownloadName\(entry\.name\)/);
  assert.doesNotMatch(tree, /Downloads[\\/]Tiinex Inbox/);
  const refreshStart = tree.indexOf('private async refreshDiscovery');
  const refreshEnd = tree.indexOf('private async discoveryChildren', refreshStart);
  assert.doesNotMatch(tree.slice(refreshStart, refreshEnd), /landHandoffPackage/);
  const discoveryStart = tree.indexOf('private async discoveryChildren');
  const incomingStart = tree.indexOf('private async setIncoming', discoveryStart);
  assert.doesNotMatch(tree.slice(discoveryStart, incomingStart), /landHandoffPackage/);
  assert.equal(isDiscoverySessionEvent(1000, 1000), true);
  assert.equal(isDiscoverySessionEvent(999, 1000), false);
});

await test('artifact-tree helpers keep lineage leaves and alphabetical Workspace siblings deterministic without owning current-Role semantics', async () => {
  const roleOld = makeIndexedArtifact({ workspaceId: 'business', path: '.topics/roles/001.trace.md', markdown: '# Continuity Context\n\n- Current\n  - Current Schema: tiinex.party.role.v1\n  - Created At: 2026-01-01 00:00:00\n\n---\n\n# Sigma old\n\n- Role Label: Sigma\n' });
  const roleNew = makeIndexedArtifact({ workspaceId: 'business', path: '.topics/roles/001-1.trace.md', markdown: '# Continuity Context\n\n- Parent\n  - Trace: [001.trace.md](001.trace.md)\n- Current\n  - Current Schema: tiinex.party.role.v1\n  - Created At: 2026-02-01 00:00:00\n\n---\n\n# Sigma current\n\n- Role Label: Sigma\n' });
  assert.ok(roleOld && roleNew);
  assert.deepEqual(artifactsForLineageMode([roleOld, roleNew], 'lineage').map((item) => item.path), ['.topics/roles/001.trace.md', '.topics/roles/001-1.trace.md']);
  assert.deepEqual(artifactsForLineageMode([roleOld, roleNew], 'leaves').map((item) => item.path), ['.topics/roles/001-1.trace.md']);
  assert.equal(Object.prototype.hasOwnProperty.call(roleNew, 'roleLabel'), false, 'host index must not parse Role Label as current-role authority');
  const sorted = alphabeticalWorkspaceIds([{ workspaceId: 'vscode' }, { workspaceId: 'Business' }, { workspaceId: 'core' }]);
  assert.deepEqual(sorted.map((item) => item.workspaceId), ['Business', 'core', 'vscode']);
});

await test('authoring discovery remains host-generic and may be scoped to exact selected Workspace roots', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '..', 'src', 'operatorTrees.ts'), 'utf8');
  assert.match(tree, /authoringDiscoverySources\(workspace\)/);
  assert.match(tree, /this\.outgoingPartyCatalog\(true,/);
  assert.match(tree, /schemaTransitionNeighborhood\(schemaId, parentArtifact\?\.schemaId \|\| '', \[workspace\.root\]\)/);
  assert.doesNotMatch(tree, /this\.localWorkspaceChoices\(\)\.then\(\(choices\) => loadHandoffAuthoringEndpointChoicesForSources/);
  assert.match(tree, /loadArtifactAuthoringModel\(this\.extensionPath, 'tiinex\.handoff\.v1', 'continue-from-record'\)/);
});

await test('generic authoring exposes only Core-executable ordinary fields and reports schema-only optional gaps', async () => {
  const contract = {
    status: 'ready',
    target: { schemaId: 'tiinex.example.v1', label: 'Example' },
    transitionType: 'create-artifact',
    creation: {
      inputBindings: [
        { input: 'Required', kind: 'ordinary-field', section: 'Parties', field: 'Required', requirement: 'required' },
        { input: 'Group', kind: 'ordinary-group', section: 'Group', requiredFields: ['A'], optionalFields: ['B'] }
      ]
    }
  };
  const guide = {
    schemaId: 'tiinex.example.v1',
    factoryDescriptor: { sections: [
      { group: 'Parties', requiredFields: ['Required'], optionalFields: ['Optional Schema Field'], fieldConstraints: [] },
      { group: 'Group', requiredFields: ['A'], optionalFields: ['B'], fieldConstraints: [] }
    ] }
  };
  const model = projectArtifactAuthoringModel({ contract }, { guide });
  assert.deepEqual(model.sections.find((section) => section.key === 'Parties')?.fields.map((field) => field.key), ['Required']);
  assert.deepEqual(model.sections.find((section) => section.key === 'Group')?.fields.map((field) => field.key), ['A', 'B']);
  assert.deepEqual(model.capabilityGaps, [{ section: 'Parties', fields: ['Optional Schema Field'], reason: 'schema-optional-fields-not-bound-for-creation' }]);
});


await test('generic authoring projects Core declaration constraints into repeatable controls', async () => {
  const contract = {
    status: 'ready',
    target: { schemaId: 'tiinex.handoff.v1', label: 'Handoff' },
    transitionType: 'create-artifact',
    creation: { inputBindings: [
      { input: 'Transfers', kind: 'named-declaration-section', section: 'Transfers', requiredFields: ['Transfer Kind', 'Description'], optionalFields: ['Controlling Artifact'], allowLiteralNone: false },
      { input: 'Required Context', kind: 'named-declaration-section', section: 'Required Context', requiredFields: ['Material', 'Purpose', 'Availability'], optionalFields: ['Material Reference'], allowLiteralNone: true }
    ] }
  };
  const guide = {
    schemaId: 'tiinex.handoff.v1',
    factoryDescriptor: {
      sections: [],
      declarations: [
        { group: 'Transfers', fieldConstraints: [
          { field: 'Transfer Kind', allowedValues: ['work', 'responsibility', 'work-and-responsibility'] },
          { field: 'Controlling Artifact', allowedShapes: ['Markdown Link'] }
        ] },
        { group: 'Required Context', fieldConstraints: [
          { field: 'Availability', allowedValues: ['available', 'unavailable', 'unresolved', 'unknown'] },
          { field: 'Material Reference', allowedShapes: ['Markdown Link'] }
        ] }
      ]
    }
  };
  const model = projectArtifactAuthoringModel({ contract }, { guide });
  const transfers = model.sections.find((section) => section.key === 'Transfers');
  const required = model.sections.find((section) => section.key === 'Required Context');
  assert.deepEqual(transfers?.fields.find((field) => field.key === 'Transfer Kind')?.allowedValues, ['work', 'responsibility', 'work-and-responsibility']);
  assert.deepEqual(transfers?.fields.find((field) => field.key === 'Controlling Artifact')?.allowedShapes, ['Markdown Link']);
  assert.deepEqual(required?.fields.find((field) => field.key === 'Availability')?.allowedValues, ['available', 'unavailable', 'unresolved', 'unknown']);
  assert.deepEqual(required?.fields.find((field) => field.key === 'Material Reference')?.allowedShapes, ['Markdown Link']);
  assert.equal(transfers?.fields.find((field) => field.key === 'Description')?.multiline, false);
  assert.equal(transfers?.fields.find((field) => field.key === 'Controlling Artifact')?.multiline, false);
  assert.equal(required?.fields.find((field) => field.key === 'Purpose')?.multiline, false);
});

await test('generic authoring reserves multiline controls for Core body bindings rather than structured declaration/group fields', async () => {
  const contract = {
    status: 'ready', target: { schemaId: 'tiinex.example.v1', label: 'Example' }, transitionType: 'create-artifact',
    creation: { inputBindings: [
      { input: 'Body', kind: 'section-body', section: 'Body', requirement: 'required' },
      { input: 'Group', kind: 'ordinary-group', section: 'Group', requiredFields: ['Summary'], optionalFields: [] }
    ] }
  };
  const guide = { schemaId: 'tiinex.example.v1', factoryDescriptor: { sections: [
    { group: 'Body', fieldConstraints: [] }, { group: 'Group', fieldConstraints: [] }
  ] } };
  const model = projectArtifactAuthoringModel({ contract }, { guide });
  assert.equal(model.sections.find((section) => section.key === 'Body')?.fields[0]?.multiline, true);
  assert.equal(model.sections.find((section) => section.key === 'Group')?.fields[0]?.multiline, false);
});


await test('generic authoring trusts shared Core draft status/severity and preserves exact finding details', async () => {
  const omission = {
    status: 'blocked',
    draft: null,
    findings: [{ severity: 'error', code: 'schema.reference.exact-target-omitted', message: 'Envelope Schema must use the qualified immutable target.' }],
    findingSummary: { counts: { error: 1 } }
  };
  assert.equal(artifactCreationReady(omission), false);
  assert.throws(() => requireArtifactCreationReady(omission), /schema\.reference\.exact-target-omitted:[^\n]*qualified immutable target/);

  const contradiction = {
    status: 'created-invalid',
    draft: { markdown: '# candidate' },
    findings: [{ severity: 'error', code: 'schema.reference.material-identity-contradiction', message: 'Resolved material belongs to another schema.' }],
    findingSummary: { counts: { error: 1 } }
  };
  assert.equal(artifactCreationReady(contradiction), false);
  assert.throws(() => requireArtifactCreationReady(contradiction), /schema\.reference\.material-identity-contradiction:[^\n]*another schema/);

  const warningOnly = {
    status: 'created-degraded',
    draft: { markdown: '# preserved candidate' },
    findings: [{ severity: 'warning', code: 'schema.reference.historical-reference-debt', message: 'Preserve existing bytes.' }],
    findingSummary: { counts: { error: 0 } }
  };
  assert.equal(artifactCreationReady(warningOnly), true);
  assert.doesNotThrow(() => requireArtifactCreationReady(warningOnly));

  const fs = await import('node:fs/promises');
  const hostGate = await fs.readFile(path.resolve(HERE, '..', 'src', 'core', 'artifactAuthoringQualification.ts'), 'utf8');
  assert.doesNotMatch(hostGate, /schema\.reference\.(?:exact-target-omitted|material-identity-contradiction)/);
  assert.doesNotMatch(hostGate, /markdown-link|plain-schema-id/);
});

await test('create-local-draft wrapper returns shared Core blocking findings unchanged for host presentation', async () => {
  const runtime = { root: '/runtime', entrypoint: '/runtime/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => undefined };
  const fx = fakeRunner((key) => {
    if (key.includes('create-local-draft')) return {
      code: 2,
      stdout: JSON.stringify({
        status: 'blocked',
        draft: null,
        findings: [{ severity: 'error', code: 'schema.reference.exact-target-omitted', message: 'Current Schema exact target is required.' }],
        findingSummary: { counts: { error: 1 } }
      }),
      stderr: ''
    };
    return undefined;
  });
  const result = await createArtifactDraft(runtime, 'tiinex.task.v1', '/repo', '.topics/task.trace.md', 'Task proof', { Summary: 'proof' }, null, 'create-artifact', fx.runner);
  assert.equal(result.status, 'blocked');
  assert.equal(result.findings[0].code, 'schema.reference.exact-target-omitted');
  assert.equal(result.findings[0].message, 'Current Schema exact target is required.');
  assert.throws(() => requireArtifactCreationReady(result), /ERROR schema\.reference\.exact-target-omitted: Current Schema exact target is required\./);
});

await test('Git Operator candidates come only from Core-qualified Workspace context and coalesce aliases by repository root', async () => {
  const candidates = projectGitOperatorCandidates([
    { workspaceId: 'vscode', localRepository: { root: '/repos/extension-vscode' } },
    { workspaceId: 'extension-vscode', hostRoot: '/repos/extension-vscode/' },
    { workspaceId: 'site', localRepository: { root: '/repos/site' } },
    { workspaceId: 'unmatched', localRepository: { root: '/repos/not-open' } }
  ], [
    { root: '/repos/extension-vscode', repository: 'origin-vscode', branch: 'main', clean: false },
    { root: '/repos/site', repository: 'origin-site', branch: 'refactor', clean: false },
    { root: '/repos/unqualified-open-repo', repository: 'origin-other', branch: 'main', clean: false }
  ]);
  assert.deepEqual(candidates.map((item) => ({ root: item.root, ids: item.workspaceIds })), [
    { root: '/repos/extension-vscode', ids: ['extension-vscode', 'vscode'] },
    { root: '/repos/site', ids: ['site'] }
  ]);
});

await test('Git Operator result report preserves exact per-repository partial outcomes', async () => {
  const report = gitOperatorResultMarkdown([
    { id: 'a', label: 'extension-vscode', root: '/repos/a', branch: 'main', upstream: 'origin/main', state: 'pushed', commitSha: 'a'.repeat(40), message: 'Tiinex: A' },
    { id: 'b', label: 'site', root: '/repos/b', branch: 'main', upstream: 'origin/main', state: 'push-failed', commitSha: 'b'.repeat(40), detail: 'tiinex.git.push-head-changed' },
    { id: 'c', label: 'core', root: '/repos/c', branch: 'main', upstream: '', state: 'blocked', detail: 'tiinex.git.missing-upstream' }
  ]);
  assert.match(report, /Pushed: 1 · Committed locally: 0 · Blocked\/failed: 2 · Skipped: 0/);
  assert.match(report, /## extension-vscode[\s\S]*Result: PUSHED/);
  assert.match(report, /## site[\s\S]*Result: PUSH FAILED[\s\S]*push-head-changed/);
  assert.match(report, /## core[\s\S]*Result: BLOCKED[\s\S]*missing-upstream/);
});

await test('post-stage Git policy is singular, SCM-first and debounced while redundant stage/commit/push command is absent', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  const automation = await fs.readFile(path.join(root, 'src', 'gitAutomation.ts'), 'utf8');
  const extension = await fs.readFile(path.join(root, 'src', 'extension.ts'), 'utf8');
  const gitApi = await fs.readFile(path.join(root, 'src', 'vscode', 'gitApi.ts'), 'utf8');
  const properties = manifest.contributes?.configuration?.properties || {};
  assert.equal(properties['tiinex.landing.commit'], undefined);
  assert.equal(properties['tiinex.landing.push'], undefined);
  assert.deepEqual(properties['tiinex.git.postStagePolicy']?.enum, ['do-nothing', 'ask', 'commit', 'commit-push']);
  assert.equal(properties['tiinex.git.postStagePolicy']?.default, 'ask');
  const scm = manifest.contributes?.menus?.['scm/sourceControl'] || [];
  assert.ok(scm.some((item) => item.command === 'tiinex.git.commitRepository' && item.when === 'scmProvider == git'));
  const palette = manifest.contributes?.menus?.commandPalette || [];
  assert.equal(palette.some((item) => item.command === 'tiinex.stageCommitPush'), false);
  assert.ok(palette.some((item) => item.command === 'tiinex.generateCommitMessage' && item.when === 'false'));
  assert.match(extension, /registerCommand\('tiinex\.git\.commitRepository'/);
  assert.match(extension, /registerGitAutomation\(context, extensionPath\)/);
  assert.match(automation, /const DEBOUNCE_MS = 750/);
  assert.match(automation, /watchGitRepositoryStates/);
  const automatic = automation.slice(automation.indexOf('const prepareAutomatic = async'), automation.indexOf('const schedule ='));
  assert.match(automatic, /stageAll:\s*false/);
  assert.match(automatic, /requireNoUnstaged:\s*true/);
  assert.match(automatic, /requireQualifiedTiinex:\s*false/);
  assert.match(automatic, /requireNoConflictMarkers:\s*true/);
  assert.match(automatic, /requirePushSafety:\s*policy === 'commit-push'/);
  assert.match(automatic, /staged\.some\(isTiinexArtifactPath\)/);
  assert.doesNotMatch(automatic, /validateStagedWithRuntime|projectStagedValidation/, 'Git post-stage must not become a second staged artifact validator');
  assert.match(automatic, /prepareBundledRuntime[\s\S]*?deriveMessage: async \(\) => \(await projectGitCommitProvenance/, 'shared Core derives exact Git commit provenance');
  assert.match(automation, /policy === 'ask'/);
  assert.match(automation, /lastPromptedAsk/);
  assert.match(automation, /Choose the Git outcome/);
  assert.match(automation, /'Commit',\s*\n\s*'Commit \+ Push',\s*\n\s*'Cancel'/);
  assert.doesNotMatch(automatic, /'Leave Staged'/);
  assert.match(automatic, /accepted === 'Commit \+ Push' && !prepared\.pushEligible/);
  assert.match(automatic, /pushExactReviewedStagedCommit\(root, commit\)/);
  assert.match(automatic, /accepted !== 'Commit' && accepted !== 'Commit \+ Push'/);
  assert.match(automation, /beginPostStageBatch/);
  assert.match(automation, /completePostStageBatch/);
  assert.match(automation, /Choose one Git outcome for this entire Merge\/Replace operation/);
  assert.match(automation, /post-stage \${batch\.policy} completed silently/);
  assert.doesNotMatch(automation, /tiinex\.landing\.stage/);
  assert.match(automation, /auto-committed[\s\S]*locally[\s\S]*but did not push it/);
  assert.match(automation, /requireQualifiedTiinex:\s*false/);
  assert.equal(isTiinexArtifactPath('.topics/current.trace.md'), true);
  assert.equal(isTiinexArtifactPath('./.topics/refactor/task.md'), true);
  assert.equal(isTiinexArtifactPath('.topics/current.trace.txt'), false);
  assert.equal(isTiinexArtifactPath('src/current.trace.md'), false);
  for (const label of ['Use existing staged changes', 'Stage All changes', 'Leave staged', 'Commit + Push']) assert.match(automation, new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(gitApi, /scmContextRepositoryRoot/);
  assert.match(gitApi, /repository\.state\.onDidChange/);
  assert.equal(normalizePostStagePolicy('ask'), 'ask');
  assert.equal(normalizePostStagePolicy('commit'), 'commit');
  assert.equal(normalizePostStagePolicy('commit-push'), 'commit-push');
  assert.equal(normalizePostStagePolicy('anything-else'), 'do-nothing');
  assert.match(gitAutomationBlockerText(new Error('tiinex.git.no-qualified-tiinex-artifact')), /source-only staging/);
  assert.match(gitAutomationBlockerText(new Error('tiinex.git.unstaged-remainder:src\/a.ts')), /unstaged changes remain/);
});

await test('post-stage reviewed preparation does not require Tiinex qualification', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-poststage-selection-test-'));
  await fs.mkdir(path.join(tmp, 'tools'), { recursive: true });
  const helper = path.join(tmp, 'tools', 'tiinex-commit-message.mjs');
  await fs.writeFile(helper, '// fixture');
  const sha = 'a'.repeat(40);
  const fx = fakeRunner((key) => {
    if (key === 'git diff --name-only --diff-filter=U -z') return { code: 0, stdout: '', stderr: '' };
    if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'main\n', stderr: '' };
    if (key === 'git rev-parse --abbrev-ref --symbolic-full-name @{u}') return { code: 1, stdout: '', stderr: '' };
    if (key === 'git rev-parse HEAD') return { code: 0, stdout: sha + '\n', stderr: '' };
    if (key === 'git diff --cached --name-only -z') return { code: 0, stdout: '.topics/001-unqualified.trace.md\0', stderr: '' };
    if (key === 'git diff --name-only -z' || key === 'git ls-files --others --exclude-standard -z') return { code: 0, stdout: '', stderr: '' };
    if (key === 'git status --porcelain=v1 -z --untracked-files=all') return { code: 0, stdout: 'A  .topics/001-unqualified.trace.md\0', stderr: '' };
    if (key === 'git diff --cached --raw -z --no-renames') return { code: 0, stdout: 'raw\0', stderr: '' };
    if (key.startsWith('node ' + helper)) return { code: 0, stdout: '.topics/001 [task] unresolved Parent is allowed in ordinary Git history\n', stderr: '' };
    return { code: 0, stdout: '', stderr: '' };
  });
  try {
    const prepared = await prepareReviewedStagedCommit(tmp, 'node', {
      stageAll: false, requireNoUnstaged: true, requireQualifiedTiinex: false, requirePushSafety: false, requireNoConflictMarkers: true
    }, undefined, fx.runner);
    assert.deepEqual(prepared.stagedPaths, ['.topics/001-unqualified.trace.md']);
    assert.equal(prepared.validationState, 'ready');
    assert.deepEqual(prepared.stagedTiinexPaths, []);
    assert.match(prepared.message, /unresolved Parent is allowed/);
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
});

await test('reviewed staged preparation rejects conflicts before explicit Stage All', async () => {
  const fx = fakeRunner((key) => {
    if (key === 'git diff --name-only --diff-filter=U -z') return { code: 0, stdout: 'conflicted.ts\0', stderr: '' };
    return { code: 0, stdout: '', stderr: '' };
  });
  await rejectsCode(() => prepareReviewedStagedCommit('/repo', 'node', {
    stageAll: true, requireNoUnstaged: false, requireQualifiedTiinex: false, requirePushSafety: false
  }, undefined, fx.runner), 'tiinex.git.unresolved-conflicts:conflicted.ts');
  assert.equal(fx.calls.some((call) => call.command === 'git' && call.args[0] === 'add'), false);
});

await test('automatic reviewed staging refuses source-only closure and never commits it', async () => {
  const sha = 'a'.repeat(40);
  const fx = fakeRunner((key) => {
    if (key === 'git diff --name-only --diff-filter=U -z') return { code: 0, stdout: '', stderr: '' };
    if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'main\n', stderr: '' };
    if (key === 'git rev-parse --abbrev-ref --symbolic-full-name @{u}') return { code: 0, stdout: 'origin/main\n', stderr: '' };
    if (key === 'git rev-parse HEAD') return { code: 0, stdout: sha + '\n', stderr: '' };
    if (key === 'git diff --cached --name-only -z') return { code: 0, stdout: 'src/a.ts\0', stderr: '' };
    if (key === 'git diff --name-only -z' || key === 'git ls-files --others --exclude-standard -z') return { code: 0, stdout: '', stderr: '' };
    if (key.startsWith('git rev-list --count ')) return { code: 0, stdout: '0\n', stderr: '' };
    if (key === 'git status --porcelain=v1 -z --untracked-files=all') return { code: 0, stdout: 'M  src/a.ts\0', stderr: '' };
    if (key === 'git diff --cached --raw -z --no-renames') return { code: 0, stdout: 'raw\0', stderr: '' };
    return { code: 0, stdout: '', stderr: '' };
  });
  await rejectsCode(() => prepareReviewedStagedCommit('/repo', 'node', {
    stageAll: false, requireNoUnstaged: true, requireQualifiedTiinex: true, requirePushSafety: false
  }, async () => ({ state: 'ready', stagedTiinexPaths: [], ignoredStagedPaths: [] }), fx.runner), 'tiinex.git.no-qualified-tiinex-artifact');
  assert.equal(fx.calls.some((call) => call.command === 'git' && call.args[0] === 'commit'), false);
  assert.equal(fx.calls.some((call) => call.command === 'git' && call.args[0] === 'push'), false);
});

await test('automatic reviewed staging fails closed while relevant unstaged changes remain', async () => {
  const sha = 'a'.repeat(40);
  const fx = fakeRunner((key) => {
    if (key === 'git diff --name-only --diff-filter=U -z') return { code: 0, stdout: '', stderr: '' };
    if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'main\n', stderr: '' };
    if (key === 'git rev-parse --abbrev-ref --symbolic-full-name @{u}') return { code: 0, stdout: 'origin/main\n', stderr: '' };
    if (key === 'git rev-parse HEAD') return { code: 0, stdout: sha + '\n', stderr: '' };
    if (key === 'git diff --cached --name-only -z') return { code: 0, stdout: '.topics/a.trace.md\0', stderr: '' };
    if (key === 'git diff --name-only -z') return { code: 0, stdout: 'src/pending.ts\0', stderr: '' };
    if (key === 'git ls-files --others --exclude-standard -z') return { code: 0, stdout: '', stderr: '' };
    return { code: 0, stdout: '', stderr: '' };
  });
  await rejectsCode(() => prepareReviewedStagedCommit('/repo', 'node', {
    stageAll: false, requireNoUnstaged: true, requireQualifiedTiinex: true, requirePushSafety: false
  }, async () => ({ state: 'ready', stagedTiinexPaths: ['.topics/a.trace.md'], ignoredStagedPaths: [] }), fx.runner), 'tiinex.git.unstaged-remainder:src/pending.ts');
  assert.equal(fx.calls.some((call) => call.args[0] === 'commit'), false);
});

await test('reviewed staged preparation re-verifies exact working fingerprint after validation and message derivation', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-reviewed-drift-'));
  const sha = 'a'.repeat(40);
  let statusReads = 0;
  const fx = fakeRunner((key) => {
    if (key === 'git diff --name-only --diff-filter=U -z') return { code: 0, stdout: '', stderr: '' };
    if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'main\n', stderr: '' };
    if (key === 'git rev-parse --abbrev-ref --symbolic-full-name @{u}') return { code: 0, stdout: 'origin/main\n', stderr: '' };
    if (key === 'git rev-parse HEAD') return { code: 0, stdout: sha + '\n', stderr: '' };
    if (key === 'git diff --cached --name-only -z') return { code: 0, stdout: '.topics/a.trace.md\0', stderr: '' };
    if (key.startsWith('git rev-list --count ')) return { code: 0, stdout: '0\n', stderr: '' };
    if (key === 'git status --porcelain=v1 -z --untracked-files=all') return { code: 0, stdout: (++statusReads === 1 ? 'M  .topics/a.trace.md\0' : 'MM .topics/a.trace.md\0'), stderr: '' };
    if (key === 'git diff --cached --raw -z --no-renames') return { code: 0, stdout: 'raw\0', stderr: '' };
    return { code: 0, stdout: '', stderr: '' };
  });
  try {
    await rejectsCode(() => prepareReviewedStagedCommit(tmp, 'node', {
      stageAll: false, requireNoUnstaged: false, requireQualifiedTiinex: true, requirePushSafety: false
    }, async () => ({ state: 'ready', stagedTiinexPaths: ['.topics/a.trace.md'], ignoredStagedPaths: [] }), fx.runner), 'tiinex.git.working-state-changed-during-preparation');
    assert.equal(fx.calls.some((call) => call.args[0] === 'commit'), false);
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
});

await test('explicit reviewed source-only flow can commit locally without an upstream but cannot imply push', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-reviewed-manual-'));
  const pre = 'a'.repeat(40);
  const post = 'b'.repeat(40);
  let committed = false;
  const fx = fakeRunner((key) => {
    if (key === 'git diff --name-only --diff-filter=U -z') return { code: 0, stdout: '', stderr: '' };
    if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'main\n', stderr: '' };
    if (key === 'git rev-parse --abbrev-ref --symbolic-full-name @{u}') return { code: 128, stdout: '', stderr: 'no upstream' };
    if (key === 'git rev-parse HEAD') return { code: 0, stdout: (committed ? post : pre) + '\n', stderr: '' };
    if (key === 'git diff --cached --name-only -z') return { code: 0, stdout: 'src/a.ts\0', stderr: '' };
    if (key === 'git status --porcelain=v1 -z --untracked-files=all') return { code: 0, stdout: 'M  src/a.ts\0', stderr: '' };
    if (key === 'git diff --cached --raw -z --no-renames') return { code: 0, stdout: 'raw-source\0', stderr: '' };
    if (key === 'git commit -m Tiinex: Update ' + path.basename(tmp)) { committed = true; return { code: 0, stdout: '', stderr: '' }; }
    return { code: 0, stdout: '', stderr: '' };
  });
  try {
    const prepared = await prepareReviewedStagedCommit(tmp, 'node', {
      stageAll: false, requireNoUnstaged: false, requireQualifiedTiinex: false, requirePushSafety: false
    }, async () => ({ state: 'ready', stagedTiinexPaths: [], ignoredStagedPaths: [] }), fx.runner);
    assert.equal(prepared.pushEligible, false);
    assert.equal(prepared.pushBlocker, 'tiinex.git.missing-upstream');
    assert.equal(prepared.message, `Tiinex: Update ${path.basename(tmp)}`);
    const commit = await commitPreparedReviewedStaged(tmp, prepared, prepared.message, fx.runner);
    assert.equal(commit.commitSha, post);
    await rejectsCode(() => pushExactReviewedStagedCommit(tmp, commit, fx.runner), 'tiinex.git.missing-upstream');
    assert.equal(fx.calls.some((call) => call.args[0] === 'push'), false);
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
});

await test('reviewed Commit + Push publishes only the exact same-operation commit', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-reviewed-push-'));
  const pre = 'a'.repeat(40);
  const post = 'b'.repeat(40);
  let committed = false;
  let pushed = false;
  const fx = fakeRunner((key) => {
    if (key === 'git diff --name-only --diff-filter=U -z') return { code: 0, stdout: '', stderr: '' };
    if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'main\n', stderr: '' };
    if (key === 'git rev-parse --abbrev-ref --symbolic-full-name @{u}') return { code: 0, stdout: 'origin/main\n', stderr: '' };
    if (key === 'git rev-parse HEAD') return { code: 0, stdout: (committed ? post : pre) + '\n', stderr: '' };
    if (key === 'git diff --cached --name-only -z') return { code: 0, stdout: '.topics/a.trace.md\0', stderr: '' };
    if (key === 'git rev-list --count @{u}..HEAD') return { code: 0, stdout: `${committed && !pushed ? 1 : 0}\n`, stderr: '' };
    if (key === 'git rev-list --count HEAD..@{u}') return { code: 0, stdout: '0\n', stderr: '' };
    if (key === 'git status --porcelain=v1 -z --untracked-files=all') return { code: 0, stdout: 'M  .topics/a.trace.md\0', stderr: '' };
    if (key === 'git diff --cached --raw -z --no-renames') return { code: 0, stdout: 'raw-tiinex\0', stderr: '' };
    if (key === 'git commit -m Tiinex: Update ' + path.basename(tmp)) { committed = true; return { code: 0, stdout: '', stderr: '' }; }
    if (key === 'git push') { pushed = true; return { code: 0, stdout: '', stderr: '' }; }
    return { code: 0, stdout: '', stderr: '' };
  });
  try {
    const prepared = await prepareReviewedStagedCommit(tmp, 'node', {
      stageAll: false, requireNoUnstaged: true, requireQualifiedTiinex: true, requirePushSafety: true
    }, async () => ({ state: 'ready', stagedTiinexPaths: ['.topics/a.trace.md'], ignoredStagedPaths: [] }), fx.runner);
    assert.equal(prepared.pushEligible, true);
    const commit = await commitPreparedReviewedStaged(tmp, prepared, prepared.message, fx.runner);
    await pushExactReviewedStagedCommit(tmp, commit, fx.runner);
    assert.equal(pushed, true);
    assert.equal(fx.calls.filter((call) => call.args[0] === 'push').length, 1);
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
});

await test('Stage All and Reset Dirty are the only visible multi-workspace Git convenience commands and the retired review/commit/push form is removed', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  const extension = await fs.readFile(path.join(root, 'src', 'extension.ts'), 'utf8');
  const command = await fs.readFile(path.join(root, 'src', 'commit.ts'), 'utf8');
  const ids = new Set((manifest.contributes?.commands || []).map((item) => item.command));
  assert.equal(ids.has('tiinex.stageAllWorkspaces'), true);
  assert.equal(ids.has('tiinex.resetAllDirtyWorkspaces'), true);
  assert.equal(ids.has('tiinex.stageCommitPushMany'), false);
  assert.equal(ids.has('tiinex.stageCommitPush'), false);
  assert.match(extension, /resetAllDirtyWorkspacesCommand/);
  assert.match(command, /picker\.items = \[no, yes\]/);
  assert.match(command, /picker\.activeItems = \[no\]/);
  assert.match(command, /discardWorkingTree\(root\)/);
  assert.doesNotMatch(extension, /stageCommitPushManyCommand|stageCommitPushCommand|tiinex\.stageCommitPushMany|tiinex\.stageCommitPush/);
  assert.doesNotMatch(command, /reviewGitOperatorRepositories|Git Operator · Select repositories|Push Exact Commits/);
  await assert.rejects(() => fs.access(path.join(root, 'src', 'gitOperatorPanel.ts')));
});

await test('linked-extension Local and Latest shortcuts are distinct portable npm build scripts while the original build task stays unchanged', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const taskFile = JSON.parse(await fs.readFile(path.join(root, '.vscode', 'tasks.json'), 'utf8'));
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  const byLabel = new Map((taskFile.tasks || []).map((item) => [item.label, item]));
  const original = byLabel.get('Tiinex: Build linked extension');
  const local = byLabel.get('Tiinex: Build linked extension (Local)');
  const latest = byLabel.get('Tiinex: Build linked extension (Latest)');
  assert.equal(original?.script, 'dev:build');
  assert.deepEqual(original?.dependsOn, ['Tiinex: npm install']);
  assert.equal(original?.group?.isDefault, true);
  assert.equal(manifest.scripts?.['dev:build:local'], 'node scripts/core-mode.mjs all-local && npm run dev:build');
  assert.equal(manifest.scripts?.['dev:build:latest'], 'node scripts/core-mode.mjs all-latest && npm run dev:build');
  assert.equal(local?.type, 'npm');
  assert.equal(local?.script, 'dev:build:local');
  assert.equal(local?.dependsOn, undefined);
  assert.deepEqual(local?.group, { kind: 'test', isDefault: true });
  assert.equal(latest?.type, 'npm');
  assert.equal(latest?.script, 'dev:build:latest');
  assert.equal(latest?.dependsOn, undefined);
  assert.deepEqual(latest?.group, { kind: 'build', isDefault: false });
  assert.notEqual(local?.script, latest?.script);
});

await test('Git Operator preparation rejects unrelated ahead state before staging', async () => {
  const fx = fakeRunner((key) => {
    if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'main\n', stderr: '' };
    if (key === 'git rev-parse --abbrev-ref --symbolic-full-name @{u}') return { code: 0, stdout: 'origin/main\n', stderr: '' };
    if (key === 'git rev-list --count @{u}..HEAD') return { code: 0, stdout: '2\n', stderr: '' };
    if (key === 'git rev-list --count HEAD..@{u}') return { code: 0, stdout: '0\n', stderr: '' };
    return { code: 0, stdout: '', stderr: '' };
  });
  await rejectsCode(() => prepareGitOperatorCommit('/repo', 'node', undefined, fx.runner), 'tiinex.git.pre-operation-upstream-not-aligned:2:0');
  assert.equal(fx.calls.some((call) => call.command === 'git' && call.args[0] === 'add'), false);
});

await test('Git Operator preparation stages, validates, derives with the repository helper, and snapshots the reviewed state in order', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-git-operator-prepare-'));
  await fs.mkdir(path.join(tmp, 'tools'), { recursive: true });
  const helper = path.join(tmp, 'tools', 'tiinex-commit-message.mjs');
  await fs.writeFile(helper, '// fixture');
  const sha = 'a'.repeat(40);
  const order = [];
  const fx = fakeRunner((key) => {
    if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'main\n', stderr: '' };
    if (key === 'git rev-parse --abbrev-ref --symbolic-full-name @{u}') return { code: 0, stdout: 'origin/main\n', stderr: '' };
    if (key.startsWith('git rev-list --count ')) return { code: 0, stdout: '0\n', stderr: '' };
    if (key === 'git rev-parse HEAD') return { code: 0, stdout: sha + '\n', stderr: '' };
    if (key === 'git diff --cached --quiet') return { code: 1, stdout: '', stderr: '' };
    if (key === 'git diff --cached --name-only --diff-filter=ACMR -z') return { code: 0, stdout: '.topics/a.trace.md\0notes.txt\0', stderr: '' };
    if (key.startsWith('node ' + helper)) { order.push('helper'); return { code: 0, stdout: 'Tiinex: derived\n', stderr: '' }; }
    if (key === 'git status --porcelain=v1 -z --untracked-files=all') return { code: 0, stdout: 'M  .topics/a.trace.md\0M  notes.txt\0', stderr: '' };
    if (key === 'git diff --cached --raw -z --no-renames') return { code: 0, stdout: ':100644 100644 a b M\0.topics/a.trace.md\0', stderr: '' };
    return { code: 0, stdout: '', stderr: '' };
  });
  try {
    const prepared = await prepareGitOperatorCommit(tmp, 'node', async (paths) => {
      order.push('validate');
      assert.deepEqual(paths, ['.topics/a.trace.md', 'notes.txt']);
      return { state: 'ready', stagedTiinexPaths: ['.topics/a.trace.md'], ignoredStagedPaths: [] };
    }, fx.runner);
    const commands = fx.calls.map((call) => `${call.command} ${call.args.join(' ')}`);
    assert.equal(prepared.branch, 'main');
    assert.equal(prepared.upstream, 'origin/main');
    assert.equal(prepared.headBefore, sha);
    assert.equal(prepared.message, 'Tiinex: derived');
    assert.deepEqual(prepared.stagedTiinexPaths, ['.topics/a.trace.md']);
    assert.deepEqual(order, ['validate', 'helper']);
    assert.ok(commands.indexOf('git add -A') < commands.indexOf('git diff --cached --name-only --diff-filter=ACMR -z'));
    assert.ok(commands.indexOf('git diff --cached --name-only --diff-filter=ACMR -z') < commands.findIndex((item) => item.startsWith('node ')));
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
});

await test('Git Operator commit fails closed when working state changes after review', async () => {
  const prepared = {
    branch: 'main', upstream: 'origin/main', headBefore: 'a'.repeat(40), message: 'Tiinex: original', stagedPaths: ['a.txt'], stagedTiinexPaths: [], ignoredStagedPaths: [], validationState: 'ready', statusSnapshot: 'M  a.txt\0', stagedDiffSnapshot: 'raw-before'
  };
  const fx = fakeRunner((key) => {
    if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'main\n', stderr: '' };
    if (key === 'git rev-parse --abbrev-ref --symbolic-full-name @{u}') return { code: 0, stdout: 'origin/main\n', stderr: '' };
    if (key === 'git rev-parse HEAD') return { code: 0, stdout: prepared.headBefore + '\n', stderr: '' };
    if (key.startsWith('git rev-list --count ')) return { code: 0, stdout: '0\n', stderr: '' };
    if (key === 'git status --porcelain=v1 -z --untracked-files=all') return { code: 0, stdout: 'MM a.txt\0', stderr: '' };
    return { code: 0, stdout: '', stderr: '' };
  });
  await rejectsCode(() => commitPreparedGitOperator('/repo', prepared, 'Tiinex: edited', fx.runner), 'tiinex.git.working-state-changed-after-review');
  assert.equal(fx.calls.some((call) => call.args[0] === 'commit'), false);
});

await test('Git Operator commit and push bind publication to exactly the reviewed commit', async () => {
  const pre = 'a'.repeat(40);
  const post = 'b'.repeat(40);
  let committed = false;
  let pushed = false;
  const prepared = {
    branch: 'main', upstream: 'origin/main', headBefore: pre, message: 'Tiinex: original', stagedPaths: ['a.txt'], stagedTiinexPaths: [], ignoredStagedPaths: [], validationState: 'ready', statusSnapshot: 'M  a.txt\0', stagedDiffSnapshot: 'raw-reviewed'
  };
  const fx = fakeRunner((key) => {
    if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'main\n', stderr: '' };
    if (key === 'git rev-parse --abbrev-ref --symbolic-full-name @{u}') return { code: 0, stdout: 'origin/main\n', stderr: '' };
    if (key === 'git rev-parse HEAD') return { code: 0, stdout: (committed ? post : pre) + '\n', stderr: '' };
    if (key === 'git rev-list --count @{u}..HEAD') return { code: 0, stdout: `${committed && !pushed ? 1 : 0}\n`, stderr: '' };
    if (key === 'git rev-list --count HEAD..@{u}') return { code: 0, stdout: '0\n', stderr: '' };
    if (key === 'git status --porcelain=v1 -z --untracked-files=all') return { code: 0, stdout: prepared.statusSnapshot, stderr: '' };
    if (key === 'git diff --cached --raw -z --no-renames') return { code: 0, stdout: prepared.stagedDiffSnapshot, stderr: '' };
    if (key === 'git commit -m Tiinex: edited') { committed = true; return { code: 0, stdout: '', stderr: '' }; }
    if (key === 'git push') { pushed = true; return { code: 0, stdout: '', stderr: '' }; }
    return { code: 0, stdout: '', stderr: '' };
  });
  const commit = await commitPreparedGitOperator('/repo', prepared, 'Tiinex: edited', fx.runner);
  assert.equal(commit.commitSha, post);
  assert.equal(commit.message, 'Tiinex: edited');
  await pushExactGitOperatorCommit('/repo', commit, fx.runner);
  assert.equal(pushed, true);
  assert.equal(fx.calls.filter((call) => call.args[0] === 'push').length, 1);
});

await test('Git Operator exact push rejects a changed HEAD without pushing', async () => {
  const commit = { branch: 'main', upstream: 'origin/main', headBefore: 'a'.repeat(40), message: 'Tiinex: reviewed', commitSha: 'b'.repeat(40) };
  const fx = fakeRunner((key) => {
    if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'main\n', stderr: '' };
    if (key === 'git rev-parse --abbrev-ref --symbolic-full-name @{u}') return { code: 0, stdout: 'origin/main\n', stderr: '' };
    if (key === 'git rev-parse HEAD') return { code: 0, stdout: 'c'.repeat(40) + '\n', stderr: '' };
    return { code: 0, stdout: '', stderr: '' };
  });
  await rejectsCode(() => pushExactGitOperatorCommit('/repo', commit, fx.runner), 'tiinex.git.push-head-changed');
  assert.equal(fx.calls.some((call) => call.args[0] === 'push'), false);
});

await test('generic Artifact Authoring renders Core contracts while Handoff host actions remain separate', async () => {
  const fs = await import('node:fs/promises');
  const authoring = await fs.readFile(path.resolve(HERE, '..', 'src', 'authoring.ts'), 'utf8');
  const model = await fs.readFile(path.resolve(HERE, '..', 'src', 'core', 'artifactAuthoringModel.ts'), 'utf8');
  const panel = await fs.readFile(path.resolve(HERE, '..', 'src', 'artifactAuthoringPanel.ts'), 'utf8');
  const tree = await fs.readFile(path.resolve(HERE, '..', 'src', 'operatorTrees.ts'), 'utf8');
  assert.match(authoring, /inspectArtifactCreationContract/);
  assert.match(authoring, /projectArtifactSchemaGuide/);
  assert.match(authoring, /projectArtifactAuthoringModel/);
  assert.match(authoring, /createArtifactDraft/);
  assert.match(authoring, /projectArtifactMaterialization/);
  assert.doesNotMatch(authoring, /createHandoffFromForm|prepareSimpleHandoffDraft|writePreparedSimpleHandoffDraft|projectHandoffAuthoringPlan|createHandoffDraft/);
  const bootstrap = await fs.readFile(path.resolve(HERE, '..', 'src', 'tiinex', 'bootstrap.ts'), 'utf8');
  assert.doesNotMatch(bootstrap, /projectHandoffAuthoringPlan|createHandoffDraft/);
  assert.doesNotMatch(authoring, /path-planner-capability-gap/);
  assert.match(model, /intentionally knows no artifact-specific field[\s\S]*semantics/);
  assert.doesNotMatch(model, /\bFrom\b|\bTo\b|Transfers|Required Context/);
  assert.match(panel, /Schema and validation are projected by Tiinex Core/);
  assert.doesNotMatch(panel, /Core authoring boundary/);
  assert.match(panel, /const capabilityGaps = '';/, 'form must not misrepresent schema-only optional fields as editable Core-authorized fields');
  assert.match(panel, /Transition neighborhood/);
  assert.match(panel, /Core-qualified Transition definitions available to this artifact type/);
  assert.match(panel, /applyAssist/);
  assert.match(panel, /assistCapabilityErrors/);
  assert.match(panel, /cannot be written by the current Core creation contract/);
  assert.doesNotMatch(panel, /Additional carrier Roles/);
  assert.match(panel, /Attach to Outgoing/);
  assert.match(panel, /Close when done/);
  assert.match(panel, /closeWhenDone/);
  assert.match(panel, /submission\.closeWhenDone !== false/);
  assert.match(panel, /type: 'created'/);
  assert.match(panel, /Preview/);
  assert.match(panel, /repeatable-section/);
  assert.match(panel, /__tiinexSetTemplateValue/);
  assert.match(panel, /addEventListener\('change',applyTemplate\)/);
  assert.match(panel, /addEventListener\('input',applyTemplate\)/);
  assert.match(panel, /applyTemplate\(\);/);
  assert.match(panel, /Array\.isArray\(value\)/);
  assert.match(panel, /panel\.dispose\(\)/);
  assert.match(panel, /fieldAssists/);
  assert.match(panel, /renderTransitionNeighborhood/);
  assert.match(tree, /'Return To': returnToEndpoint\.label/);
  assert.match(tree, /endpointSelections: \{ From: fromEndpoint, To: toEndpoint, 'Return To': returnToEndpoint \}/);
  assert.match(tree, /beginArtifactAuthoring/);
  assert.match(tree, /attachHandoffFromWorkspace/);
  assert.match(tree, /Core-qualified Handoff artifacts only/);
  assert.doesNotMatch(tree, /toLocaleString\(\)/);
  assert.match(tree, /detail: `\$\{handoff\.description\} · \$\{normalizePath\(handoff\.path \|\| ''\)\}`/);
  assert.match(tree, /private async revealTransportPackage/);
  assert.match(tree, /revealFileInNativeFolder/);
  assert.match(tree, /loadHandoffRouteChoicesForSource/);
  assert.match(tree, /Core-projected Handoff lineage/);
  assert.doesNotMatch(tree, /pickAdditionalCarrierRoles|Additional carrier Roles \(optional\)/);
  assert.doesNotMatch(tree, /pickCoreQualifiedParticipantSet/);
  const participantPicker = await fs.readFile(path.resolve(HERE, '..', 'src', 'vscode', 'outgoingParticipantController.ts'), 'utf8');
  assert.match(participantPicker, /void vscode\.window\.showInformationMessage\('No additional Core-qualified participants/, 'no-participant informational toast must not gate the subsequent Outgoing refresh');
  assert.doesNotMatch(participantPicker, /await vscode\.window\.showInformationMessage\('No additional Core-qualified participants/, 'no-participant informational toast must remain non-blocking');
  assert.match(participantPicker, /projection\.state === 'blocked'/);
  assert.match(participantPicker, /Tiinex Attach Handoff blocked/);
  assert.match(participantPicker, /projection\.state !== 'qualified' \|\| !projection\.roles\.length/);
  assert.match(participantPicker, /No additional Core-qualified participants are established/);
  assert.match(participantPicker, /attached without participant Role pointers/);
  assert.match(participantPicker, /Additional participants · current Roles/);
  assert.match(participantPicker, /canPickMany: true/);
  assert.match(participantPicker, /Workspace-local Role identity is requalified by Core before Attach and Pack/);
  assert.match(participantPicker, /acceptCoreParticipantProjection/);
  assert.match(participantPicker, /selected-not-projected/);
  assert.match(participantPicker, /showQuickPick/);
  assert.doesNotMatch(participantPicker, /endpointCatalog|currentRoleChoices|loadHandoffEndpointChoices/);
  assert.match(tree, /projectOutgoingParticipants/);
  assert.match(tree, /projectHandoffPackageParticipants/);
  assert.match(tree, /Core-qualified participant Role/);
  assert.match(tree, /participant authority unresolved/);
  assert.match(tree, /participant projection blocked/);
  assert.match(tree, /Active speaker labels are host-local presentation only and do not create Party identity, Role holding, holder binding, semantic participation, delegation or acceptance/);
  assert.match(bootstrap, /projectTransitionCatalog/);
  assert.match(bootstrap, /project-transition-catalog/);
  assert.match(bootstrap, /projectTransitionNeighborhood/);
  assert.match(bootstrap, /project-transition-neighborhood/);
  assert.match(tree, /schemaTransitionNeighborhood/);
  assert.match(tree, /projectTransitionNeighborhood/);
  assert.doesNotMatch(tree, /transitionAuthoringNeighborhood/);
  assert.match(tree, /Attachment does not mean applicable, executable, recommended, or ordered/);
  assert.match(await fs.readFile(path.resolve(HERE, '..', 'src', 'core', 'artifactAuthoringPresets.ts'), 'utf8'), /candidate\.authoringProfile\?\.state === 'qualified'/);
  assert.match(tree, /return projectTransitionAuthoringPresets\(transitionDefinitions\)/);
  const manualPresentation = projectTransitionAuthoringPresets([]);
  assert.equal(manualPresentation.templateLabel, 'Preset / intent');
  assert.equal(manualPresentation.selectedTemplateId, 'manual');
  assert.deepEqual(manualPresentation.templates.map(({id, label, defaults}) => ({id, label, defaults})), [{id: 'manual', label: 'Manual / custom', defaults: {}}]);
  assert.doesNotMatch(tree, /id: 'work'|id: 'conversation'|id: 'discuss'/);
  assert.doesNotMatch(tree, /bounded-work Handoff contract|bounded live conversation or brainstorm|bounded review Handoff contract/);
  assert.match(panel, /input\.templateLabel \|\| 'Preset'/);
  assert.match(panel, /resetTemplateField/);
  assert.match(tree, /loadArtifactAuthoringCatalog/);
  assert.match(tree, /pickArtifactSchema/);
  assert.match(tree, /pickArtifactParent/);
  assert.match(tree, /Parent Workspace/);
  assert.match(tree, /label: 'Leaves'/);
  assert.match(tree, /label: 'Full lineage'/);
  assert.match(tree, /parent\.role === 'loaded-leaf-candidate'/);
  assert.match(tree, /stat\(safeTarget\(choice\.root, normalizePath\(parent\.path\)\)\)/);
  assert.match(tree, /qualifyArtifactDraftParent/);
  assert.match(tree, /Tiinex qualifying selected Parent/);
  assert.match(tree, /Selected Parent is not qualified for native continuation/);
  assert.match(tree, /parentArtifact\.qualifiedRecord = await vscode\.window\.withProgress/);
  assert.match(tree, /parentArtifact \? \(parentArtifact\.qualifiedRecord \|\| qualifyArtifactDraftParent/);
  assert.match(tree, /showArtifactAuthoring/);
  assert.match(tree, /const explicitSlug = String\(submission\.slug \|\| ''\)\.trim\(\)/);
  assert.match(tree, /pathTitle = `\$\{from\} to \$\{to\}`/);
  assert.match(tree, /Core still owns[\s\S]*slugification, lineage dimensioning, collision handling and allocation/);
  assert.match(tree, /loadArtifactAuthoringModel\(this\.extensionPath, schemaId, transition\)/);
  assert.match(tree, /if \(submission\.attachToOutgoing\)[\s\S]*?!attachAvailable \|\| schemaId !== 'tiinex\.handoff\.v1'/);
  assert.match(tree, /Handoff artifacts only/);
  assert.match(tree, /this Workspace is not selected in Outgoing/);
  assert.match(panel, /attachUnavailableReason/);
  assert.match(tree, /qualifyExistingHandoff/);
  assert.doesNotMatch(tree, /handoffFieldAssists|handoffTemplates/);
  assert.match(tree, /openArtifactAuthoringPanel/);
  assert.match(tree, /ensureOutgoingAuthoringRoot/);
  assert.match(tree, /trackOutgoingHandoff/);
  assert.match(tree, /root: parentRoot/);
  assert.match(tree, /root: local\.choice\.root/);
  assert.match(tree, /Participant Role pointer ·/);
  assert.match(tree, /final carrier path pending Pack/);
  assert.match(tree, /Participant Role:/);
  assert.match(tree, /attachOutgoingHandoffNode/);
  assert.match(tree, /detachOutgoingHandoffNode/);
  assert.match(tree, /async beginArtifactAuthoring\(resource\?: vscode\.Uri, preselectedSchemaId = ''\)/);
  assert.match(tree, /pickArtifactSchema\(catalog, preselectedSchemaId\)/);
  assert.match(tree, /loadArtifactAuthoringModel\(this\.extensionPath, preselectedSchemaId, 'continue-from-record'\)/);
  assert.match(tree, /continuationModel\.status === 'ready'/);
  assert.match(tree, /register\('tiinex\.artifact\.newFeedback', \(resource\?: vscode\.Uri\) => this\.beginArtifactAuthoring\(resource, 'tiinex\.feedback\.v1'\)\)/);
  assert.match(tree, /register\('tiinex\.artifact\.newHandoff', \(resource\?: vscode\.Uri\) => this\.beginArtifactAuthoring\(resource, 'tiinex\.handoff\.v1'\)\)/);
  assert.doesNotMatch(tree, /newHandoffFromExplorer/);
  assert.match(tree, /attachHandoffFromExplorer/);
  assert.match(tree, /return exact \|\| null/);
  assert.match(tree, /authoring is not currently qualified by Core for the selected context\. No artifact was written/);
  assert.match(tree, /preselectedSchemaId/);
  assert.doesNotMatch(tree, /Create exact Core-qualified/);
  assert.doesNotMatch(tree, /tiinex\.authoring\.cancelled/);
  assert.match(tree, /decorateOutgoingWorkspaceFileNodes/);
  assert.match(tree, /Local Workspace source was not selected/);
  assert.match(tree, /routeId: routeChoiceKey\(\{ pointerless: true \}\)/);
  assert.doesNotMatch(tree, /This Outgoing continues an Incoming Handoff carrier, so Pack needs at least one attached Handoff route/);
  assert.match(tree, /void vscode\.window\.showInformationMessage\(`Created \${created\.draft\.path}`\)/);
  assert.match(tree, /refreshDiscoveryAfterPack/);
  assert.doesNotMatch(tree, /participantRoles: item\.participants/);
  assert.match(tree, /workspaceSourceOverrides/);
  assert.match(tree, /effectiveOutgoingWorkspaceRoot\(workspace: OutgoingWorkspace\): string \{\s*return workspace\.stagedRoot \|\| workspace\.root/);
  assert.match(tree, /const root = this\.effectiveOutgoingWorkspaceRoot\(item\);\s*if \(root\) workspaceSourceOverrides\.push/);
  assert.match(tree, /const outputDirectory = this\.outgoingFolder\(\) \|\| await this\.selectOutgoingFolder\(this\.discoveryFolder\(\) \|\| undefined, false\)/);
  assert.match(tree, /defaultUri: defaultFolder \? vscode\.Uri\.file\(path\.resolve\(defaultFolder\)\) : undefined/);
  assert.match(tree, /outputDirectory,/);
  assert.match(tree, /ConfigurationTarget\.Global/);
  assert.match(tree, /Tiinex packing Workspace carrier/);
  assert.match(tree, /Tiinex packing Handoff carrier/);
  assert.match(tree, /Tiinex qualifying participant authority/);
  assert.match(tree, /pickOutgoingParentTopology/);
  assert.match(tree, /Consolidate all \${routes\.length} qualified parent routes/);
  assert.match(tree, /Core allocates the canonical N\+1 consolidation child/);
  assert.match(tree, /packageParentRoutePointer/);
  assert.match(tree, /packageConsolidation/);
  assert.match(tree, /reportProgress: \(message\) => progress\.report\(\{ message \}\)/);
  assert.match(tree, /Tiinex Outgoing package blocked/);
  assert.ok((tree.match(/finally \{\s*this\.setOutgoingLoading\(false\);\s*\}/g) || []).length >= 2);
  assert.ok((tree.match(/cancellable: false/g) || []).length >= 3);
  assert.match(tree, /this\.closeOutgoing\(\);/);
  assert.match(tree, /register\('tiinex\.outgoing\.selectFolder', \(\) => this\.selectOutgoingFolder\(this\.outgoingFolder\(\) \|\| this\.discoveryFolder\(\) \|\| undefined\)\)/);
  assert.match(tree, /private async selectOutgoingFolder\(defaultFolder\?: string, persist = true\): Promise<string>/);
  assert.match(tree, /if \(persist\) \{/);
  assert.match(tree, /await this\.selectOutgoingFolder\(this\.discoveryFolder\(\) \|\| undefined, false\)/);
  const workspaceClose = tree.indexOf('this.closeOutgoing();', tree.indexOf("Tiinex packing Workspace carrier"));
  const workspaceAnnounce = tree.indexOf("await this.showPreparedTransportTab(built.outputPath, 'unknown');");
  const handoffClose = tree.indexOf('this.closeOutgoing();', tree.indexOf("Tiinex packing Handoff carrier"));
  const handoffAnnounce = tree.indexOf("await this.showPreparedTransportTab(built.outputPath,", tree.indexOf("Tiinex packing Handoff carrier"));
  assert.ok(workspaceClose >= 0 && workspaceAnnounce > workspaceClose);
  assert.ok(handoffClose >= 0 && handoffAnnounce > handoffClose);
  const previewCall = tree.indexOf('Tiinex preparing ${model.label} preview');
  const createCall = tree.indexOf('this.createAuthoredArtifact(liveWorkspace, schemaId, submission', previewCall);
  assert.ok(previewCall >= 0 && createCall > previewCall);
  assert.match(tree, /writePreparedArtifactDraft\(this\.extensionPath, draft\)/);
  assert.match(tree, /selectedIds = new Set\(\(this\.outgoing\?\.workspaces \|\| \[\]\)\.map/);
  assert.match(tree, /\.filter\(\(item\) => !selectedIds\.has\(item\.workspaceId\)\)/);
  const packageBuilder = await fs.readFile(path.resolve(HERE, '..', 'src', 'packageBuilder.ts'), 'utf8');
  const participantProjection = await fs.readFile(path.resolve(HERE, '..', 'src', 'core', 'participantProjection.ts'), 'utf8');
  assert.match(packageBuilder, /appendHostCarrierProgressionArgs/);
  assert.match(packageBuilder, /prepareSelectedCoreManufactureRuntime/);
  assert.match(packageBuilder, /manufactureHandoffPackageDetailed/);
  assert.match(packageBuilder, /participantProjectionFromCoreResult/);
  assert.match(packageBuilder, /projectExactRouteParticipants/);
  assert.match(participantProjection, /plan\?\.requirements\?\.participantRoles/);
  assert.match(participantProjection, /Core did not establish any additional semantic participant Role for this current work/);
  assert.doesNotMatch(participantProjection, /endpointCatalog|currentRoleChoices|activeSpeaker/);
  assert.match(packageBuilder, /Projecting Core-qualified participant authority/);
  assert.match(packageBuilder, /Preparing qualified Core runtime/);
  assert.doesNotMatch(packageBuilder, /Qualifying local Workspace context/);
  assert.match(packageBuilder, /unresolvedExplicitIds\.length/);
  assert.match(packageBuilder, /Qualifying selected Workspace sources/);
  assert.match(packageBuilder, /mapBounded\(overrides, 4/);
  assert.match(packageBuilder, /mapBounded\(sources, 4/);
  assert.match(packageBuilder, /orderedBoundedMap\(explicit, 3/);
  assert.match(packageBuilder, /Qualifying selected Handoff route Workspaces/);
  assert.match(packageBuilder, /Running Core route\/allocation preflight and package preview/);
  assert.match(packageBuilder, /Manufacturing and qualifying carrier/);
  assert.match(packageBuilder, /Manufacturing and requalifying finished carrier/);
  assert.match(packageBuilder, /Publishing carrier/);
  assert.match(packageBuilder, /tiinex\.package-builder\.preview-blocked/);
  assert.match(packageBuilder, /tiinex\.package-builder\.manufacture-blocked/);
  assert.match(packageBuilder, /finally \{ await cleanupScratch\(scratch\); if \(runtime\) await runtime\.dispose\(\); \}/);
  assert.match(packageBuilder, /runtime bytes differ from the carried Core source/);
  assert.match(packageBuilder, /selected-core-runtime/);
  assert.doesNotMatch(packageBuilder, /--collision-instance/);
  assert.match(packageBuilder, /Core owns routed Handoff bytes plus continuation\/allocation truth/);
  assert.match(packageBuilder, /projectHandoffCarrierOutputCollision\(runtime, canonical, existing\)/);
  assert.match(packageBuilder, /inspectCarrierDestination\(sourcePath, folder, canonical\)/);
  assert.doesNotMatch(packageBuilder, /nextCarrierCollisionInstance|carrierFilenameForCollisionInstance/);
  assert.doesNotMatch(packageBuilder, /input\.expectedCarrierFilename \|\| coreFilename/);
  assert.match(packageBuilder, /PackageRouteInput/);
  assert.match(packageBuilder, /PackageRouteInput \{[^}]*participantRoles\?: PackageParticipantRole\[\]/);
  assert.match(packageBuilder, /discoveryWorkspaceSourceOverrides\?: PackageWorkspaceSourceOverride\[\]/);
  assert.match(packageBuilder, /packageParentRoutePointer/);
  assert.match(packageBuilder, /packageParentRouteId/);
  assert.match(packageBuilder, /packageConsolidation/);
  assert.match(packageBuilder, /--package-parent-route-pointer/);
  assert.match(packageBuilder, /--package-parent-route-id/);
  assert.match(packageBuilder, /--package-consolidation/);
  assert.match(packageBuilder, /workspace-routes\.json/);
  assert.match(packageBuilder, /workspace-targets\.json/);
  assert.match(packageBuilder, /--workspace-targets/);
  assert.match(packageBuilder, /carrier-profile\.json/);
  assert.match(packageBuilder, /tiinex-vscode-explicit-outgoing-workspaces-v1/);
  assert.match(packageBuilder, /--carrier-profile/);
  assert.match(packageBuilder, /if \(!packageParentPath\)/);
  assert.match(packageBuilder, /explicit-vscode-outgoing-workspace-selection/);
  assert.match(packageBuilder, /participantRoles/);
  assert.doesNotMatch(packageBuilder, /shouldExposeWorkspaceRoot/);
  assert.doesNotMatch(packageBuilder, /ignoredPathsWithoutRepository|check-ignore|workspace-exclusions|repositoryRoots\(\)|repositoryFact\(/);
  assert.match(packageBuilder, /workspaceSourceOverrides/);
  assert.match(packageBuilder, /Select Tiinex outgoing folder/);
  assert.match(packageBuilder, /showOpenDialog/);
  assert.match(packageBuilder, /workspaceFolders \|\| \[\]/);
  assert.match(packageBuilder, /revealInExplorer/);
  assert.match(packageBuilder, /revealFileInNativeFolder/);
  assert.match(packageBuilder, /routeRoutingTexts/);
  assert.match(packageBuilder, /qualifiedCoreRouteSelector/);
  assert.match(packageBuilder, /Once that selector is known, manufacture directly/);
  assert.match(packageBuilder, /never reconstruct a Core id/);
  assert.match(packageBuilder, /routeTexts\.length === 1/);
  assert.match(tree, /qualifiedOutgoingWorkspaceSources/);
  assert.doesNotMatch(packageBuilder, /Build qualified pointerless Workspace carrier\?|Build qualified Handoff carrier\?/);
  assert.match(tree, /copyOutgoingTransportText/);
  assert.match(tree, /Pack Outgoing first\. Exact transport text/);
  const manifest = JSON.parse(await fs.readFile(path.resolve(HERE, '..', 'package.json'), 'utf8'));
  assert.ok(manifest.contributes.commands.some((item) => item.command === 'tiinex.artifact.new'));
  assert.ok(manifest.contributes.commands.some((item) => item.command === 'tiinex.artifact.newFeedback'));
  assert.ok(manifest.contributes.commands.some((item) => item.command === 'tiinex.artifact.newHandoff'));
  assert.equal(manifest.activationEvents.includes('onCommand:tiinex.artifact.new'), false);
  assert.equal(manifest.activationEvents.includes('onCommand:tiinex.artifact.newFeedback'), false);
  assert.equal(manifest.activationEvents.includes('onCommand:tiinex.artifact.newHandoff'), false);
});

await test('generic materialization and draft wrappers stay schema-neutral for a non-Handoff Task', async () => {
  const fs = await import('node:fs/promises');
  const runtime = { root: '/runtime', entrypoint: '/runtime/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => undefined };
  let proposalPath = '';
  const planFx = fakeRunner(async (_key, _index, call) => {
    assert.equal(call.args[1], 'prepare-materialization');
    assert.equal(call.args[2], '/repo');
    proposalPath = call.args[call.args.indexOf('--proposals') + 1];
    const body = JSON.parse(await fs.readFile(proposalPath, 'utf8'));
    assert.equal(body.proposals[0].schemaId, 'tiinex.task.v1');
    return { code: 0, stdout: JSON.stringify({ status: 'ready', candidateSchemas: [{ schemaId: 'tiinex.task.v1', label: 'Task', status: 'ready' }], parentCandidates: [], proposals: [{ id: 'proof', schemaId: 'tiinex.task.v1', status: 'ready', path: '.topics/task.trace.md' }] }), stderr: '' };
  });
  const proposal = { id: 'proof', schemaId: 'tiinex.task.v1', mode: 'root', title: 'Task proof', values: { Summary: 'proof' }, rationale: 'test', evidenceRefs: ['test'] };
  const planned = await projectArtifactMaterialization(runtime, '/repo', [proposal], planFx.runner);
  assert.equal(planned.proposals[0].path, '.topics/task.trace.md');
  assert.ok(planFx.calls[0].args.includes('--compact'));
  await assert.rejects(fs.access(proposalPath));

  let valuesPath = '';
  const draftFx = fakeRunner(async (_key, _index, call) => {
    assert.equal(call.args[1], 'create-local-draft');
    assert.equal(call.args[call.args.indexOf('--schema') + 1], 'tiinex.task.v1');
    assert.equal(call.args[call.args.indexOf('--path') + 1], '.topics/task.trace.md');
    assert.equal(call.args.includes('--title'), false);
    valuesPath = call.args[call.args.indexOf('--values') + 1];
    assert.deepEqual(JSON.parse(await fs.readFile(valuesPath, 'utf8')), { Summary: 'proof' });
    return { code: 0, stdout: JSON.stringify({ status: 'created-clean', draft: { path: '.topics/task.trace.md', markdown: '# Task proof\n' }, findingSummary: { counts: { error: 0 } } }), stderr: '' };
  });
  const created = await createArtifactDraft(runtime, 'tiinex.task.v1', '/repo', '.topics/task.trace.md', 'Task proof', { Summary: 'proof' }, null, 'create-artifact', draftFx.runner);
  assert.equal(created.status, 'created-clean');
  await assert.rejects(fs.access(valuesPath));
});

await test('Handoff draft wrapper passes operator Title to Core while path allocation remains a separate Core-planned label', async () => {
  const fs = await import('node:fs/promises');
  const runtime = { root: '/runtime', entrypoint: '/runtime/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => undefined };
  const fx = fakeRunner(async (_key, _index, call) => {
    assert.equal(call.args[1], 'create-local-draft');
    assert.equal(call.args[call.args.indexOf('--schema') + 1], 'tiinex.handoff.v1');
    assert.equal(call.args[call.args.indexOf('--title') + 1], 'Discuss transport routing');
    assert.equal(call.args[call.args.indexOf('--path') + 1], '.topics/001-anchor-to-sigma.trace.md');
    assert.equal(call.args[call.args.indexOf('--authors') + 1], 'Sigma');
    return { code: 0, stdout: JSON.stringify({ status: 'created-clean', draft: { path: '.topics/001-anchor-to-sigma.trace.md', markdown: '# Discuss transport routing\n' }, findingSummary: { counts: { error: 0 } } }), stderr: '' };
  });
  const created = await createArtifactDraft(runtime, 'tiinex.handoff.v1', '/repo', '.topics/001-anchor-to-sigma.trace.md', 'Discuss transport routing', { From: 'Anchor', To: 'Sigma' }, null, 'create-artifact', fx.runner, 'Sigma');
  assert.equal(created.draft.markdown, '# Discuss transport routing\n');
});

await test('Transport prepared state is keyed by immutable package SHA plus exact route selection', async () => {
  const sha = 'a'.repeat(64);
  assert.equal(transportPreparedKey(sha), `${sha}:@package`);
  assert.equal(transportPreparedKey(sha, 'route-2'), `${sha}:route-2`);
  assert.equal(transportPrepared({ packagePrepared: true, textPrepared: true }), true);
  assert.equal(transportPrepared({ packagePrepared: true, textPrepared: false }), false);
  assert.equal(transportPrepared({ packagePrepared: true, textPrepared: false }, false), true);
  assert.deepEqual(mergeTransportRouteSelection(undefined, 'route-b'), ['route-b']);
  assert.deepEqual(mergeTransportRouteSelection(['route-b'], 'route-a'), ['route-a', 'route-b']);
  assert.equal(mergeTransportRouteSelection(['route-a'], ''), null);
  assert.equal(mergeTransportRouteSelection(null, 'route-b'), null);
  assert.deepEqual(selectedTransportRouteIds(['route-c', 'route-a', 'route-b'], ['route-b', 'missing']), ['route-b']);
  assert.deepEqual(selectedTransportRouteIds(['route-c', 'route-a'], null), ['route-c', 'route-a']);
  assert.throws(() => transportPreparedKey('not-a-sha'), /tiinex\.transport\.sha256-invalid/);
});

await test('Pointerless transport queue requires Core-owned generic transport text without inventing Handoff semantics', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  assert.match(tree, /preparePackageRuntimeWithRecovery\(resolved, this\.extensionPath/);
  assert.match(tree, /const orientation = prepared\.orientation/);
  assert.match(tree, /const projection = await projectPackageTransport\(runtime, resolved\)/);
  assert.match(tree, /genericTransportText = String\(projection\.humanOutput\?\.normalInlineRouting\?\.content/);
  assert.match(tree, /tiinex\.transport\.pointerless-output-incomplete/);
  assert.match(tree, /const textRequired = Boolean\(item\.routes\.length \|\| item\.genericTransportText\)/);
});

await test('Outgoing participant affordance consumes exact Core route projection and never falls back to endpoint inventory', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  const start = tree.indexOf('private async coreQualifiedOutgoingParticipants');
  const end = tree.indexOf('private async projectOutgoingParticipants', start);
  const body = tree.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(body, /const catalog = await this\.outgoingPartyCatalog\(false,/);
  assert.match(body, /catalog\.roleCandidates\.map/);
  assert.match(body, /selectAdditionalParticipantRoles\(candidates, catalog\.workspaces\)/);
  assert.match(body, /this\.projectOutgoingParticipants\(workspace, handoffPath, selections\)/);
  assert.match(body, /acceptCoreParticipantProjection\(projection, selections\)/);
  assert.doesNotMatch(tree, /private async selectAdditionalParticipants/);
});

await test('Outgoing Files projection indexes exact temporary Core-manufactured carrier bytes instead of host pending-shape paths', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  assert.match(tree, /private async outgoingCarrierFileChildren\(\): Promise<OperatorNode\[]>/);
  assert.match(tree, /const index = await this\.outgoingExactCarrierPreview\(\)/);
  assert.match(tree, /return this\.outerCarrierFileChildren\('outgoing', index, ''\)/);
  assert.match(tree, /pointerTargetChildren\('outgoing', node, previewIndex!\)/);
  assert.match(tree, /buildHandoffPackageFromForm\(this\.extensionPath/);
  assert.match(tree, /const index = await this\.carrier\(built\.outputPath\)/);
  assert.doesNotMatch(tree, /Start artifact', pending/);
  assert.doesNotMatch(tree, /Workspace descriptor`, description: descriptorDescription/);
});

await test('Transport package projection delegates exact generic and route transport text to Core CLI', async () => {
  const runtime = { root: '/runtime', entrypoint: '/runtime/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => undefined };
  const fx = fakeRunner((_key, index, call) => {
    if (index === 0) {
      assert.deepEqual(call.args, ['/runtime/tiinex-portable.mjs', 'project-handoff-carrier-output', '/packages/a.zip', '--compact']);
      return { code: 0, stdout: JSON.stringify({ status: 'ready', primary: { kind: 'workspace-package' }, normalInlineRouting: { content: 'EXACT GENERIC' }, presentation: { label: 'Workspace carrier' } }), stderr: '' };
    }
    assert.deepEqual(call.args, ['/runtime/tiinex-portable.mjs', 'project-handoff-carrier-output', '/packages/a.zip', '--route', 'extension-vscode:.topics/route.trace.md', '--compact']);
    return { code: 0, stdout: JSON.stringify({ status: 'ready', primary: { kind: 'handoff-package', routeId: 'route-1' }, normalInlineRouting: { content: 'EXACT ROUTE' }, presentation: { recipientLabel: 'Sigma' }, selectedRoute: { id: 'route-1', parties: { to: 'Sigma' } } }), stderr: '' };
  });
  const generic = await projectPackageTransport(runtime, '/packages/a.zip', '', fx.runner);
  const routed = await projectPackageTransport(runtime, '/packages/a.zip', 'extension-vscode:.topics/route.trace.md', fx.runner);
  assert.equal(generic.humanOutput.normalInlineRouting.content, 'EXACT GENERIC');
  assert.equal(routed.humanOutput.normalInlineRouting.content, 'EXACT ROUTE');
  assert.equal(routed.humanOutput.presentation.recipientLabel, 'Sigma');
});

await test('Transport file clipboard publishes persistent Windows file-copy formats with the original basename', async () => {
  const unsupported = await copyFileToClipboard('/tmp/package.zip', 'linux', async () => { throw new Error('must not run'); });
  assert.equal(unsupported.state, 'unsupported');
  const canonicalPath = 'C:\\Temp\\tiinex-carrier.handoff-package.zip';
  const fx = fakeRunner((_key, _index, call) => {
    assert.equal(call.command, 'powershell.exe');
    assert.ok(call.args.includes('-STA'));
    const encodedIndex = call.args.indexOf('-EncodedCommand');
    assert.ok(encodedIndex >= 0);
    const script = Buffer.from(call.args[encodedIndex + 1], 'base64').toString('utf16le');
    assert.match(script, /\$data\.SetFileDropList\(\$files\)/);
    assert.match(script, /Preferred DropEffect/);
    assert.match(script, /DragDropEffects]::Copy/);
    assert.match(script, /FileNameW/);
    assert.match(script, /SetDataObject\(\$data, \$true\)/);
    assert.match(script, /clipboard-basename-mismatch/);
    assert.ok(script.includes(canonicalPath));
    assert.doesNotMatch(script, /SetText|writeText/);
    return { code: 0, stdout: '', stderr: '' };
  });
  const copied = await copyFileToClipboard(canonicalPath, 'win32', fx.runner);
  assert.equal(copied.state, 'copied');
  assert.equal(fx.calls.length, 1);
});


await test('Replace cleanup prunes only truly empty legacy directories deepest-first and can restore them', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-replace-cleanup-'));
  try {
    await fs.mkdir(path.join(root, 'legacy/a/b'), { recursive: true });
    await fs.mkdir(path.join(root, 'protected-empty'), { recursive: true });
    await fs.mkdir(path.join(root, 'ancestor/child'), { recursive: true });
    await fs.mkdir(path.join(root, 'protected-descendant/child'), { recursive: true });
    await fs.mkdir(path.join(root, 'nonempty'), { recursive: true });
    await fs.writeFile(path.join(root, 'nonempty/keep.txt'), 'keep');
    const removed = await pruneEmptyReplaceDirectories(root, ['legacy', 'legacy/a', 'legacy/a/b', 'protected-empty', 'nonempty', 'ancestor', 'ancestor/child', 'protected-descendant/child'], ['protected-empty','ancestor/child','protected-descendant']);
    assert.deepEqual(removed, ['legacy/a/b', 'legacy/a', 'legacy']);
    await assert.rejects(fs.access(path.join(root, 'legacy')));
    await fs.access(path.join(root, 'protected-empty'));
    await fs.access(path.join(root, 'ancestor/child'));
    await fs.access(path.join(root, 'protected-descendant/child'));
    await fs.access(path.join(root, 'nonempty/keep.txt'));
    await restorePrunedReplaceDirectories(root, removed);
    await fs.access(path.join(root, 'legacy/a/b'));
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});


await test('Workspace empty-directory cleanup converges nested empty parents without recursive deletion', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-empty-cleanup-'));
  try {
    await fs.mkdir(path.join(root, 'ghost/a/b/c'), { recursive: true });
    await fs.mkdir(path.join(root, 'mixed/empty-child'), { recursive: true });
    await fs.writeFile(path.join(root, 'mixed/keep.txt'), 'keep');
    await fs.mkdir(path.join(root, '.topics/.workspaces'), { recursive: true });
    await fs.mkdir(path.join(root, '.topics/legacy/a'), { recursive: true });
    await fs.mkdir(path.join(root, '.git/empty'), { recursive: true });
    const nestedRoot = path.join(root, 'nested-workspace');
    await fs.mkdir(path.join(nestedRoot, 'empty-child'), { recursive: true });

    const exclusions = nestedWorkspaceRootExclusions(root, [root, nestedRoot]);
    assert.deepEqual(exclusions, ['nested-workspace']);
    const plan = await planEmptyDirectoryCleanup(root, { excludedSubtrees: exclusions });
    assert.deepEqual(new Set(plan.directories), new Set([
      '.topics/legacy/a',
      'ghost/a/b/c',
      '.topics/legacy',
      'ghost/a/b',
      'mixed/empty-child',
      'ghost/a',
      'ghost'
    ]));
    assert.ok(plan.directories.indexOf('ghost/a/b/c') < plan.directories.indexOf('ghost/a/b'));
    assert.ok(plan.directories.indexOf('ghost/a/b') < plan.directories.indexOf('ghost/a'));
    assert.ok(plan.directories.indexOf('ghost/a') < plan.directories.indexOf('ghost'));
    const removed = await applyEmptyDirectoryCleanup(plan);
    assert.deepEqual(removed, plan.directories);
    await assert.rejects(fs.access(path.join(root, 'ghost')));
    await assert.rejects(fs.access(path.join(root, '.topics/legacy')));
    await fs.access(path.join(root, '.topics'));
    await fs.access(path.join(root, '.topics/.workspaces'));
    await fs.access(path.join(root, '.git/empty'));
    await fs.access(path.join(nestedRoot, 'empty-child'));
    await fs.access(path.join(root, 'mixed/keep.txt'));
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

await test('Workspace empty-directory cleanup treats symlinks as material and race-safe non-empty directories as skips', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-empty-cleanup-race-'));
  try {
    await fs.mkdir(path.join(root, 'race/child'), { recursive: true });
    await fs.mkdir(path.join(root, 'target'), { recursive: true });
    await fs.symlink(path.join(root, 'target'), path.join(root, 'linked'), directoryLinkType);
    assert.ok((await fs.lstat(path.join(root, 'linked'))).isSymbolicLink());
    const plan = await planEmptyDirectoryCleanup(root);
    assert.ok(plan.directories.includes('race/child'));
    assert.ok(plan.directories.includes('race'));
    assert.ok(!plan.directories.includes('linked'));
    await fs.writeFile(path.join(root, 'race/keep.txt'), 'arrived-after-preview');
    const removed = await applyEmptyDirectoryCleanup(plan);
    assert.ok(removed.includes('race/child'));
    assert.ok(!removed.includes('race'));
    await fs.access(path.join(root, 'race/keep.txt'));
    assert.ok((await fs.lstat(path.join(root, 'linked'))).isSymbolicLink());
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

await test('Incoming exact shared comparison remains a no-op before Merge planning', async () => {
  const fs = await import('node:fs/promises');
  const source = await fs.readFile(path.resolve(HERE, '..', 'src', 'incomingApply.ts'), 'utf8');
  assert.match(source, /if \(comparison\.state === 'exact'\) \{\s*exactWorkspaceIds\.push\(workspaceId\);\s*continue;/s);
  assert.match(source, /already match Incoming exactly/);
});

await test('file-safe Incoming union preserves local-only paths, adds incoming-only paths, and conflicts only on divergent overlaps', async () => {
  const plan = planIncomingFileUnion({
    localFiles: ['same.txt', 'changed.txt', 'local-only.txt', 'parent-file'],
    localDirectories: ['directory-collision'],
    localSymlinks: ['linked'],
    incomingFiles: ['same.txt', 'changed.txt', 'incoming-only.txt', 'directory-collision', 'parent-file/child.txt', 'linked/child.txt', 'ignored/future.txt'],
    ignoredPaths: ['ignored/future.txt'],
    exactOverlapPaths: ['same.txt']
  });
  assert.deepEqual(plan.writes, ['incoming-only.txt']);
  assert.deepEqual(plan.conflicts, ['changed.txt']);
  assert.deepEqual(plan.blockedConflicts, ['directory-collision', 'linked/child.txt', 'parent-file/child.txt']);
  assert.equal([...plan.writes, ...plan.conflicts, ...plan.blockedConflicts].includes('local-only.txt'), false);

  const local = Buffer.from('local text without newline', 'utf8');
  const incoming = Buffer.from('incoming text\n', 'utf8');
  assert.equal(classifyIncomingMergeConflict(local, incoming).kind, 'text');
  assert.equal(classifyIncomingMergeConflict(Buffer.from([0, 1, 2]), incoming).kind, 'binary');
  assert.equal(renderIncomingTextConflict(local, incoming).toString('utf8'), '<<<<<<< LOCAL\nlocal text without newline\n=======\nincoming text\n>>>>>>> INCOMING\n');
});

await test('file-safe Incoming conflicts retain exact Git sides, preserve binary working bytes, and block automatic commit of staged markers', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const { execFile } = await import('node:child_process');
  const { promisify } = await import('node:util');
  const run = promisify(execFile);
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-file-safe-conflict-'));
  const git = async (...args) => (await run('git', args, { cwd: tmp })).stdout;
  const gitBuffer = async (...args) => Buffer.from((await run('git', args, { cwd: tmp, encoding: 'buffer' })).stdout);
  try {
    await git('init', '-q');
    await git('config', 'user.name', 'Tiinex Test');
    await git('config', 'user.email', 'tiinex@example.invalid');
    await fs.writeFile(path.join(tmp, 'text.txt'), 'base\n', 'utf8');
    await fs.writeFile(path.join(tmp, 'binary.bin'), Buffer.from([9, 9, 9]));
    await git('add', '-A');
    await git('commit', '-q', '-m', 'base');

    const localText = Buffer.from('local\n', 'utf8');
    const incomingText = Buffer.from('incoming\n', 'utf8');
    const localBinary = Buffer.from([0, 1, 2, 3]);
    const incomingBinary = Buffer.from([0, 9, 8, 7]);
    await fs.writeFile(path.join(tmp, 'text.txt'), localText);
    await fs.writeFile(path.join(tmp, 'binary.bin'), localBinary);

    assert.deepEqual(await materializeUnmergedFileConflicts(tmp, [
      { path: 'text.txt', local: localText, incoming: incomingText },
      { path: 'binary.bin', local: localBinary, incoming: incomingBinary }
    ]), ['binary.bin', 'text.txt']);
    await fs.writeFile(path.join(tmp, 'text.txt'), renderIncomingTextConflict(localText, incomingText));

    const unresolved = (await git('diff', '--name-only', '--diff-filter=U')).trim().split(/\r?\n/).filter(Boolean).sort();
    assert.deepEqual(unresolved, ['binary.bin', 'text.txt']);
    assert.equal((await git('show', ':2:text.txt')), 'local\n');
    assert.equal((await git('show', ':3:text.txt')), 'incoming\n');
    assert.deepEqual(await gitBuffer('show', ':2:binary.bin'), localBinary);
    assert.deepEqual(await gitBuffer('show', ':3:binary.bin'), incomingBinary);
    assert.deepEqual(await fs.readFile(path.join(tmp, 'binary.bin')), localBinary, 'binary working bytes must remain local until explicit resolution');

    await git('add', 'text.txt', 'binary.bin');
    assert.deepEqual(await listStagedConflictMarkerPaths(tmp, ['text.txt', 'binary.bin']), ['text.txt']);
    await rejectsCode(() => prepareReviewedStagedCommit(tmp, process.execPath, {
      stageAll: false,
      requireNoUnstaged: false,
      requireQualifiedTiinex: false,
      requirePushSafety: false,
      requireNoConflictMarkers: true
    }), 'tiinex.git.unresolved-conflict-markers:text.txt');
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
});


await test('package-level Guided Entry remains independent while Guided Handoff selects a route and target', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  const bootstrap = await fs.readFile(path.join(root, 'src', 'tiinex', 'bootstrap.ts'), 'utf8');
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  assert.match(tree, /contextValue: bootstrapOnlyCarrierKind\(item\.filename\) === 'replacement' \? 'tiinex\.transportPackageBootstrapReplacement' : bootstrapOnlyCarrierKind\(item\.filename\) === 'empty' \? 'tiinex\.transportPackageBootstrapOnly' : routeLess \? 'tiinex\.transportPackagePointerless' : 'tiinex\.transportPackage'/);
  assert.match(tree, /register\('tiinex\.transport\.guidedEntry'/);
  assert.match(tree, /private async guidedEntryTransport\(/);
  assert.match(tree, /Guided Handoff · Choose Handoff route/);
  const independent = tree.slice(tree.indexOf('private async guidedEntryTransport('), tree.indexOf('private async copyTransportText('));
  assert.match(independent, /await this\.guidedEntryTransportText\(item\)/);
  assert.doesNotMatch(independent, /guidedHandoffTransportText|routeId/);
  const handoff = tree.slice(tree.indexOf('private async guidedHandoffTransportText('), tree.indexOf('private async guidedEntryTransportText('));
  assert.match(handoff, /Guided Handoff · Where/);
  assert.match(handoff, /projectTransportCompletion\(runtime, item\.packagePath, \{ route: routeId, targetEntryId \}\)/);
  const copy = tree.slice(tree.indexOf('private async copyTransportText('), tree.indexOf('private async projectTransportReceipt('));
  assert.match(copy, /vscode\.env\.clipboard\.writeText\(receipt\.clipboardText\)/);
  assert.match(bootstrap, /if \(route\) args\.push\('--route', route\)/);
  assert.ok(manifest.contributes.commands.some((item) => item.command === 'tiinex.transport.guidedEntry' && item.title === 'Guided Entry'));
  const itemMenus = manifest.contributes?.menus?.['view/item/context'] || [];
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.transport.guidedEntry' && /transportPackagePointerless/.test(item.when || '')));
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.transport.guidedEntry' && /viewItem == tiinex\.transportPackage/.test(item.when || '') && !/Pointerless/.test(item.when || '')));
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.transport.guidedEntry' && item.when === 'view == tiinex.transport && viewItem == tiinex.transportPackageBootstrapOnly'));
  assert.match(tree, /if \(targetOptions\.length\)/, 'WHERE should remain visible even when only Generic is qualified');
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.transport.copyText' && item.when === 'view == tiinex.transport && viewItem == tiinex.transportPackageBootstrapReplacement'), 'bootstrap replacement is explicitly text-copyable');
  assert.equal(itemMenus.some((item) => item.command === 'tiinex.transport.copyText' && item.when === 'view == tiinex.transport && viewItem == tiinex.transportPackage'), false);
  assert.ok(itemMenus.some((item) => item.command === 'tiinex.transport.copyText' && /transportRoute/.test(item.when || '')));
});

await test('Artifact Authoring host UX keeps repair and direct-create behavior bounded by Core', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const extension = await fs.readFile(path.join(root, 'src', 'extension.ts'), 'utf8');
  const bootstrap = await fs.readFile(path.join(root, 'src', 'tiinex', 'bootstrap.ts'), 'utf8');
  const panel = await fs.readFile(path.join(root, 'src', 'artifactAuthoringPanel.ts'), 'utf8');
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  assert.match(extension, /tiinex\.artifact\.repair/);
  assert.match(extension, /Core has no deterministic repair/);
  assert.match(extension, /workbench\.actions\.view\.problems/);
  assert.ok(manifest.contributes.commands.some((item) => item.command === 'tiinex.artifact.repair'));
  assert.ok(manifest.contributes.menus['tiinex.explorer.actions'].some((item) => item.command === 'tiinex.artifact.repair'));
  assert.match(bootstrap, /findings\.join\('\\n'\)/);
  assert.match(bootstrap, /tiinex\.authoring\.parent-blocked/);
  assert.match(panel, /await handlers\.create/);
  assert.match(panel, /id=\"actions\"/);
  assert.match(panel, /setBusy\(action,true\)/);
  assert.match(panel, /if\(actions\)actions\.style\.display=''/, 'the authoring status remains visible during Preview and Create');
  assert.match(panel, /for\(const el of qa\('input,select,textarea,button'\)\)/, 'freeze every editable control while pending');
  assert.match(panel, /panel\.dispose\(\)/);
});

await test('installed Core exposes Handoff endpoint References as writable optional authoring inputs', async () => {
  const root = path.resolve(HERE, '..');
  const runtime = await prepareBundledRuntime(root, process.execPath);
  try {
    const [contract, guide] = await Promise.all([
      inspectArtifactCreationContract(runtime, 'tiinex.handoff.v1', 'create-artifact'),
      projectArtifactSchemaGuide(runtime, 'tiinex.handoff.v1', 'create')
    ]);
    const model = projectArtifactAuthoringModel(contract, guide);
    const parties = model.sections.find((section) => section.key === 'Handoff Parties');
    assert.ok(parties);
    assert.equal(parties.fields.some((field) => field.key === 'From Reference'), true);
    assert.equal(parties.fields.some((field) => field.key === 'To Reference'), true);
    const completion = model.sections.find((section) => section.key === 'Completion Expectation');
    assert.ok(completion);
    assert.equal(completion.fields.some((field) => field.key === 'Return To'), true);
    assert.equal(completion.fields.some((field) => field.key === 'Return To Reference'), true);
    const gap = model.capabilityGaps.find((item) => item.section === 'Handoff Parties');
    assert.equal(Boolean(gap?.fields.includes('From Reference')), false);
    assert.equal(Boolean(gap?.fields.includes('To Reference')), false);
  } finally { await runtime.dispose(); }
});

await test('installed Core preserves historical reference debt as warning and blocks the same omission prospectively', async () => {
  const { buildArtifactCreationContract } = await import('@tiinex/core/schemas/creation.contracts.js');
  const { renderArtifactCreationDraftMarkdown } = await import('@tiinex/core/schemas/creation.renderer.js');
  const { validateArtifact } = await import('@tiinex/core/validation/validateArtifact.js');
  const contract = buildArtifactCreationContract({ schemaId: 'tiinex.task.v1', transitionType: 'create-artifact' });
  const canonical = renderArtifactCreationDraftMarkdown(contract, {
    currentSchemaId: 'tiinex.task.v1',
    childPath: '.topics/local-core-acceptance.trace.md',
    bodyMarkdown: '# Local Core acceptance\n',
    title: 'Local Core acceptance',
    summary: 'Local Core acceptance',
    createdAt: '2026-09-12 10:00:00'
  });
  const plain = canonical.replace(/- Envelope Schema: \[tiinex\.root\.v1\]\([^\n]+\)/, '- Envelope Schema: tiinex.root.v1');
  assert.notEqual(plain, canonical, 'fixture must remove the exact Envelope Schema target');
  const historical = validateArtifact({ markdown: plain, schemaReferenceContext: 'historical' });
  const historicalFinding = historical.findings.find((item) => item.code === 'schema.reference.exact-target-omitted' && item.params?.field === 'Envelope Schema');
  assert.equal(historicalFinding?.severity, 'warning');
  assert.match(historicalFinding?.message || '', /Preserve the historical bytes/);
  const prospective = validateArtifact({ markdown: plain, schemaReferenceContext: 'candidate' });
  const prospectiveFinding = prospective.findings.find((item) => item.code === 'schema.reference.exact-target-omitted' && item.params?.field === 'Envelope Schema');
  assert.equal(prospectiveFinding?.severity, 'error');
  assert.match(prospectiveFinding?.message || '', /new candidate must use Markdown Link form/);
});


await test('Discovery and Incoming delta display is shared-compare-backed and never hides unqualified differences', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '..', 'src', 'operatorTrees.ts'), 'utf8');
  assert.match(tree, /toggleDelta\('discovery'\)/);
  assert.match(tree, /toggleDelta\('incoming'\)/);
  assert.match(tree, /compareIncomingWorkspaceToLocalBatch/);
  assert.match(tree, /completeWorkspaceDelta/);
  assert.match(tree, /No Workspace delta against open local repositories/);
  assert.match(tree, /state: 'local-missing'/);
  assert.match(tree, /state: 'unavailable'/);
  assert.match(tree, /delta\.incomingPaths/);
  assert.doesNotMatch(tree, /delta.*source mutation/i);
});

await test('Incoming Merge/Replace shares Landing Stage policy and keeps dirty-work staging fail-closed', async () => {
  const fs = await import('node:fs/promises');
  const apply = await fs.readFile(path.resolve(HERE, '..', 'src', 'incomingApply.ts'), 'utf8');
  const landing = await fs.readFile(path.resolve(HERE, '..', 'src', 'landing.ts'), 'utf8');
  assert.match(landing, /from '\.\/vscode\/landingStagePolicy'/);
  assert.match(apply, /from '\.\/vscode\/landingStagePolicy'/);
  assert.match(apply, /const operationStagePolicy = landingStagePolicy\(\)/);
  assert.match(apply, /plan\.stagePolicy === 'no'[\s\S]*safePreserveMerge/);
  assert.match(apply, /stageLandingChanges\(plan\.local\.root, plan\.preOperationIgnoredPaths\)/);
  assert.match(apply, /executeCommand<string>\('tiinex\.git\.beginPostStageBatch', operationRoots\)/);
  assert.match(apply, /executeCommand\('tiinex\.git\.completePostStageBatch', postStageBatchId, \[\.\.\.new Set\(stagedRoots\)\]\)/);
  assert.match(apply, /executeCommand\('tiinex\.git\.cancelPostStageBatch', postStageBatchId\)/);
  assert.match(apply, /listStagedMutationPaths\(plan\.local\.root\)/);
  assert.match(apply, /unstageLandingPaths\(plan\.local\.root, newlyStaged\)/);
  const execute = apply.slice(apply.indexOf('async function executePlan'), apply.indexOf('function planSummary'));
  assert.match(execute, /!result\.conflicts\.length/);
  assert.match(execute, /plan\.stagePolicy === 'no'/);
  assert.match(execute, /plan\.dirtyResolution === 'preserve'/);
});

await test('multi-Incoming and Merge/Replace remain selection-first, dry until final execute, and keep filesystem/Git safety explicit', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '..', 'src', 'operatorTrees.ts'), 'utf8');
  const apply = await fs.readFile(path.resolve(HERE, '..', 'src', 'incomingApply.ts'), 'utf8');
  assert.match(tree, /private incoming: IncomingState\[\] = \[\]/);
  assert.match(tree, /this\.incoming = \[state, \.\.\.this\.incoming\.filter/);
  assert.match(tree, /operatorMatchedWorkspaceIds/);
  assert.match(tree, /resolvePrioritizedWorkspaceDuplicates/);
  assert.match(tree, /\$\(repo\) LOCAL · VS CODE/);
  assert.match(tree, /pickerItems\.push\(\{ label: sourceName, kind: vscode\.QuickPickItemKind\.Separator \}\)/);
  assert.match(tree, /seed\?\.kind === 'local'/);
  assert.match(tree, /seed\?\.kind === 'incoming'/);
  assert.match(tree, /this\.selectOutgoingWorkspaces\(resolvedParentPath && !localMajorParent/);
  assert.match(tree, /this\.outgoingProjectedFilename\(\)/);
  assert.match(tree, /this\.projection\('outgoing'\) === 'files'/);
  assert.match(tree, /outgoingCarrierFileChildren\(\)/);
  assert.doesNotMatch(tree, /outgoingDraftNeedsExternalCache/);
  assert.doesNotMatch(tree, /-cache\.trace\.md|endpoint-role-pointer\.trace\.md|role-pointer\.trace\.md/);
  assert.match(tree, /Core-qualified · final carrier path pending Pack/);
  assert.match(tree, /Durable Handoff Reference · Core materialization pending Pack/);
  assert.match(tree, /Core allocation · final carrier path pending Pack/);
  assert.match(tree, /tiinex\.outgoingParticipantRolePointerProjected/);
  assert.match(tree, /tiinex\.outgoingHandoffPointerProjected/);
  const packageBuilder = await fs.readFile(path.resolve(HERE, '..', 'src', 'packageBuilder.ts'), 'utf8');
  assert.match(packageBuilder, /Explicit participant choices are operator input; the semantic participant set/);
  assert.match(packageBuilder, /projectExactRouteParticipants/);
  assert.match(packageBuilder, /qualifiedRouteInputs/);
  assert.doesNotMatch(tree, /removeOutgoingParticipantPointer/);
  assert.doesNotMatch(tree, /tracked\.participants\.splice/);
  assert.match(tree, /removeOutgoingHandoffPointer/);
  assert.match(tree, /tracked\.participants = \[\]/);
  const outgoingFilesBody = tree.slice(tree.indexOf('private async outgoingCarrierFileChildren()'), tree.indexOf('private async prepareAuthoringSubmission'));
  assert.match(outgoingFilesBody, /outgoingExactCarrierPreview/);
  assert.match(outgoingFilesBody, /buildHandoffPackageFromForm\(this\.extensionPath/);
  assert.match(outgoingFilesBody, /this\.carrier\(built\.outputPath\)/);
  assert.match(outgoingFilesBody, /outerCarrierFileChildren\('outgoing', index, ''\)/);
  assert.doesNotMatch(outgoingFilesBody, /Start artifact|Bootstrap descriptor|Package root|Core allocation · final carrier path pending Pack/);
  assert.match(tree, /Keep Incoming and Outgoing package roots visually identical/);
  assert.doesNotMatch(tree, /\$\{parentDimension\}-\?/);
  assert.doesNotMatch(tree, /: '…'/);
  assert.match(tree, /tooltipLines = \[projectedFilename, lineage\]/);
  assert.match(tree, /logicalWorkspaceGroupNode\(section, workspaceId, packagePath, 'files', 'Files'\)/);
  assert.match(tree, /logicalWorkspaceGroupNode\(section, workspaceId, packagePath, 'lineage', 'Lineage'\)/);
  assert.doesNotMatch(tree, /logicalWorkspaceGroupNode\(section, workspaceId, packagePath, 'handoffs', 'Handoffs'\)/);
  assert.match(tree, /visibleDiscoveredPackages\(\)/);
  assert.match(tree, /Loading…/);
  assert.match(tree, /loading~spin/);
  assert.match(tree, /workspacePayloadIncluded/);
  assert.match(tree, /logicalWorkspaceHandoffTargets/);
  assert.match(tree, /resolved-handoff:/);
  assert.match(tree, /logicalHandoffProvenance/);
  assert.match(tree, /pointerTargetChildren/);
  assert.match(tree, /workspaceFileTreeChildren/);
  assert.match(tree, /logicalLineageChildren/);
  assert.match(tree, /rootOutgoingPrefix/);
  assert.match(tree, /rootOutgoingLabel/);
  assert.match(tree, /Outgoing prefix\. Tiinex allocates the next monotonic carrier Major for this prefix; an existing Parent is optional and is not inferred\./);
  assert.doesNotMatch(tree, /Outgoing label\. A new lineage starts at carrier major 001/);
  assert.match(tree, /this\.materialProvider\.uriFor/);
  assert.match(tree, /openWorkspaceMarkdownNode/);
  assert.match(tree, /revealIncomingRoute/);
  assert.match(tree, /Checkpoint promoted to Major after acceptance assessment; material is considered stable\./);
  assert.doesNotMatch(tree, /Why is this multi-Workspace state stable/);
  assert.match(tree, /bootstrapPayloadIncluded/);
  assert.match(tree, /payloadCheckoutEligibility/);
  assert.match(tree, /shared Core manufacture\/unpack support/);
  assert.match(tree, /artifactProjectionChildren\('outgoing', node, artifacts\)/);
  assert.match(tree, /applyIncomingWorkspaces/);
  assert.match(tree, /planWorkspaceSession/);
  assert.match(tree, /Open Multi-Repo Workspace/);
  assert.match(tree, /will not mutate a hidden repository/);
  assert.match(tree, /Continue the Incoming Review Plan in the new window/);
  assert.match(tree, /Review Plan/);
  const workspaceSession = await fs.readFile(path.resolve(HERE, '..', 'src', 'vscode', 'incomingWorkspaceSession.ts'), 'utf8');
  assert.match(workspaceSession, /globalStorage|storageRoot/);
  assert.match(workspaceSession, /\.code-workspace/);
  assert.match(workspaceSession, /tiinex-resume\.json/);
  assert.doesNotMatch(workspaceSession, /updateWorkspaceFolders/);
  assert.match(apply, /compareIncomingWorkspaceToLocal/);
  assert.match(apply, /sourceComparisonLabel/);
  assert.match(apply, /shared-compare-unavailable/);
  assert.match(apply, /shared-compare-blocked/);
  assert.match(apply, /Stash local changes/);
  assert.match(apply, /Commit local changes/);
  assert.match(apply, /Discard local changes/);
  assert.match(apply, /stashWorkingTree/);
  assert.match(apply, /discardWorkingTree/);
  assert.match(apply, /only these Workspace roots can change/);
  assert.match(apply, /ignored paths and symlinks are protected/);
  assert.match(apply, /local-state-changed-after-review/);
  assert.match(apply, /assertMutationPreconditions\(plans\)/);
  assert.match(apply, /not a cross-repository atomic transaction/);
  const packageBuilderAllocation = await fs.readFile(path.resolve(HERE, '..', 'src', 'packageBuilder.ts'), 'utf8');
  assert.doesNotMatch(tree, /expectedOutgoingCarrierDimension/);
  assert.doesNotMatch(tree, /primary Handoff does not continue an exact qualified Handoff route/);
  assert.match(packageBuilderAllocation, /qualifiedCarrierAllocationFromManufactureReceipt/);
  assert.match(packageBuilderAllocation, /assertStableQualifiedCarrierAllocation/);
  assert.match(packageBuilderAllocation, /carrier-dimension-shared-contract-mismatch/);
  assert.match(packageBuilderAllocation, /carrier-filename-shared-contract-mismatch/);
  assert.match(packageBuilderAllocation, /assertExpectedCarrierDimension\(built/);
  assert.match(packageBuilderAllocation, /assertExpectedCarrierFilename\(built/);
  assert.match(tree, /expectedCarrierFilename: this\.outgoingProjectedBaseFilename\(\)/);
  assert.match(tree, /fileArtifactRoots\('discovery',[\s\S]*index\.packagePath/);
  assert.match(tree, /index\.carrierFiles/);
  assert.match(apply, /entry\.name === '\.git'/);
  assert.match(apply, /check-ignore/);
  assert.match(apply, /ignored-or-symlink-collision/);
  assert.match(apply, /mergeCommitNoCommit/);
  assert.match(apply, /materializeUnmergedFileConflicts/);
  assert.match(apply, /renderIncomingTextConflict/);
  assert.match(apply, /binary\/non-text conflict; local working bytes retained/);
  assert.match(apply, /result\.affected && !result\.conflicts/);
  assert.doesNotMatch(apply, /Use Replace/);
  assert.match(apply, /workbench\.view\.scm/);
  assert.match(apply, /workbench\.view\.explorer/);
  assert.match(apply, /revealInExplorer/);
  assert.match(apply, /let incomingApplyRunning = false;/);
  assert.match(apply, /withIncomingApplyMutex/);
  assert.match(apply, /Tiinex applying Incoming/);
  assert.match(apply, /progress\.report\(\{ message:/);
  assert.match(apply, /const requiresFinalConfirm = plans\.some\(\(plan\) => plan\.strategy === 'merge'\)/);
  assert.match(apply, /if \(requiresFinalConfirm\) \{/);
  assert.match(apply, /'Execute Plan'/);
  assert.match(apply, /if \(confirmed !== 'Execute Plan'\) return null;/);
});

await test('tree errors keep compact summaries visible and blocked Incoming carriers stay visible without raw stack modals', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '..', 'src', 'operatorTrees.ts'), 'utf8');
  assert.match(tree, /shortMessage\(error\)/);
  assert.match(tree, /'Show Details'/);
  assert.match(tree, /phase\?: 'loading' \| 'blocked'/);
  assert.match(tree, /contextValue: item\.state \? review\?\.contextValue \|\| 'tiinex\.incomingPackage' : blocked \? 'tiinex\.incomingPackageBlocked'/);
  assert.match(tree, /This carrier was rejected before Incoming activation/);
  assert.match(tree, /No Handoff route was accepted and no Workspace bytes were applied/);
  assert.match(tree, /incomingBlockedDetail\(error, presentation\.detail\)/);
  assert.doesNotMatch(tree, /Tiinex Incoming blocked:[\s\S]{0,800}error\.stack \|\| error\.message/);
  const extension = await fs.readFile(path.resolve(HERE, '..', 'src', 'extension.ts'), 'utf8');
  assert.doesNotMatch(extension, /runManualLanding|executeLanding|HandoffInboxWatcher/);
});

await test('latest-wins queue keeps active work serialized and collapses multiple pending values for the same key', async () => {
  const calls = [];
  let releaseFirst;
  const firstGate = new Promise((resolve) => { releaseFirst = resolve; });
  const queue = new LatestWinsKeyedQueue(async (value, key) => {
    calls.push([key, value]);
    if (value === 1) await firstGate;
    return value * 10;
  });
  const first = queue.enqueue('doc', 1);
  await new Promise((resolve) => setTimeout(resolve, 0));
  const second = queue.enqueue('doc', 2);
  const third = queue.enqueue('doc', 3);
  releaseFirst();
  assert.equal(await first, 10);
  assert.equal(await second, 30);
  assert.equal(await third, 30);
  assert.deepEqual(calls, [['doc', 1], ['doc', 3]]);
});

await test('watcher accepts only completed Handoff package names', async () => {
  assert.equal(isHandoffPackagePath('x.handoff-package.zip'), true);
  assert.equal(isHandoffPackagePath('x.zip'), false);
  assert.equal(isHandoffPackagePath('x.handoff-package.zip.part'), false);
});

await test('stable debounce requires consecutive unchanged probes', async () => {
  const probes = [
    { exists: true, size: 10, mtimeMs: 1 },
    { exists: true, size: 11, mtimeMs: 2 },
    { exists: true, size: 11, mtimeMs: 2 },
    { exists: true, size: 11, mtimeMs: 2 }
  ];
  let index = 0;
  let sleeps = 0;
  const stable = await waitForStableProbe(async () => probes[Math.min(index++, probes.length - 1)], async () => { sleeps += 1; }, { stableSamples: 3, intervalMs: 25, maxSamples: 6 });
  assert.equal(stable, true);
  assert.equal(sleeps, 3);
});

await test('Auto Incoming gates moving carrier bytes and Refresh retries the failed qualified preview', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '../src/operatorTrees.ts'), 'utf8');
  const indexing = await fs.readFile(path.resolve(HERE, '../src/carrierIndex.ts'), 'utf8');
  const refreshDiscovery = tree.slice(tree.indexOf('private async refreshDiscovery('), tree.indexOf('private visibleDiscoveredPackages('));
  const setIncoming = tree.slice(tree.indexOf('private async setIncoming('), tree.indexOf('private async groundIncomingHandoff('));
  const refreshIncoming = tree.slice(tree.indexOf('private async refreshIncoming('), tree.indexOf('private queueIncomingReviewReadiness('));
  assert.match(refreshDiscovery, /waitForStableFile\(latest\.path/);
  assert.ok(refreshDiscovery.indexOf('waitForStableFile(latest.path') < refreshDiscovery.indexOf('await this.setIncoming(latest.path)'), 'settle the file before automatic Core qualification');
  assert.match(indexing, /const after = await stat\(resolved\)/);
  assert.match(indexing, /throw new Error\('tiinex\.discovery\.source-changed'\)/);
  assert.match(setIncoming, /this\.carrierCache\.delete\(resolved\);[\s\S]*?const fresh = await this\.qualifyIncoming\(resolved, state\.appliedWorkspaceIds\)/);
  assert.match(setIncoming, /incomingSourceStatus\(fresh\.index\)/);
  assert.match(setIncoming, /this\.incomingPreviewRetryPaths\.add\(resolved\)/);
  assert.match(setIncoming, /this\.guardIncomingSource\(state\)/); // fail closed on persistent source drift
  assert.match(refreshIncoming, /this\.incomingPreviewRetryPaths\.has\(key\)/);
  assert.match(refreshIncoming, /incomingSourceStatus\(state\.index\)/);
  assert.match(refreshIncoming, /await this\.autoShowIncomingPartyHandoff\(state\)/);
});

await test('Incoming Refresh publishes qualifications before background comparison and Replace avoids re-orienting unchanged source', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '../src/operatorTrees.ts'), 'utf8');
  const refresh = tree.slice(tree.indexOf('private async refreshIncoming('), tree.indexOf('private queueIncomingReviewReadiness('));
  const apply = tree.slice(tree.indexOf('private async runIncomingApply('), tree.indexOf('private async resumeIncomingMultiRootSession('));
  assert.doesNotMatch(refresh, /await this\.refreshIncomingReviewReadiness\(next\)/);
  assert.ok(refresh.indexOf('this.incoming = refreshed') > -1 && refresh.indexOf('this.incoming = refreshed') < refresh.indexOf('this.queueIncomingReviewReadiness(state)'), 'Publish qualified Incoming before queued comparisons');
  assert.match(refresh, /incomingSourceStatus\(state\.index\)/);
  assert.match(apply, /incomingSourceStatus\(item\.index\)/);
  assert.match(apply, /this\.queueIncomingReviewReadiness\(item\)/);
  assert.match(apply, /await this\.refreshIncoming\(\)/); // explicit drift fallback only
  assert.doesNotMatch(apply, /this\.carrierCache\.clear\(\)/);
});

await test('Incoming review generations invalidate stale background comparison readiness after Replace', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '../src/operatorTrees.ts'), 'utf8');
  const queue = tree.slice(tree.indexOf('private queueIncomingReviewReadiness('), tree.indexOf('private async decideIncoming('));
  const apply = tree.slice(tree.indexOf('private async runIncomingApply('), tree.indexOf('private async resumeIncomingMultiRootSession('));
  assert.match(queue, /this\.incomingReviewGeneration\.set\(packagePath, generation\)/);
  assert.match(queue, /this\.incomingReviewGeneration\.get\(packagePath\) === generation/);
  assert.match(queue, /await this\.refreshIncomingReviewReadiness\(state, current\)/);
  assert.match(queue, /if \(!current\(\)\) return;[\s\S]*?state\.reviewReady = incomingReviewReady/);
  assert.match(apply, /this\.incomingReviewGeneration\.set\(key, \(this\.incomingReviewGeneration\.get\(key\) \|\| 0\) \+ 1\)/);
  assert.match(apply, /item\.reviewReady = false/);
});

await test('Schema field help presents exact rule first and separately collapses group context', async () => {
  const fs = await import('node:fs/promises');
  const panel = await fs.readFile(path.resolve(HERE, '../src/artifactAuthoringPanel.ts'), 'utf8');
  assert.match(panel, /<details class="schema-provenance"><summary>Schema reference<\/summary>/);
  assert.match(panel, /<details class="field-source-help">/);
  assert.match(panel, /<p>\$\{escapeHtml\(rule\)\}<\/p>/);
  assert.doesNotMatch(panel, /The following excerpt is group-level context, not a rule specific to this field/);
  assert.match(panel, /provenance\.fieldLine/);
});

await test('Outgoing measures distinct Core qualification, route preflight, manufacture and publishing without weakening package gates', async () => {
  const fs = await import('node:fs/promises');
  const pkg = await fs.readFile(path.resolve(HERE, '../src/packageBuilder.ts'), 'utf8');
  for (const stage of ['qualified-runtime','qualified-workspace-sources','route-and-participant-qualification','route-allocation-preflight','carrier-manufacture','carrier-publish']) {
    assert.ok(pkg.includes("checkpoint('" + stage + "')"), stage);
  }
  assert.match(pkg, /assertStableQualifiedCarrierAllocation\(topologyPreview, built\)/);
  assert.match(pkg, /assertExactWorkspaceSelection\(built, requestedWorkspaceIds\)/);
});

await test('Auto Discovery retries blocked carriers only after changed source bytes and preserves fail-closed requalification', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '../src/operatorTrees.ts'), 'utf8');
  const refresh = tree.slice(tree.indexOf('private async refreshDiscovery('), tree.indexOf('private visibleDiscoveredPackages('));
  assert.match(refresh, /blockedCarrierHasNewSource\(blocked, latest\)/);
  assert.match(refresh, /waitForStableFile\(latest\.path/);
  assert.ok(refresh.indexOf('if (blockedBytesChanged') > refresh.indexOf('if (stable &&'), 'blocked record only removed after file stability');
  assert.match(refresh, /this\.carrierCache\.delete\(path\.resolve\(latest\.path\)\)/);
  assert.match(refresh, /await this\.setIncoming\(latest\.path\)/);
});

await test('Blocked Auto Incoming retries only on new file identity, never trusting the old qualification', async () => {
  assert.equal(blockedCarrierHasNewSource(null, { bytes: 3, mtimeMs: 2 }), false);
  assert.equal(blockedCarrierHasNewSource({ phase: 'loading', bytes: 3, mtimeMs: 2 }, { bytes: 4, mtimeMs: 3 }), false);
  assert.equal(blockedCarrierHasNewSource({ phase: 'blocked', bytes: 3, mtimeMs: 2 }, { bytes: 3, mtimeMs: 2 }), false);
  assert.equal(blockedCarrierHasNewSource({ phase: 'blocked', bytes: 3, mtimeMs: 2 }, { bytes: 4, mtimeMs: 2 }), true);
  assert.equal(blockedCarrierHasNewSource({ phase: 'blocked', bytes: 3, mtimeMs: 2 }, { bytes: 3, mtimeMs: 4 }), true);
});

await test('Download aliases select the newest physical file without hiding sibling routes or changing labels elsewhere', async () => {
  const fs = await import('node:fs/promises'), os = await import('node:os');
  const {discoveryPackages} = await import('../dist/carrierIndex.js');
  const {carrierDownloadName,workspaceDisplayName,latestWorkspaceCandidates} = await import('../dist/core/carrierFilename.js');
  const {workspaceArchiveName} = await import('../dist/host/workspaceDiscovery.js');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(),'tiinex-discovery-download-'));
  try {
    const base = 'tiinex-site-002-1-anchor-to-sigma';
    const original = base+'.handoff-package.zip';
    const one = base+'.handoff-package (1).zip';
    const two = base+'.handoff-package (2).zip';
    const ten = base+'.handoff-package (10).zip';
    const olderForm = base+' (9).handoff-package.zip';
    const differentRoute = 'tiinex-site-002-1-sigma-to-anchor.handoff-package.zip';
    const otherPrefix = 'tiinex-core-001.handoff-package.zip';
    for (const [i,name] of [original,one,two,ten,olderForm,differentRoute,otherPrefix,base+'.handoff-package (11).zip.crdownload',base+'.workspace.zip'].entries()) {
      await fs.writeFile(path.join(dir,name),String(i));
      await fs.utimes(path.join(dir,name),new Date(100000),new Date(100000+(100-i)*1000));
    }
    assert.deepEqual(carrierDownloadName(two),{canonical:original,revision:2});
    assert.equal(carrierDownloadName(original+' (2)'),null);
    assert.equal(isHandoffPackagePath(path.join(dir,original+' (2)')),false);
    assert.deepEqual(carrierDownloadName(olderForm),{canonical:original,revision:9});
    assert.equal(packageDisplayName(ten,false),original);
    assert.equal(packageDisplayName(ten,true),base);
    assert.equal(isHandoffPackagePath(path.join(dir,two)),true);
    assert.equal(isHandoffPackagePath(path.join(dir,two+'.crdownload')),false);
    assert.equal(workspaceArchiveName(two),false);
    assert.equal(workspaceArchiveName(two+'.docx'),false);
    const rows = await discoveryPackages(dir);
    assert.deepEqual(rows.map(x=>x.filename).sort(),[ten,differentRoute,otherPrefix].sort());
    const winner=rows.find(x=>x.filename===ten);
    assert.equal(winner.path,path.join(dir,ten));
    assert.equal(await fs.readFile(winner.path,'utf8'),'3');
    assert.equal((await fs.readdir(dir)).length,9);
    await fs.rm(path.join(dir,ten));
    assert.equal((await discoveryPackages(dir)).some(x=>x.filename===olderForm),true);
    assert.deepEqual([...latestPackageNames([original,two,'tiinex-site-002-1-1.handoff-package (1).zip'])],['tiinex-site-002-1-1.handoff-package (1).zip']);
    const workspaces=[{name:'tiinex-chrome-004',kind:'directory'},{name:'tiinex-chrome-005',kind:'directory'},{name:'tiinex-chrome-005.workspace.zip',kind:'archive'},{name:'tiinex-site-003.zip',kind:'archive'},{name:'111',kind:'directory'}];
    assert.deepEqual(latestWorkspaceCandidates(workspaces),workspaces.slice(1));
    assert.equal(workspaceDisplayName(workspaces[2].name,'archive',true),'tiinex-chrome-005');
    assert.equal(workspaceDisplayName(workspaces[3].name,'archive',true),'tiinex-site-003');
    assert.equal(workspaceDisplayName('project.zip','directory',true),'project.zip');
  } finally {await fs.rm(dir,{recursive:true,force:true});}
});

await test('Incoming package presentation hides download aliases without changing physical identity', async () => {
  const {execFileSync}=await import('node:child_process');
  execFileSync(process.execPath,[path.join(HERE,'incoming-download-label.behavior.cjs')],{stdio:'inherit'});
});

await test('Discovery latest packages is filename-only and keeps terminal siblings across prefixes', async () => {
  const names = [
    'tiinex-001', 'tiinex-001-1', 'tiinex-001-1-1',
    'tiinex-blabla-001 ', 'tiinex-blabla-001-1 ', 'tiinex-blabla-001-1-1 ', 'tiinex-blabla-001-1-2 ',
    'tiinex-tredje-001 ', 'tiinex-tredje-003 ',
    'tiinex-chrome-004-1-anchor-to-sigma', 'tiinex-chrome-004-1-1-sigma-to-anchor', 'tiinex-chrome-004-1-1-sigma-to-anchor (1)',
    'tiinex-other-001-1-1', 'tiinex-other-001-10', 'unrecognized-name'
  ].map(name => name + '.handoff-package.zip');
  assert.deepEqual([...latestPackageNames(names)], [2, 5, 6, 8, 10, 11, 12, 13, 14].map(i => names[i]));
  assert.equal(packageDisplayName(names[2], true), 'tiinex-001-1-1');
  assert.equal(packageDisplayName(names[2], false), names[2]);
  // No inferred semantic route or mutation of the actual file name.
  assert.equal(names[2], 'tiinex-001-1-1.handoff-package.zip');
});

await test('Incoming grace retries only transient arrival errors, never semantic rejection, and respects closed cards', async () => {
  let calls = 0, waits = 0;
  const loaded = await qualifyIncomingWithGrace(async () => {
    if (++calls < 3) throw new Error('tiinex.zip.eocd-missing');
    return 'qualified';
  }, async () => { waits++; }, () => true);
  assert.equal(loaded, 'qualified');
  assert.equal(calls, 3); assert.equal(waits, 2);
  for (const code of ['tiinex.zip.entry-crc-mismatch:a', 'tiinex.zip.duplicate-path:a', 'tiinex.package.not-ready']) {
    assert.equal(isIncomingArrivalError(new Error(code)), false);
    await rejectsCode(() => qualifyIncomingWithGrace(async () => { throw new Error(code); }, async () => { throw Error('unexpected retry'); }, () => true), code);
  }
  calls = 0; waits = 0;
  await rejectsCode(() => qualifyIncomingWithGrace(async () => { calls++; throw Error('tiinex.zip.too-small'); }, async () => { waits++; }, () => waits === 0), 'tiinex.zip.too-small');
  assert.equal(calls, 1); assert.equal(waits, 1);
  calls = 0;
  await rejectsCode(() => qualifyIncomingWithGrace(async () => { calls++; throw Error('tiinex.zip.eocd-missing'); }, async () => {}, () => true), 'tiinex.zip.eocd-missing');
  assert.equal(calls, 3);
});

await test('safe landing paths reject traversal and absolute forms', async () => {
  for (const value of ['../x', '/x', 'C:\\x', 'a/../../x']) assert.throws(() => safeRelativePath(value));
  assert.equal(safeRelativePath('a\\b/c'), 'a/b/c');
  assert.equal(safeTarget('/tmp/tiinex-root', 'a/b'), path.resolve('/tmp/tiinex-root/a/b'));
});

await test('ignored preservation rejects direct and ancestor collisions only', async () => {
  assert.deepEqual(ignoredPathCollisions(['dist/app.js', 'src/a.ts'], ['.cache/x', 'dist/app.js']), ['dist/app.js <-> dist/app.js']);
  assert.deepEqual(ignoredPathCollisions(['dist'], ['dist/private.bin']), ['dist <-> dist/private.bin']);
  assert.deepEqual(ignoredPathCollisions(['src/a.ts'], ['.cache/x']), []);
});

await test('bootstrap descriptor binds exact package payload bytes and entrypoint', async () => {
  const start = '- Tooling Entrypoint: `runtime/tools/tiinex-portable.mjs`\n- Portable Tooling bootstrap: [001-2-bootstrap.trace.md](001-2-bootstrap.trace.md)';
  const trace = '- Byte Size: 42\n- Location: [001-2-bootstrap.zip](001-2-bootstrap.zip)\n- Integrity Value: ' + 'a'.repeat(64);
  assert.deepEqual(parseBootstrapDescriptor(start, trace), { packagePath: '001-2-bootstrap.zip', bytes: 42, sha256: 'a'.repeat(64), entrypoint: 'runtime/tools/tiinex-portable.mjs' });
});

await test('installed @tiinex/core public portable entry matches the lockfile-resolved runtime', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  const declaredRange = String(manifest.dependencies?.['@tiinex/core'] || '').trim();
  assert.ok(declaredRange, '@tiinex/core must remain a declared runtime dependency');
  assert.equal(Object.hasOwn(manifest.scripts || {}, 'sync:shared-core'), false);
  await assert.rejects(fs.access(path.join(root, 'shared-core')));
  const runtime = await prepareBundledRuntime(root, process.execPath);
  try {
    assert.match(runtime.root, /(node_modules[\\/]@tiinex[\\/]core|[\\/]core)$/);
    assert.match(runtime.entrypoint, /(node_modules[\\/]@tiinex[\\/]core|[\\/]core)[\\/]tools[\\/]tiinex-portable\.mjs$/);
    const corePackage = JSON.parse(await fs.readFile(path.join(runtime.root, 'package.json'), 'utf8'));
    assert.equal(corePackage.name, '@tiinex/core');
    const lock = JSON.parse(await fs.readFile(path.join(root, 'package-lock.json'), 'utf8'));
    const lockVersion = String(lock.packages?.['node_modules/@tiinex/core']?.version || '').trim();
    const localCoreRoot = path.resolve(root, '..', 'core');
    if (runtime.root.replace(/\\/g, '/') === localCoreRoot.replace(/\\/g, '/')) {
      const localCorePackage = JSON.parse(await fs.readFile(path.join(localCoreRoot, 'package.json'), 'utf8'));
      assert.equal(corePackage.version, localCorePackage.version);
    } else {
      assert.equal(corePackage.version, lockVersion);
    }
    assert.equal(corePackage.exports?.['./portable-entry'], './tools/tiinex-portable.mjs');
  } finally { await runtime.dispose(); }
});

await test('package qualification rejects release drift while ordinary runtime selection uses the direct installed Core', async () => {
  const { qualifyInstalledCore } = await import('../dist/host/corePackageBinding.js');
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const scratch = await fs.mkdtemp(path.join((await import('node:os')).tmpdir(), 'tiinex-extension-binding-'));
  try {
    await fs.cp(path.join(root, 'node_modules', '@tiinex', 'core'), path.join(scratch, 'node_modules', '@tiinex', 'core'), { recursive: true });
    await fs.copyFile(path.join(root, 'package.json'), path.join(scratch, 'package.json'));
    await assert.rejects(qualifyInstalledCore(scratch), /lockfile-missing/);
    const selectedLockfile = await prepareBundledRuntime(scratch, process.execPath);
    try { assert.equal(selectedLockfile.root, path.join(scratch, 'node_modules', '@tiinex', 'core')); }
    finally { await selectedLockfile.dispose(); }
    const lock = JSON.parse(await fs.readFile(path.join(root, 'package-lock.json'), 'utf8'));
    const validLock = JSON.stringify(lock);
    lock.packages[''].dependencies['@tiinex/core'] = 'mismatching-declaration';
    await fs.writeFile(path.join(scratch, 'package-lock.json'), JSON.stringify(lock));
    await assert.rejects(qualifyInstalledCore(scratch), /lockfile-declaration-mismatch/);
    const selectedLockfileDeclaration = await prepareBundledRuntime(scratch, process.execPath);
    try { assert.equal(selectedLockfileDeclaration.root, path.join(scratch, 'node_modules', '@tiinex', 'core')); }
    finally { await selectedLockfileDeclaration.dispose(); }
    await fs.writeFile(path.join(scratch, 'package-lock.json'), validLock);
    const corePath = path.join(scratch, 'node_modules', '@tiinex', 'core', 'package.json');
    const stagedCore = JSON.parse(await fs.readFile(corePath, 'utf8'));
    stagedCore.version = lock.packages['node_modules/@tiinex/core'].version;
    await fs.writeFile(corePath, JSON.stringify(stagedCore));
    const runtime = await prepareBundledRuntime(scratch, process.execPath);
    await runtime.dispose();
    const core = JSON.parse(await fs.readFile(corePath, 'utf8'));
    core.version = '999.0.0';
    await fs.writeFile(corePath, JSON.stringify(core));
    await assert.rejects(qualifyInstalledCore(scratch), /version-mismatch/);
    const selectedVersion = await prepareBundledRuntime(scratch, process.execPath);
    try { assert.equal(selectedVersion.root, path.join(scratch, 'node_modules', '@tiinex', 'core')); }
    finally { await selectedVersion.dispose(); }
  } finally { await fs.rm(scratch, { recursive: true, force: true }); }
});

await test('explicit Local survives a linked-extension restart; installed host selection never infers a sibling from version equality', async () => {
  const { qualifyInstalledCore } = await import('../dist/host/corePackageBinding.js');
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-local-runtime-restart-'));
  const repos = path.join(scratch, 'repos');
  const extensionCheckout = path.join(repos, 'extension-vscode');
  const coreCheckout = path.join(repos, 'core');
  const extensionLinkRoot = path.join(scratch, 'extensions');
  const extensionLink = path.join(extensionLinkRoot, 'tiinex.tiinex-vscode');
  const installedCore = path.join(extensionCheckout, 'node_modules', '@tiinex', 'core');
  try {
    await fs.mkdir(path.join(extensionCheckout, '.git'), { recursive: true });
    await fs.mkdir(path.join(coreCheckout, '.git'), { recursive: true });
    await fs.mkdir(path.join(coreCheckout, 'tools'), { recursive: true });
    await fs.mkdir(path.join(installedCore, 'tools'), { recursive: true });
    await fs.mkdir(extensionLinkRoot, { recursive: true });

    const corePackage = (version) => ({
      name: '@tiinex/core', version, type: 'module',
      exports: { './portable-entry': './tools/tiinex-portable.mjs', './package.json': './package.json' }
    });
    await fs.writeFile(path.join(extensionCheckout, 'package.json'), JSON.stringify({ dependencies: { '@tiinex/core': '^0.35.0' } }));
    await fs.writeFile(path.join(extensionCheckout, 'package-lock.json'), JSON.stringify({ packages: {
      '': { dependencies: { '@tiinex/core': '^0.35.0' } },
      'node_modules/@tiinex/core': { version: '0.35.0' }
    } }));
    await fs.writeFile(path.join(coreCheckout, 'package.json'), JSON.stringify(corePackage('0.1.1')));
    await fs.writeFile(path.join(coreCheckout, 'tools', 'tiinex-portable.mjs'), 'export {};\n');
    await fs.writeFile(path.join(installedCore, 'package.json'), JSON.stringify(corePackage('0.1.1')));
    await fs.writeFile(path.join(installedCore, 'tools', 'tiinex-portable.mjs'), 'export {};\n');
    await fs.symlink(extensionCheckout, extensionLink, directoryLinkType);
    assert.equal(await fs.realpath(extensionLink), await fs.realpath(extensionCheckout));

    // Switch all to Local intentionally leaves the reviewed manifest/lock on
    // the published line while installing local Core bytes into node_modules.
    // After a host restart the linked extension path must recover the real
    // checkout and select the sibling Core source instead of rejecting 0.1.1:0.35.0.
    const modeDir = path.join(extensionCheckout, '.vscode', 'link');
    await fs.mkdir(modeDir, { recursive: true });
    await fs.writeFile(path.join(modeDir, 'dependency-mode.json'), JSON.stringify({ mode: 'all-local', coreRoot: '../core' }));
    const localRuntime = await prepareBundledRuntime(extensionLink, process.execPath);
    try {
      assert.equal(path.resolve(localRuntime.root), path.resolve(coreCheckout));
      assert.equal(path.resolve(localRuntime.entrypoint), path.resolve(coreCheckout, 'tools', 'tiinex-portable.mjs'));
    } finally { await localRuntime.dispose(); }

    await fs.rm(path.join(modeDir, 'dependency-mode.json'));
    // Switch all to Latest restores the lock-matching installed package. The
    // mere presence of a sibling checkout must not force Local mode.
    await fs.writeFile(path.join(installedCore, 'package.json'), JSON.stringify(corePackage('0.35.0')));
    const latestRuntime = await prepareBundledRuntime(extensionLink, process.execPath);
    try {
      assert.equal(path.resolve(latestRuntime.root), path.resolve(installedCore));
    } finally { await latestRuntime.dispose(); }

    // Runtime selection stays on the installed package through version drift;
    // package qualification still rejects the mismatch.
    await fs.writeFile(path.join(installedCore, 'package.json'), JSON.stringify(corePackage('9.9.9')));
    await assert.rejects(qualifyInstalledCore(extensionLink), /version-mismatch:9\.9\.9:0\.35\.0/);
    const drift = await prepareBundledRuntime(extensionLink, process.execPath);
    try { assert.equal(path.resolve(drift.root), path.resolve(installedCore)); }
    finally { await drift.dispose(); }
    // Latest development uses the actual installation even with an open Core checkout.
    await fs.writeFile(path.join(modeDir, 'dependency-mode.json'), JSON.stringify({ mode: 'all-latest', installedCoreVersion: '9.9.9' }));
    const actualLatest = await prepareHostCoreRuntime(extensionLink, [coreCheckout], process.execPath);
    try { assert.equal(path.resolve(actualLatest.root), path.resolve(installedCore)); }
    finally { await actualLatest.dispose(); }
    await fs.writeFile(path.join(modeDir, 'dependency-mode.json'), JSON.stringify({ mode: 'published' }));
    await assert.rejects(qualifyInstalledCore(extensionLink), /version-mismatch/);
    const publishedHost = await prepareHostCoreRuntime(extensionLink, [coreCheckout], process.execPath);
    try { assert.equal(path.resolve(publishedHost.root), path.resolve(installedCore)); }
    finally { await publishedHost.dispose(); }

  } finally { await fs.rm(scratch, { recursive: true, force: true }); }
});

await test('explicit persisted Local mode survives restart and Published mode cannot substitute a missing installed package', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-persisted-core-mode-'));
  try {
    const repos = path.join(scratch, 'repos');
    const extensionCheckout = path.join(repos, 'extension-vscode');
    const coreCheckout = path.join(repos, 'core');
    const extensionLink = path.join(scratch, 'extensions', 'tiinex.tiinex-vscode');
    await fs.mkdir(path.join(extensionCheckout, '.vscode', 'link'), { recursive: true });
    await fs.mkdir(path.join(coreCheckout, 'tools'), { recursive: true });
    await fs.mkdir(path.dirname(extensionLink), { recursive: true });
    await fs.writeFile(path.join(extensionCheckout, 'package.json'), JSON.stringify({ dependencies: { '@tiinex/core': '^0.35.0' } }));
    await fs.writeFile(path.join(extensionCheckout, 'package-lock.json'), JSON.stringify({ packages: { '': { dependencies: { '@tiinex/core': '^0.35.0' } }, 'node_modules/@tiinex/core': { version: '0.35.0' } } }));
    await fs.writeFile(path.join(coreCheckout, 'package.json'), JSON.stringify({ name: '@tiinex/core', version: '0.99.0' }));
    await fs.writeFile(path.join(coreCheckout, 'tools', 'tiinex-portable.mjs'), 'export {};\n');
    await fs.writeFile(path.join(extensionCheckout, '.vscode', 'link', 'dependency-mode.json'), JSON.stringify({ mode: 'local', coreRoot: '../core' }));
    await fs.symlink(extensionCheckout, extensionLink, directoryLinkType);
    assert.equal(await fs.realpath(extensionLink), await fs.realpath(extensionCheckout));
    const local = await prepareBundledRuntime(extensionLink, process.execPath);
    try { assert.equal(path.resolve(local.root), path.resolve(coreCheckout)); }
    finally { await local.dispose(); }

    await fs.writeFile(path.join(extensionCheckout, '.vscode', 'link', 'dependency-mode.json'), JSON.stringify({ mode: 'published', coreRoot: '../core' }));
    await assert.rejects(prepareBundledRuntime(extensionLink, process.execPath), /core-package\.unavailable|core-package\.version-mismatch/);
  } finally { await fs.rm(scratch, { recursive: true, force: true }); }
});

await test('Incoming, Outgoing and Replace share the same runtime binding rather than private version exceptions', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const operator = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  const incoming = await fs.readFile(path.join(root, 'src', 'incomingApply.ts'), 'utf8');
  const builder = await fs.readFile(path.join(root, 'src', 'packageBuilder.ts'), 'utf8');
  assert.doesNotMatch(operator, /allowInstalledVersionMismatch/);
  assert.doesNotMatch(incoming, /allowInstalledVersionMismatch|replaceBindingOptions/);
  assert.doesNotMatch(builder, /allowInstalledVersionMismatch/);
  assert.match(builder, /prepareHostCoreRuntime/);
});

await test('carrier names are labels and never filesystem paths', async () => {
  const { checkedCarrierFilename } = await import('../dist/core/carrierFilename.js');
  assert.equal(checkedCarrierFilename('business-001-1.handoff-package.zip'), 'business-001-1.handoff-package.zip');
  for (const bad of ['../a.handoff-package.zip', 'C:\\a.handoff-package.zip', 'a/b.handoff-package.zip', 'CON.handoff-package.zip', 'a:secret.handoff-package.zip', 'x\x00.handoff-package.zip', ' a.handoff-package.zip', 'a.handoff-package.zip ', 'file.zip']) {
    assert.throws(() => checkedCarrierFilename(bad), /carrier-filename-invalid/);
  }
});

await test('pointerless Pack passes the displayed filename and qualifies the exact manufactured receipt once', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  const start = tree.indexOf('if (!routes.length)', tree.indexOf('private async packageOutgoing'));
  const section = tree.slice(start, tree.indexOf('const selected', start));
  assert.match(section, /expectedCarrierFilename: this\.outgoingProjectedBaseFilename\(\)/);
  const builder = await fs.readFile(path.join(root, 'src', 'packageBuilder.ts'), 'utf8');
  const branch = builder.slice(builder.indexOf('if (route.pointerless) {'), builder.indexOf('if (!route.workspaceId', builder.indexOf('if (route.pointerless) {')));
  assert.doesNotMatch(branch, /Running Core package preview|workspace-preview-blocked/);
  assert.match(branch, /assertExpectedCarrierFilename\(built/);
  assert.equal((branch.match(/manufactureHandoffPackage\(/g) || []).length, 1);
  assert.match(branch, /assertExactWorkspaceSelection\(built/);
  assert.match(branch, /publishCarrierFile/);
});

await test('routed Handoff Pack consumes Core topology then qualifies the exact physical manufacture once', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const builder = await fs.readFile(path.join(root, 'src', 'packageBuilder.ts'), 'utf8');
  const buildStart = builder.indexOf('export async function buildHandoffPackageFromForm');
  const start = builder.indexOf('const args = await handoffArgs', buildStart);
  const branch = builder.slice(start, builder.indexOf('return { outputPath', start));
  assert.match(branch, /const topologyPreview = await manufactureHandoffPackage/);
  assert.match(branch, /qualifiedCarrierAllocationFromManufactureReceipt\(topologyPreview\)/);
  assert.match(branch, /qualifiedCoreRouteSelector\(topologyPreview, route\)/);
  assert.match(branch, /manufactureArgs = withCoreRouteSelector/);
  assert.match(branch, /qualifiedCoreCarrierFilename\(built\)/);
  assert.match(branch, /assertStableQualifiedCarrierAllocation\(topologyPreview, built\)/);
  assert.doesNotMatch(branch, /preview = await manufactureHandoffPackage\(runtime, manufactureArgs\)/);
  assert.match(branch, /destinationCarrierFilename\(runtime, built\.primaryOutput\.path, folder, coreFilename\)/);
  assert.doesNotMatch(branch, /nextCarrierCollisionInstance|carrierFilenameForCollisionInstance/);
  assert.match(branch, /publishCarrierFile\(built\.primaryOutput\.path, folder, filename\)/);
  assert.match(branch, /input\.expectedCarrierFilename/);
  assert.match(branch, /assertExpectedCarrierFilename\(built/);
  assert.doesNotMatch(branch, /assertExpectedCarrierDimension\(/);
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  const packMethodStart = tree.indexOf('private async packageOutgoing()');
  const treeStart = tree.indexOf('const mechanicalAnchor = routes[0]', packMethodStart);
  const treeBranch = tree.slice(treeStart, tree.indexOf('this.outgoing.lastBuilt', treeStart));
  assert.ok(packMethodStart >= 0);
  assert.ok(treeStart >= 0);
  assert.match(treeBranch, /buildHandoffPackageFromForm/);
  assert.match(treeBranch, /routeInputs: routes\.map/);
  assert.match(treeBranch, /carrierPrefix:/);
  assert.match(treeBranch, /expectedCarrierFilename: this\.outgoingProjectedBaseFilename\(mechanicalAnchor\)/);
  assert.doesNotMatch(treeBranch, /expectedCarrierDimension:|refreshOutgoingCollisionInstance/);
  assert.doesNotMatch(treeBranch, /Primary Outgoing route|primary Handoff does not continue an exact qualified Handoff route/);
  assert.match(treeBranch, /Tiinex packing Handoff carrier/);
  assert.match(tree, /Tiinex finishing Handoff carrier/);
  assert.match(tree, /Queueing finished carrier for Transport/);
  assert.match(branch, /Running Core route\/allocation preflight and package preview/);
  assert.match(branch, /Manufacturing and requalifying finished carrier/);
  assert.match(branch, /Projecting destination filename through Core/);
  assert.match(branch, /Publishing qualified carrier/);
});

await test('Handoff endpoint selections persist exact Core References and Pack can resolve open discovery-only material without transient authority', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const panel = await fs.readFile(path.join(root, 'src', 'artifactAuthoringPanel.ts'), 'utf8');
  assert.match(panel, /endpointSelections\(\)/);
  assert.match(panel, /endpointSelections:endpointSelections\(\)/);
  assert.match(panel, /endpointReferenceLabels/);
  assert.match(panel, /field\+' Reference'/);
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  assert.match(tree, /reference: item\.reference \|\| ''/);
  assert.match(tree, /const selected = submission\.endpointSelections\?\.\[field\];[\s\S]*?applyExactHandoffEndpointSelection\(values, field, selected\)/);
  const endpointSelection = await fs.readFile(path.join(root, 'src', 'core', 'handoffEndpointSelection.ts'), 'utf8');
  assert.match(endpointSelection, /endpointFieldContainer\(values, field\)/);
  assert.match(endpointSelection, /container\[field\] = label/);
  assert.match(endpointSelection, /container\[`\$\{field\} Reference`\] = exactHandoffEndpointMarkdownLink/);
  assert.match(tree, /const catalog = await this\.outgoingPartyCatalog\(true,/);
  assert.match(tree, /discoveryWorkspaceSourceOverrides/);
  assert.doesNotMatch(tree, /const selected = this\.outgoing\?\.workspaces\?\.length \? this\.outgoing\.workspaces/);
  const builder = await fs.readFile(path.join(root, 'src', 'packageBuilder.ts'), 'utf8');
  assert.match(builder, /materialBindingsForDiscoverySources/);
  assert.match(builder, /--material-bindings/);
  assert.match(builder, /referenceTarget: reference/);
  assert.match(builder, /const carriedWorkspaceIds = new Set\(selectedSources\.map/);
  assert.match(builder, /discoverySources\.filter\(\(source\) => !carriedWorkspaceIds\.has\(source\.workspaceId\)\)/);
  assert.match(builder, /participantRoles\?: PackageParticipantRole\[\]/);
});

await test('all package-builder Core discovery consumes the shared host runtime resolver', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const builder = await fs.readFile(path.join(root, 'src', 'packageBuilder.ts'), 'utf8');
  const bootstrap = await fs.readFile(path.join(root, 'src', 'tiinex', 'bootstrap.ts'), 'utf8');
  assert.match(builder, /prepareHostCoreRuntime/);
  assert.doesNotMatch(builder, /function prepareWorkspaceAwareCoreRuntime/);
  assert.match(bootstrap, /export async function prepareHostCoreRuntime/);
  assert.match(builder, /loadPackageBuilderModel[\s\S]*prepareHostCoreRuntime/);
  assert.match(builder, /loadLocalWorkspaceChoices[\s\S]*prepareHostCoreRuntime/);
  assert.match(builder, /loadHandoffEndpointChoicesForSources[\s\S]*prepareHostCoreRuntime/);
});

await test('local/latest Core mode is persisted and ordinary install preserves the selected mode', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const tasks = JSON.parse(await fs.readFile(path.join(root, '.vscode', 'tasks.json'), 'utf8'));
  for (const [label, mode] of [['Tiinex: Use local Core', 'local'], ['Tiinex: Switch Core to Latest', 'published']]) {
    const task = tasks.tasks.find((item) => item.label === label);
    assert.ok(task, label);
    assert.equal(task.command, 'node');
    assert.deepEqual(task.args, ['scripts/core-mode.mjs', mode]);
  }
  const script = await fs.readFile(path.join(root, 'scripts', 'core-mode.mjs'), 'utf8');
  assert.match(script, /dependency-mode\.json/);
  assert.match(script, /--no-save/);
  assert.match(script, /--package-lock=false/);
  assert.match(script, /installForMode/);
});

await test('long Pack progress keeps an elapsed-time heartbeat while one Core stage is still running', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  assert.match(tree, /function progressHeartbeat/);
  assert.match(tree, /setInterval\(render, 5000\)/);
  assert.match(tree, /`\$\{stage\} · \$\{elapsed\}s`/);
  assert.match(tree, /reportProgress: \(message\) => heartbeat\.report\(message\)/);
  assert.match(tree, /finally \{ heartbeat\.dispose\(\); \}/);
});

await test('routed Handoff Pack reports slow stages in order and clears loading on every terminal path', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const builder = await fs.readFile(path.join(root, 'src', 'packageBuilder.ts'), 'utf8');
  const buildStart = builder.indexOf('export async function buildHandoffPackageFromForm');
  const routedStart = builder.indexOf('const args = await handoffArgs', buildStart);
  const routed = builder.slice(routedStart, builder.indexOf('return { outputPath', routedStart));
  const stages = [
    'Running Core route/allocation preflight and package preview…',
    'Manufacturing and requalifying finished carrier…',
    'Projecting destination filename through Core…',
    'Publishing qualified carrier…'
  ];
  let prior = -1;
  for (const stage of stages) {
    const at = routed.indexOf(stage);
    assert.ok(at > prior, `missing or out-of-order stage: ${stage}`);
    prior = at;
  }
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  const packStart = tree.indexOf("title: 'Tiinex packing Handoff carrier'");
  const pack = tree.slice(packStart, tree.indexOf('private async openOutgoingWorkspaceArtifactForRepair', packStart));
  assert.ok(pack.indexOf('Qualifying selected Workspace sources…') < pack.indexOf('Tiinex finishing Handoff carrier'));
  assert.ok(pack.indexOf('Refreshing packaged carrier discovery…') < pack.indexOf('Queueing finished carrier for Transport…'));
  assert.match(pack, /catch \(error\)/);
  assert.match(pack, /finally \{\s*this\.setOutgoingLoading\(false\);\s*\}/);
});

await test('carrier publication does not overwrite different bytes and accepts an exact retry', async () => {
  const fs = await import('node:fs/promises');
  const { publishCarrierFile } = await import('../dist/host/carrierPublish.js');
  const scratch = await fs.mkdtemp(path.join((await import('node:os')).tmpdir(), 'tiinex-publish-test-'));
  try {
    const src = path.join(scratch, 'source.zip'); const out = path.join(scratch, 'output');
    await fs.writeFile(src, 'candidate');
    const target = await publishCarrierFile(src, out, 'a.handoff-package.zip');
    assert.equal(await publishCarrierFile(src, out, 'a.handoff-package.zip'), target);
    await fs.writeFile(src, 'different');
    await assert.rejects(publishCarrierFile(src, out, 'a.handoff-package.zip'), /output-exists-different/);
    assert.equal(await fs.readFile(target, 'utf8'), 'candidate');
    assert.deepEqual(await fs.readdir(out), ['a.handoff-package.zip']);
  } finally { await fs.rm(scratch, { recursive: true, force: true }); }
});

await test('title extraction skips the integrity footer and fenced examples', async () => {
  const { titleFromMarkdown } = await import('../dist/core/artifactTree.js');
  assert.equal(titleFromMarkdown('# My Handoff\n\n## Purpose\nHi\n---\n# Continuity Integrity\n'), 'My Handoff');
  assert.equal(titleFromMarkdown('# Continuity Context\n\n---\n# Real title\n---\n# Continuity Integrity\n'), 'Real title');
  assert.equal(titleFromMarkdown('```md\n# Example\n```\n# Actual title\n'), 'Actual title');
  assert.equal(titleFromMarkdown('# Continuity Context\n---\n# Continuity Integrity\n', 'fallback'), 'fallback');
});

await test('package collision and runtime drift errors suggest a non-destructive next step', async () => {
  assert.match(presentOperatorError(new Error('tiinex.package-builder.output-exists-different')).summary, /different package/);
  assert.match(presentOperatorError(new Error('tiinex.core-package.lockfile-missing')).summary, /npm ci/);
  assert.match(presentOperatorError(new Error('tiinex.bootstrap.recovery-ineligible:blocking=x')).summary, /remains visible as Blocked/);
});

await test('public Core portable entry exposes every VS Code-used shared operation', async () => {
  const runtime = await prepareBundledRuntime(path.resolve(HERE, '..'), process.execPath);
  try {
    const catalog = await runTiinexJson(runtime, ['operations']);
    const names = new Set((catalog.operations || []).map((item) => item.name));
    for (const name of ['orient-handoff-package', 'compare-source-frontiers', 'project-workspace-landing', 'project-editor-assistance', 'project-authoring-parent', 'project-operator-context', 'project-staged-validation', 'project-handoff-endpoints', 'create-local-draft', 'manufacture-handoff-package']) assert.equal(names.has(name), true, name);
  } finally { await runtime.dispose(); }
});

await test('installed Core runtime executes real operator-context and staged-only validation projections', async () => {
  const root = path.resolve(HERE, '..');
  const runtime = await prepareBundledRuntime(root, process.execPath);
  try {
    const context = await projectOperatorContext(runtime, [root]);
    assert.equal(context.status, 'ready');
    assert.deepEqual(context.workspaces.map((item) => item.workspaceId), ['vscode']);
    assert.equal((context.findings || []).some((item) => item.severity === 'error'), false);
    const staged = await projectStagedValidation(runtime, root, ['README.md']);
    assert.equal(staged.status, 'ready');
    assert.equal(staged.state, 'no-staged-tiinex');
    assert.deepEqual(staged.ignoredStagedPaths, ['README.md']);
    assert.equal(staged.blockingFindingCount, 0);
  } finally { await runtime.dispose(); }
});

await test('installed Core editor assistance withholds mixed-revision schema lineage while preserving qualified local authority', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-vscode-editor-material-'));
  const runtime = await prepareBundledRuntime(path.resolve(HERE, '..'), process.execPath);
  try {
    await fs.mkdir(path.join(root, '.topics'), { recursive: true });
    const organizationPath = '.topics/org.trace.md';
    const organizationMarkdown = '# Continuity Context\n\n- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/911d4cf990e35ce25a56e8f376d296e327c48260/.topics/.schemas/tiinex.root.v1.schema.md)\n- Current\n  - Current Schema: [tiinex.party.organization.v1](https://github.com/Tiinex/docs/blob/911d4cf990e35ce25a56e8f376d296e327c48260/.topics/.schemas/party/organization/tiinex.party.organization.v1.schema.md)\n  - Created At: 2026-09-06 20:00:00\n  - Summary: fixture\n  - Status: accepted/local\n  - Why: fixture\n\n---\n\n# Organization\n';
    await fs.writeFile(path.join(root, organizationPath), organizationMarkdown, 'utf8');
    const organization = await projectEditorAssistanceText(runtime, root, organizationPath, organizationMarkdown);
    const orgDocument = organization.documents[0];
    assert.equal(orgDocument.validator.authorityState, 'unavailable');
    assert.equal(orgDocument.validator.authorityBasis, 'declared-current-schema-target-unqualified');
    assert.ok(orgDocument.validator.authorityFindings?.some((item) => /not qualified for tiinex\.party\.organization\.v1/.test(item)));
    assert.ok(orgDocument.diagnostics.some((item) => item.code === 'audit.schema-authority.unqualified'));

    const rolePath = '.topics/role.trace.md';
    const roleMarkdown = '# Continuity Context\n\n- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.schemas/tiinex.root.v1.schema.md)\n- Current\n  - Current Schema: [tiinex.party.role.v1](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.schemas/party/role/tiinex.party.role.v1.schema.md)\n  - Created At: 2026-09-06 20:00:00\n  - Summary: fixture\n  - Status: accepted/local\n  - Why: fixture\n\n---\n\n# Role\n';
    await fs.writeFile(path.join(root, rolePath), roleMarkdown, 'utf8');
    const role = await projectEditorAssistanceText(runtime, root, rolePath, roleMarkdown);
    assert.equal(role.documents[0].validator.authorityState, 'unavailable');
    assert.equal(role.documents[0].validator.authorityBasis, 'declared-current-schema-target-unqualified');
    assert.ok(role.documents[0].validator.authorityFindings?.some((item) => /not qualified for tiinex\.party\.role\.v1/.test(item)));
    assert.equal(role.documents[0].diagnostics.some((item) => item.code === 'audit.schema-authority.unqualified'), true);

    const legacyIntegrityTarget = 'https://github.com/Tiinex/docs/blob/4cb7046454f1cf75333097fc1a3d4562838afc26/.topics/.validators/sha256-base64url-c14n-v2.validator.md';
    const preferredIntegrityTarget = 'https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.validators/sha256-base64url-c14n-v2.validator.md';
    const stalePath = '.topics/stale-integrity.trace.md';
    const staleMarkdown = `# Continuity Context

- Envelope Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.schemas/tiinex.root.v1.schema.md)
- Current
  - Current Schema: [tiinex.root.v1](https://github.com/Tiinex/docs/blob/3988951208eb9a8926e84ab42625d4b42fa00c2d/.topics/.schemas/tiinex.root.v1.schema.md)
  - Created At: 2026-09-06 20:00:00
  - Summary: fixture

---

# Root fixture

---

# Continuity Integrity

- [sha256-base64url-c14n-v2](${legacyIntegrityTarget})
  - Towards: self
  - Value: pending
`;
    await fs.writeFile(path.join(root, stalePath), staleMarkdown, 'utf8');
    const staleIntegrity = await projectEditorAssistanceText(runtime, root, stalePath, staleMarkdown);
    const hygieneAction = staleIntegrity.documents[0].actions.find((item) => item.diagnosticCodes?.includes('integrity.method-reference.unqualified'));
    assert.ok(hygieneAction, 'shared editor assistance must project a deterministic method-reference hygiene repair');
    assert.equal(hygieneAction.replacementMarkdown.includes(legacyIntegrityTarget), false);
    assert.equal(hygieneAction.replacementMarkdown.includes(preferredIntegrityTarget), true);
  } finally { await runtime.dispose(); await fs.rm(root, { recursive: true, force: true }); }
});

await test('source-frontier compare wrapper uses current shared Core and exact explicit source kinds', async () => {
  const runtime = { root: '/runtime', entrypoint: '/runtime/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => undefined };
  const fx = fakeRunner(() => ({
    code: 0,
    stdout: JSON.stringify({
      status: 'ready',
      state: 'changed',
      mode: 'two-way',
      workspaces: [{ workspaceId: 'core', state: 'changed', delta: { counts: { added: 1, removed: 2, byteChanged: 3, total: 6 }, added: ['new'], removed: ['old'], byteChanged: ['changed'] } }]
    }),
    stderr: ''
  }));
  const result = await compareIncomingWorkspaceToLocal(runtime, '/carrier.zip', '/repo-core', 'core', fx.runner);
  assert.equal(result.workspaces[0].delta.counts.total, 6);
  assert.deepEqual(fx.calls[0].args.slice(1), [
    'compare-source-frontiers',
    '--left-kind', 'local-workspace',
    '--left', '/repo-core',
    '--left-id', 'core',
    '--right-kind', 'handoff-package',
    '--right', '/carrier.zip',
    '--right-select', 'core'
  ]);
});

await test('host ZIP CRC acceleration and older-host fallback recover the same bytes and reject corruption', async () => {
  const fs = await import('node:fs/promises');
  const {createRequire}=await import('node:module');
  const require=createRequire(import.meta.url);
  const filename=path.resolve(HERE,'../dist/host/zip.js');
  const localRequire=createRequire(filename);
  const code=await fs.readFile(filename,'utf8');
  const fallback={exports:{}};
  new Function('require','module','exports',code)(id=>id==='node:zlib'?{...localRequire(id),crc32:undefined}:localRequire(id),fallback,fallback.exports);
  const native=require(filename);
  const {exportFileMapZipUint8Array}=await import('@tiinex/core/export/package.zip.js');
  const bytes=Buffer.from(Uint8Array.from({length:1000000},(_,i)=>i%251));
  const archive=Buffer.from(exportFileMapZipUint8Array([{path:'data.bin',data:bytes}]));
  assert.deepEqual(await native.readExactZipEntryFromBuffer(archive,'data.bin'),bytes);
  assert.deepEqual(await fallback.exports.readExactZipEntryFromBuffer(archive,'data.bin'),bytes);
  const bad=Buffer.from(archive);bad[40]^=255;
  await assert.rejects(native.readExactZipEntryFromBuffer(bad,'data.bin'),/entry-crc-mismatch/);
  await assert.rejects(fallback.exports.readExactZipEntryFromBuffer(bad,'data.bin'),/entry-crc-mismatch/);
});

await test('read-only delta batches keep complete paths, bound process fanout and isolate failed roots', async () => {
  const runtime = {root:'/runtime',entrypoint:'/runtime/tiinex-portable.mjs',nodeExecutable:'node',dispose:async()=>undefined};
  const roots = Array.from({length:17},(_,i)=>({workspaceId:`w${i}`,root:`/open/w${i}`}));
  const changed=Array.from({length:45},(_,i)=>({path:`changed-${i}.md`}));
  const item=id=>({workspaceId:id,state:'changed',delta:{counts:{added:45,removed:0,byteChanged:0,total:45},added:changed,removed:[],byteChanged:[]}});
  const ready=ids=>({code:0,stdout:JSON.stringify({status:'ready',mode:'two-way',workspaces:ids.map(item)}),stderr:''});
  const fx=fakeRunner((_key,_index,call)=>ready(call.args[call.args.indexOf('--right-select')+1].split(',')));
  const values=await compareIncomingWorkspaceToLocalBatch(runtime,'/carrier.zip',roots,fx.runner);
  assert.equal(values.size,17);assert.equal(fx.calls.length,3);
  assert.ok(fx.calls.every(call=>call.args.includes('--full')));
  assert.equal(fx.calls[0].args[fx.calls[0].args.indexOf('--left-kind')+1],'local-frontier');
  assert.equal(fx.calls[0].args[fx.calls[0].args.indexOf('--left-roots')+1],roots.slice(0,8).map(x=>`${x.workspaceId}=${x.root}`).join(','));
  for(const entry of values.values())assert.equal(completeWorkspaceDelta(entry).added.length,45);
  const blocked={code:2,stdout:JSON.stringify({status:'blocked',workspaces:[]}),stderr:''};
  const fallback=fakeRunner((_key,_index,call)=>{
    const id=call.args[call.args.indexOf('--right-select')+1];
    if(call.args.includes('local-frontier') || id==='w1')return blocked;
    if(id==='w2')return {code:0,stdout:JSON.stringify({status:'ready',workspaces:[{...item(id),delta:{...item(id).delta,added:changed.slice(0,20),omitted:25}}]}),stderr:''};
    return ready([id]);
  });
  const mixed=await compareIncomingWorkspaceToLocalBatch(runtime,'/carrier.zip',[...roots.slice(0,3),{workspaceId:'comma',root:'/path,with-comma'}],fallback.runner);
  assert.ok(mixed.get('w0'));assert.equal(mixed.get('w1'),null);assert.equal(mixed.get('w2'),null);assert.ok(mixed.get('comma'));
  assert.equal(fallback.calls.length,5);
  assert.ok(fallback.calls.some(call=>call.args.includes('/path,with-comma')&&call.args.includes('local-workspace')));
  assert.equal(completeWorkspaceDelta({...item('w'),state:'locked'}),null);
  assert.equal(completeWorkspaceDelta({...item('w'),delta:{...item('w').delta,added:changed.slice(0,20)}}),null);
  assert.equal(completeWorkspaceDelta({...item('w'),delta:{...item('w').delta,added:[...changed.slice(0,44),changed[0]]}}),null);
  assert.equal(completeWorkspaceDelta({...item('w'),state:'exact'}),null);
  await assert.rejects(compareIncomingWorkspaceToLocalBatch(runtime,'/carrier.zip',[roots[0],roots[0]],fx.runner),/duplicate-workspace/);
});

await test('structured Core qualification receipts survive non-zero CLI exit codes', async () => {
  const runtime = { root: '/runtime', entrypoint: '/runtime/tiinex-portable.mjs', nodeExecutable: 'Code.exe', dispose: async () => undefined };
  const blockedReceipt = { status: 'blocked', actionableFindings: [{ code: 'portable.source-frontier.fixture-blocked', severity: 'error', message: 'fixture' }] };
  const fx = fakeRunner(() => ({ code: 2, stdout: JSON.stringify(blockedReceipt), stderr: '' }));
  const parsed = await runTiinexJson(runtime, ['compare-source-frontiers'], fx.runner);
  assert.equal(parsed.status, 'blocked');
  assert.equal(fx.calls[0].env?.ELECTRON_RUN_AS_NODE, '1');

  const compareFx = fakeRunner(() => ({ code: 2, stdout: JSON.stringify(blockedReceipt), stderr: '' }));
  await assert.rejects(
    compareIncomingWorkspaceToLocal(runtime, '/carrier.zip', '/repo-core', 'core', compareFx.runner),
    /tiinex\.source-frontier\.compare-blocked:portable\.source-frontier\.fixture-blocked/
  );
});

await test('landing-plan descriptors use cleaned OS temp files and exact CLI flag shapes', async () => {
  const fx = fakeRunner(() => ({ code: 0, stdout: JSON.stringify({ status: 'ready', affected: [], findings: [] }), stderr: '' }));
  const runtime = { root: '/read-only-runtime', entrypoint: '/shared/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => undefined };
  await projectWorkspaceLanding(runtime, '/carrier.zip', [{ id: 'repo' }], { site: 'repo' }, ['site', 'vscode'], fx.runner);
  const args = fx.calls[0].args;
  const repositoriesPath = args[args.indexOf('--repositories') + 1];
  const selectionsPath = args[args.indexOf('--selections') + 1];
  assert.equal(args[args.indexOf('--workspaces') + 1], 'site,vscode');
  assert.equal(repositoriesPath.startsWith('/read-only-runtime'), false);
  assert.equal(selectionsPath.startsWith('/read-only-runtime'), false);
  const fs = await import('node:fs/promises');
  await assert.rejects(fs.access(repositoriesPath));
  await assert.rejects(fs.access(selectionsPath));
});

function fakeRunner(script) {
  const calls = [];
  const runner = async (command, args, options = {}) => {
    calls.push({ command, args: [...args], cwd: options.cwd, env: options.env });
    const key = `${command} ${args.join(' ')}`;
    const value = typeof script === 'function' ? script(key, calls.length - 1, calls[calls.length - 1]) : script[key];
    return value ?? { code: 0, stdout: '', stderr: '' };
  };
  return { runner, calls };
}


await test('in-memory editor assistance stages exact unsaved overlay bytes only for the shared operation lifetime', async () => {
  const fs = await import('node:fs/promises');
  let stagedPath = '';
  const runtime = { root: '/runtime', entrypoint: '/runtime/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => undefined };
  const markdown = '# Continuity Context\n\nunsaved bytes\n';
  const fx = fakeRunner(async (_key, _index, call) => {
    assert.equal(call.args[1], 'project-editor-assistance');
    assert.equal(call.args[2], '/repo');
    assert.equal(call.args[call.args.indexOf('--focus') + 1], '.topics/draft.trace.md');
    stagedPath = call.args[call.args.indexOf('--overlay') + 1];
    assert.equal(path.basename(stagedPath), 'overlay.md');
    assert.equal(await fs.readFile(stagedPath, 'utf8'), markdown);
    return { code: 0, stdout: JSON.stringify({ status: 'clean', documents: [] }), stderr: '' };
  });
  await projectEditorAssistanceText(runtime, '/repo', '.topics/draft.trace.md', markdown, fx.runner);
  await assert.rejects(fs.access(path.dirname(stagedPath)));
});

await test('editor assistance forwards explicit permalink resolution evidence through temporary shared-Core input only', async () => {
  const fs = await import('node:fs/promises');
  let stagedResolutionPath = '';
  const runtime = { root: '/runtime', entrypoint: '/runtime/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => undefined };
  const markdown = '# Continuity Context\n\n- Current Schema: [tiinex.topic.v1](https://github.com/Tiinex/docs/blob/foobar/schema.md)\n';
  const facts = [{ path: '.topics/draft.trace.md', target: 'https://github.com/Tiinex/docs/blob/foobar/schema.md', exact: { state: 'missing' }, latest: { state: 'resolved', target: 'https://github.com/Tiinex/docs/blob/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/schema.md', sha256: 'latest' } }];
  const fx = fakeRunner(async (_key, _index, call) => {
    stagedResolutionPath = call.args[call.args.indexOf('--reference-resolutions') + 1];
    assert.equal(path.basename(stagedResolutionPath), 'reference-resolutions.json');
    assert.deepEqual(JSON.parse(await fs.readFile(stagedResolutionPath, 'utf8')), facts);
    return { code: 0, stdout: JSON.stringify({ status: 'invalid', documents: [] }), stderr: '' };
  });
  await projectEditorAssistanceText(runtime, '/repo', '.topics/draft.trace.md', markdown, facts, fx.runner);
  await assert.rejects(fs.access(path.dirname(stagedResolutionPath)));
});

await test('Tiinex Markdown ingress requires the Continuity Context marker on the first line', async () => {
  assert.equal(hasTiinexEnvelopeFirstLine('# Continuity Context\n\n- Current\n'), true);
  assert.equal(hasTiinexEnvelopeFirstLine('\ufeff# Continuity Context\r\n\r\n- Current\r\n'), true);
  assert.equal(hasTiinexEnvelopeFirstLine('  # Continuity Context  '), true);
  assert.equal(hasTiinexEnvelopeFirstLine('# Notes\n\n# Continuity Context\n'), false);
  assert.equal(hasTiinexEnvelopeFirstLine('Handoff package attached.\n\n# Continuity Context\n'), false);
  assert.equal(hasTiinexEnvelopeFirstLine(''), false);
});

await test('diagnostics ignores non-Tiinex Markdown before shared runtime validation', async () => {
  const fs = await import('node:fs/promises');
  const source = await fs.readFile(path.resolve(HERE, '..', 'src', 'diagnostics.ts'), 'utf8');
  const ingress = await fs.readFile(path.resolve(HERE, '..', 'src', 'core', 'tiinexMarkdown.ts'), 'utf8');
  assert.match(ingress, /TIINEX_ENVELOPE_HEADING = '# Continuity Context'/);
  assert.match(source, /hasTiinexEnvelopeFirstLine\(document\.lineAt\(0\)\.text\)/);
  assert.match(source, /if \(eligible\(event\.document\)\) this\.scheduleInMemoryRefresh\(event\.document\)/);
  assert.match(source, /else void this\.refresh\(event\.document\)/);
});

await test('diagnostics controller captures unsaved bytes before debounce and discards stale or closed-editor work', async () => {
  const fs = await import('node:fs/promises');
  const source = await fs.readFile(path.resolve(HERE, '..', 'src', 'diagnostics.ts'), 'utf8');
  assert.match(source, /onDidOpenTextDocument/);
  assert.match(source, /onDidChangeTextDocument/);
  assert.match(source, /onDidSaveTextDocument/);
  assert.match(source, /onDidCloseTextDocument/);
  assert.match(source, /CHANGE_DEBOUNCE_MS = 250/);
  assert.match(source, /projectEditorAssistanceText/);
  assert.match(source, /prepareHostCoreRuntime/);
  assert.match(source, /prepareDiagnosticsRuntime/);
  assert.match(source, /resolveVersionBearingPermalinks/);
  assert.match(source, /referenceResolutions/);
  assert.match(source, /requestFor\(document, generation, 'in-memory', document\.getText\(\)\)/);
  assert.match(source, /document\.version === request\.version/);
  assert.ok((source.match(/this\.liveDocument\(request\)/g) || []).length >= 4);
  assert.doesNotMatch(source, /Save the artifact to run exact shared Tiinex validation/);
});

await test('native Quick Fixes include deterministic shared-Core actions qualified with explicit host resolution evidence', async () => {
  const fs = await import('node:fs/promises');
  const source = await fs.readFile(path.resolve(HERE, '..', 'src', 'diagnostics.ts'), 'utf8');
  const quickFix = source.slice(source.indexOf('private async codeActions('));
  assert.match(quickFix, /entry\.kind === 'replace-document' && String\(entry\.qualification \|\| ''\)\.startsWith\('deterministic-shared-core'\)/);
  assert.doesNotMatch(quickFix, /qualification === 'deterministic-shared-core'/);
  const locate = source.slice(source.indexOf('async locateParent('), source.indexOf('private async codeActions('));
  assert.match(locate, /a\.id === 'relocate-selected-parent-and-self-seal' && a\.kind === 'replace-document' && a\.qualification === 'deterministic-shared-core'/);
  assert.match(locate, /action\.id === 'refresh-descendant-integrity' && action\.kind === 'replace-record-set' &&\s*action\.qualification === 'deterministic-shared-core'/);
  assert.match(locate, /choice === 'Repair descendants'/);
});

await test('native Quick Fixes are a thin projection of shared-Core diagnostics, ranges and replacement bytes', async () => {
  const fs = await import('node:fs/promises');
  const source = await fs.readFile(path.resolve(HERE, '..', 'src', 'diagnostics.ts'), 'utf8');
  assert.match(source, /projectedDiagnosticRange/);
  assert.match(source, /item\.sourceRange/);
  assert.doesNotMatch(source, /workspaceCompatibilityRepair/);
  assert.doesNotMatch(source, /normalizeWorkspaceSchemaReference/);
  assert.doesNotMatch(source, /sealWorkspaceWithInstalledCore/);
  assert.match(source, /item\.diagnosticCodes/);
  assert.match(source, /action\.diagnostics = matchingDiagnostics/);
  assert.match(source, /Document bytes changed after Tiinex qualification/);
  assert.match(source, /item\.replacementMarkdown/);
  assert.match(source, /deterministic-anchor/);
  assert.ok(source.includes("pattern: '**/*.md'"));
  assert.ok(source.includes("pattern: '**/*.markdown'"));
  assert.match(source, /await this\.refresh\(document\)/);
  assert.match(source, /projectedActions\.some/);
});


await test('linked Tiinex checkout binds directly to sibling Core while VSIX packaging rewrites only packaged dependency receipts', async () => {
  const fs = await import('node:fs/promises');
  const binding = await fs.readFile(path.resolve(HERE, '..', 'src', 'host', 'corePackageBinding.ts'), 'utf8');
  const packager = await fs.readFile(path.resolve(HERE, '..', 'scripts', 'package-vsix.mjs'), 'utf8');
  assert.match(binding, /bindingMode: 'sibling-source'/);
  assert.match(binding, /realpath\(extensionPath\)/);
  assert.match(binding, /path\.resolve\(checkoutRoot, '\.\.', 'core'\)/);
  assert.match(binding, /path\.join\(root, 'tools', 'tiinex-portable\.mjs'\)/);
  assert.match(packager, /binding\.bindingMode === 'sibling-source'/);
  assert.match(packager, /packagedManifest\.dependencies/);
  assert.match(packager, /packagedLock\.packages\[`node_modules\/\$\{CORE_NAME\}`\]/);
});

await test('pointerless package builder projects exact workspace-carrier args without route semantics', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-vscode-pointerless-test-'));
  try {
    const projectedFilename = 'tiinex-vscode-001-6-2-1-2-1-1-1-1-1-1-1-1-1-1.handoff-package.zip';
    const args = await workspaceCarrierArgs([
      { workspaceId: 'vscode', root: '/repo-vscode', workspaceTargetPath: 'extensions/tiinex' },
      { workspaceId: 'site', root: '/repo-site', workspaceTargetPath: '.' }
    ], scratch, projectedFilename);
    assert.deepEqual(args.slice(0, 5), ['/repo-site', '--carrier-mode', 'workspace', '--workspace-id', 'site']);
    assert.equal(args.includes('--handoff'), false);
    assert.equal(args.includes('--route'), false);
    assert.equal(args[args.indexOf('--tooling-bootstrap') + 1], 'embedded');
    assert.equal(args[args.indexOf('--projected-filename') + 1], projectedFilename);
    const descriptor = JSON.parse(await fs.readFile(args[args.indexOf('--workspace-roots') + 1], 'utf8'));
    assert.deepEqual(descriptor, { workspaces: [{ id: 'vscode', root: '/repo-vscode' }] });
    const targets = JSON.parse(await fs.readFile(args[args.indexOf('--workspace-targets') + 1], 'utf8'));
    assert.deepEqual(targets, [{ workspaceId: 'vscode', path: 'extensions/tiinex' }]);
  } finally { await fs.rm(scratch, { recursive: true, force: true }); }
});

await test('pointerless Workspace carrier args preserve Parent continuity while independently requesting a Major bump', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-vscode-parent-major-test-'));
  try {
    const args = await workspaceCarrierArgs([
      { workspaceId: 'business', root: '/repo-business', workspaceTargetPath: '.topics/.workspaces/tiinex-business.workspace.md' },
      { workspaceId: 'core', root: '/repo-core', workspaceTargetPath: '.topics/.workspaces/tiinex-core.workspace.md' }
    ], scratch, 'tiinex-core-vscode-008.handoff-package.zip', '/out/tiinex-core-vscode-007-1.handoff-package.zip', 'Major checkpoint', 'tiinex-core-vscode', ['tiinex-core-vscode-007.handoff-package.zip']);
    assert.equal(args.includes('--package-parent'), true);
    assert.equal(args.includes('--package-major'), true);
    assert.equal(args.includes('--major-reason'), true);
    assert.equal(args.includes('--carrier-prefix'), true);
    assert.equal(args.includes('--carrier-existing-filenames'), true);
    assert.equal(args.includes('--new-root'), false);
  } finally { await fs.rm(scratch, { recursive: true, force: true }); }
});


await test('host manufacture progression matrix gives routed and pointerless paths the same Parent/Major frontier facts while Core owns allocation', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-host-manufacture-contract-'));
  try {
    const variants = [
      { name: 'pointerless', prefixPolicy: 'major-only', rootPolicy: 'explicit-new-root' },
      { name: 'routed', prefixPolicy: 'always', rootPolicy: 'implicit-root' }
    ];
    const cases = [
      { name: 'root', parent: '', major: '' },
      { name: 'child', parent: '/out/tiinex-018.handoff-package.zip', major: '' },
      { name: 'root-major', parent: '', major: 'Stable checkpoint' },
      { name: 'parent-major', parent: '/out/tiinex-018.handoff-package.zip', major: 'Stable checkpoint' }
    ];
    for (const variant of variants) {
      for (const item of cases) {
        const caseScratch = path.join(scratch, `${variant.name}-${item.name}`);
        await fs.mkdir(caseScratch, { recursive: true });
        const args = await appendHostCarrierProgressionArgs(['root'], caseScratch, {
          packageParentPath: item.parent,
          packageMajorReason: item.major,
          carrierPrefix: 'tiinex',
          existingFilenames: ['tiinex-020.handoff-package.zip', 'tiinex-019.handoff-package.zip'],
          prefixPolicy: variant.prefixPolicy,
          rootPolicy: variant.rootPolicy
        });
        assert.equal(args.includes('--package-parent'), Boolean(item.parent), `${variant.name}/${item.name}: Parent fact`);
        assert.equal(args.includes('--package-major'), Boolean(item.major), `${variant.name}/${item.name}: Major selection`);
        assert.equal(args.includes('--carrier-existing-filenames'), Boolean(item.major), `${variant.name}/${item.name}: frontier facts`);
        assert.equal(args.includes('--new-root'), !item.parent && !item.major && variant.rootPolicy === 'explicit-new-root', `${variant.name}/${item.name}: root marker`);
        assert.equal(args.includes('--carrier-prefix'), Boolean(item.major) || variant.prefixPolicy === 'always', `${variant.name}/${item.name}: prefix observation`);
        if (item.major) {
          const namesPath = args[args.indexOf('--carrier-existing-filenames') + 1];
          assert.deepEqual(JSON.parse(await fs.readFile(namesPath, 'utf8')), {
            existingFilenames: ['tiinex-019.handoff-package.zip', 'tiinex-020.handoff-package.zip']
          });
        }
      }
    }
    await assert.rejects(() => appendHostCarrierProgressionArgs([], scratch, {
      packageMajorReason: 'Stable checkpoint', carrierPrefix: '', existingFilenames: [], prefixPolicy: 'major-only', rootPolicy: 'explicit-new-root'
    }), /package-major-prefix-required/);
  } finally { await fs.rm(scratch, { recursive: true, force: true }); }
});

await test('Guided Entry projects WHERE selection through the shared Core target argument', async () => {
  const runtime = { root: '/runtime', entrypoint: '/runtime/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => undefined };
  const fx = fakeRunner(() => ({ code: 0, stdout: JSON.stringify({ status: 'ready', targetEntryId: 'target-chatgpt-web', transportText: 'ok' }), stderr: '' }));
  const result = await projectWorkspaceCarrierEntry(runtime, '/carrier.zip', 'EXPLORE', '', null, [], '001-route.trace.md', 'target-chatgpt-web', fx.runner);
  assert.equal(result.targetEntryId, 'target-chatgpt-web');
  assert.deepEqual(fx.calls[0].args.slice(1), [
    'project-workspace-carrier-entry', '/carrier.zip',
    '--mode', 'EXPLORE',
    '--route', '001-route.trace.md',
    '--target-entry-id', 'target-chatgpt-web',
    '--compact'
  ]);
});

await test('Guided Entry projection wrapper preserves the pre-WHERE positional runner contract', async () => {
  const runtime = { root: '/runtime', entrypoint: '/runtime/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => undefined };
  const fx = fakeRunner(() => ({ code: 0, stdout: JSON.stringify({ status: 'ready', transportText: 'ok' }), stderr: '' }));
  const result = await projectWorkspaceCarrierEntry(runtime, '/carrier.zip', 'EXPLORE', '', null, [], '001-route.trace.md', fx.runner);
  assert.equal(result.status, 'ready');
  assert.deepEqual(fx.calls[0].args.slice(1), [
    'project-workspace-carrier-entry', '/carrier.zip',
    '--mode', 'EXPLORE',
    '--route', '001-route.trace.md',
    '--compact'
  ]);
});

await test('Guided Entry UI presents Core WHAT before Core WHERE without OpenAI hardcoding', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  const guided = tree.slice(tree.indexOf('private async guidedEntryTransportText'), tree.indexOf('private closeTransport', tree.indexOf('private async guidedEntryTransportText')));
  const what = guided.indexOf("title: 'Guided Entry · What'");
  const where = guided.indexOf("title: 'Guided Entry · Where (optional)'");
  const role = guided.indexOf("title: 'Guided Entry · Primary Role (optional)'");
  assert.ok(what >= 0 && where > what && role > where, 'WHAT → WHERE → Role order must remain explicit');
  assert.match(guided, /const targetProjection = await projectWorkspaceCarrierEntry/);
  assert.match(guided, /const targetOptions = targetProjection\.targetOptions \|\| \[\]/);
  assert.match(guided, /projectWorkspaceCarrierEntry\(runtime, item\.packagePath, modeSelection\.mode, customInstruction, primaryInput, participantInputs, '', targetEntryId, undefined, item\.routes\.length > 0\)/);
  assert.match(guided, /projectTransportCompletion\(runtime, item\.packagePath, \{\s*independentEntry: item\.routes\.length > 0, entryId: modeSelection\.mode, targetEntryId, customInstruction,/);
  assert.match(guided, /No environment-specific Target Entry/);
  assert.doesNotMatch(guided, /ChatGPT Web|OpenAI/);
});

await test('Guided Entry asks for explicit operator participation and preserves it through both Core projections', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  const guided = tree.slice(tree.indexOf('private async guidedEntryTransportText'), tree.indexOf('private closeTransport', tree.indexOf('private async guidedEntryTransportText')));
  assert.match(guided, /Guided Entry · Chat operator participation/);
  assert.match(guided, /None — context only/);
  assert.match(guided, /operatorParticipant: Boolean\(operatorParticipantKey/);
  assert.match(guided, /const pinnedParticipants = participantInputs\.map/);
  assert.match(guided, /participants: qualifiedParticipantInputs/);
  assert.doesNotMatch(guided, /selectedParticipants\.length === 1.*operatorParticipant/);
});

await test('Guided Entry Role discovery reuses Core current-role authoring references and shared Workspace grouping', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  const bootstrap = await fs.readFile(path.join(root, 'src', 'tiinex', 'bootstrap.ts'), 'utf8');
  const git = await fs.readFile(path.join(root, 'src', 'host', 'git.ts'), 'utf8');
  assert.match(bootstrap, /projectWorkspaceSessionRoles/, 'legacy shared Core wrapper remains available for non-UI consumers');
  const guided = tree.slice(tree.indexOf('private async guidedEntryTransportText'), tree.indexOf('private closeTransport', tree.indexOf('private async guidedEntryTransportText')));
  assert.doesNotMatch(guided, /projectWorkspaceSessionRoles\(/, 'Guided Entry must not own a separate session-role discovery loop');
  assert.match(guided, /this\.qualifiedPartyCatalog\(runtime, \{[\s\S]*?carrierSources: \[\{ packagePath: item\.packagePath \}\]/);
  assert.match(guided, /groupPartyReferenceCandidates\(primaryCandidates, roleWorkspaces\)/);
  assert.match(guided, /groupPartyReferenceCandidates\(available, roleWorkspaces\)/);
  assert.doesNotMatch(guided, /candidate\.qualification === 'qualified-exact'/, 'Guided Entry must expose every Core-current Role leaf and let its own shared projection requalify material.');
  assert.match(guided, /reference: candidate\.reference/);
  assert.match(guided, /\{ label: 'None', description: 'No Session Role binding', candidate: null \}/);
  assert.match(git, /export async function qualifiedGitHubBlobReference/);
  assert.match(git, /'cat-file', '-e'/);
  assert.match(git, /'diff', '--quiet', '--', relative/);
  assert.match(git, /'diff', '--cached', '--quiet', '--', relative/);
});

await test('Attach Handoff participants reuse all Core-current Role leaves and package-local Workspace references before Core requalification', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  const builder = await fs.readFile(path.join(root, 'src', 'packageBuilder.ts'), 'utf8');
  const controller = await fs.readFile(path.join(root, 'src', 'vscode', 'outgoingParticipantController.ts'), 'utf8');
  const participant = tree.slice(tree.indexOf('private async coreQualifiedOutgoingParticipants'), tree.indexOf('private async projectOutgoingParticipants'));
  assert.match(builder, /workspace\?\.currentRoleEndpoints/);
  assert.match(builder, /workspace\?\.currentRoleAuthoringEndpoints/);
  assert.match(participant, /this\.outgoingPartyCatalog\(false,/);
  assert.match(participant, /catalog.roleCandidates.map/);
  assert.doesNotMatch(participant, /qualification === 'qualified-exact'/);
  assert.match(participant, /reference: item\.reference/);
  assert.match(controller, /Additional participants · current Roles/);
  assert.doesNotMatch(controller, /current exact Roles/);
});

await test('Transport keeps one native Open Folder reveal and uses green prepared indicators', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '..', 'src', 'operatorTrees.ts'), 'utf8');
  const reveal = tree.slice(tree.indexOf('private async revealTransportPackage'), tree.indexOf('private async guidedEntryTransport', tree.indexOf('private async revealTransportPackage')));
  assert.equal((reveal.match(/revealFileInNativeFolder/g) || []).length, 1);
  assert.doesNotMatch(reveal, /path\.dirname\(target\)/);
  assert.match(tree, /new vscode\.ThemeIcon\('pass-filled', new vscode\.ThemeColor\('testing\.iconPassed'\)\)/);
});

await test('Use Child Carrier Lineage restores the exact Parent continuation after a Major override', async () => {
  const fs = await import('node:fs/promises');
  const tree = await fs.readFile(path.resolve(HERE, '..', 'src', 'operatorTrees.ts'), 'utf8');
  const clear = tree.slice(tree.indexOf('private async clearOutgoingMajor'), tree.indexOf('private invalidateOutgoingDerivedState', tree.indexOf('private async clearOutgoingMajor')));
  assert.match(clear, /projectOutgoingTransportName\(parentPath, 'continuation'/);
  assert.match(clear, /packageParentDimension = String\(parentState\?\.orientation\?\.carrierLineage\?\.dimension/);
  assert.match(clear, /localMajorParent = false/);
});

await test('native package and authoring wrappers preserve exact shared CLI operation shapes', async () => {
  const runtime = { root: '/runtime', entrypoint: '/runtime/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => undefined };
  const fx = fakeRunner((key) => {
    if (key.includes('project-workspace-package-sources')) return { code: 0, stdout: JSON.stringify({ status: 'ready', candidates: [] }), stderr: '' };
    if (key.includes('project-workspace-session-roles')) return { code: 0, stdout: JSON.stringify({ status: 'ready', workspaceId: 'business', candidates: [{ label: 'Anchor', workspaceId: 'business', artifactPath: '.topics/roles/anchor.trace.md', qualification: 'session-role-material', currentLeaf: true }] }), stderr: '' };
    if (key.includes('project-handoff-endpoints')) return { code: 0, stdout: JSON.stringify({ status: 'ready', workspaceId: 'business', candidates: [{ id: 'business::.topics/roles/loom.role.trace.md', target: 'business::.topics/roles/loom.role.trace.md', reference: 'business::.topics/roles/loom.role.trace.md', kind: 'role', label: 'Loom', workspaceId: 'business', artifactPath: '.topics/roles/loom.role.trace.md', schemaId: 'tiinex.party.role.v1', qualification: 'qualified-exact' }] }), stderr: '' };
    if (key.includes('project-transition-neighborhood')) return { code: 0, stdout: JSON.stringify({ status: 'ready', candidates: [{ representationKey: 'fixture:topic-to-task', path: '.topics/processes/topic-to-task.trace.md', canonicalIdentifier: 'example.topic-to-task.v1', humanLabel: 'Topic to task', attachmentQualification: 'explicit-schema-companion', authoringProfile: { state: 'qualified', generationQualification: 'qualified', defaults: { Purpose: 'Fixture default' }, boundary: { explicitSelectionRequired: true, recommendation: 'not-projected', executionAuthorized: false } } }] }), stderr: '' };
    if (key.includes('project-transition-catalog')) return { code: 0, stdout: JSON.stringify({ status: 'ready', candidates: [{ path: '.topics/processes/create-task.trace.md', canonicalIdentifier: 'example.create-task.v1', humanLabel: 'Create task' }] }), stderr: '' };
    if (key.includes('create-local-draft')) return { code: 0, stdout: JSON.stringify({ status: 'created-local', draft: { markdown: '# sealed' }, findingSummary: { counts: { error: 0 } } }), stderr: '' };
    return undefined;
  });
  await projectWorkspacePackageSources(runtime, ['/repo-a', '/repo-b'], fx.runner);
  assert.deepEqual(fx.calls[0].args.slice(1), ['project-workspace-package-sources', '/repo-a', '/repo-b', '--compact']);
  const endpoints = await projectHandoffEndpoints(runtime, '/repo-business', 'business', fx.runner);
  const endpointArgs = fx.calls[1].args;
  assert.deepEqual(endpointArgs.slice(1), ['project-handoff-endpoints', '/repo-business', '--workspace-id', 'business', '--compact']);
  assert.equal(endpoints.candidates[0].reference, 'business::.topics/roles/loom.role.trace.md');
  const sessionRoles = await projectWorkspaceSessionRoles(runtime, '/repo-business', 'business', fx.runner);
  const sessionRoleArgs = fx.calls[2].args;
  assert.deepEqual(sessionRoleArgs.slice(1), ['project-workspace-session-roles', '/repo-business', '--workspace-id', 'business', '--compact']);
  assert.equal(sessionRoles.candidates[0].label, 'Anchor');
  const transitions = await projectTransitionCatalog(runtime, ['/repo-a', '/repo-b', '/repo-a'], 'tiinex.task.v1', '', fx.runner);
  assert.equal(transitions.candidates[0].canonicalIdentifier, 'example.create-task.v1');
  const transitionArgs = fx.calls[3].args;
  assert.deepEqual(transitionArgs.slice(1), ['project-transition-catalog', '/repo-a', '/repo-b', '--output-schema', 'tiinex.task.v1', '--compact']);
  const neighborhood = await projectTransitionNeighborhood(runtime, ['/repo-a', '/repo-b', '/repo-a'], 'tiinex.task.v1', 'tiinex.topic.v1', fx.runner);
  assert.equal(neighborhood.candidates[0].attachmentQualification, 'explicit-schema-companion');
  assert.equal(neighborhood.candidates[0].representationKey, 'fixture:topic-to-task');
  assert.equal(neighborhood.candidates[0].authoringProfile?.defaults?.Purpose, 'Fixture default');
  const neighborhoodArgs = fx.calls[4].args;
  assert.deepEqual(neighborhoodArgs.slice(1), ['project-transition-neighborhood', '/repo-a', '/repo-b', '--output-schema', 'tiinex.task.v1', '--input-schema', 'tiinex.topic.v1', '--compact']);
  await createArtifactDraft(runtime, 'tiinex.task.v1', '/repo-a', '.topics/root-task.trace.md', 'Root', { Summary: 'Root' }, null, 'create-artifact', fx.runner);
  const rootArgs = fx.calls[5].args;
  assert.equal(rootArgs[rootArgs.indexOf('--schema') + 1], 'tiinex.task.v1');
  assert.equal(rootArgs[rootArgs.indexOf('--transition') + 1], 'create-artifact');
  assert.equal(rootArgs.includes('--parent'), false);
  await createArtifactDraft(runtime, 'tiinex.task.v1', '/repo-a', '.topics/child-task.trace.md', 'Child', { Summary: 'Child' }, { path: 'parent' }, 'continue-from-record', fx.runner);
  const childArgs = fx.calls[6].args;
  assert.equal(childArgs[childArgs.indexOf('--schema') + 1], 'tiinex.task.v1');
  assert.equal(childArgs[childArgs.indexOf('--transition') + 1], 'continue-from-record');
  assert.equal(childArgs.includes('--parent'), true);
});


await test('multi-root package-source projection passes every opened root and Git fact to one shared-core call', async () => {
  const runtime = { root: '/runtime', entrypoint: '/runtime/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => undefined };
  const fx = fakeRunner(() => ({ code: 0, stdout: JSON.stringify({ status: 'ready', candidates: [] }), stderr: '' }));
  const facts = [
    { id: 'C:/repos/business', root: 'C:/repos/business', repository: 'git@github.com:Tiinex/business.git', branch: 'master', clean: true },
    { id: 'C:/repos/site', root: 'C:/repos/site', repository: 'git@github.com:Tiinex/site.git', branch: 'refactor', clean: true }
  ];
  await projectWorkspacePackageSources(runtime, ['C:/repos/business', 'C:/repos/site'], facts, fx.runner);
  const args = fx.calls[0].args;
  assert.deepEqual(args.slice(1, 4), ['project-workspace-package-sources', 'C:/repos/business', 'C:/repos/site']);
  const descriptorPath = args[args.indexOf('--repositories') + 1];
  const fs = await import('node:fs/promises');
  await assert.rejects(fs.access(descriptorPath));
});


await test('operator-context wrapper sends all roots plus explicit root and repository descriptors to shared Tooling', async () => {
  const runtime = { root: '/runtime', entrypoint: '/runtime/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => undefined };
  let rootsDescriptor = null;
  let repositoriesDescriptor = null;
  let descriptorDirectory = '';
  const fs = await import('node:fs/promises');
  const fx = fakeRunner(async (_key, _index, call) => {
    assert.equal(call.args[1], 'project-operator-context');
    assert.deepEqual(call.args.slice(2, 4), ['/repo-business', '/repo-site']);
    const rootsPath = call.args[call.args.indexOf('--workspace-roots') + 1];
    descriptorDirectory = path.dirname(rootsPath);
    rootsDescriptor = JSON.parse(await fs.readFile(rootsPath, 'utf8'));
    repositoriesDescriptor = JSON.parse(await fs.readFile(call.args[call.args.indexOf('--repositories') + 1], 'utf8'));
    return { code: 0, stdout: JSON.stringify({ status: 'ready', roots: [], workspaces: [], handoffLeaves: [], endpoints: [], findings: [] }), stderr: '' };
  });
  const repositories = [{ id: '/repo-business', root: '/repo-business', repository: 'git@github.com:Tiinex/business.git' }];
  await projectOperatorContext(runtime, ['/repo-business', '/repo-site'], repositories, fx.runner);
  assert.deepEqual(rootsDescriptor, { roots: [{ id: '/repo-business', root: '/repo-business' }, { id: '/repo-site', root: '/repo-site' }] });
  assert.deepEqual(repositoriesDescriptor, repositories);
  await assert.rejects(fs.access(descriptorDirectory));
});

await test('staged-validation wrapper carries only explicit staged paths and cleans its descriptor', async () => {
  const runtime = { root: '/runtime', entrypoint: '/runtime/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => undefined };
  const fs = await import('node:fs/promises');
  let descriptorPath = '';
  const fx = fakeRunner(async (_key, _index, call) => {
    assert.equal(call.args[1], 'project-staged-validation');
    assert.equal(call.args[2], '/repo');
    descriptorPath = call.args[call.args.indexOf('--staged') + 1];
    assert.deepEqual(JSON.parse(await fs.readFile(descriptorPath, 'utf8')), { stagedPaths: ['.topics/current.trace.md', 'README.md'] });
    return { code: 0, stdout: JSON.stringify({ status: 'ready', state: 'clean', stagedPaths: [], stagedTiinexPaths: [], ignoredStagedPaths: [], closurePaths: [], findings: [], blockingFindingCount: 0 }), stderr: '' };
  });
  await projectStagedValidation(runtime, '/repo', ['.topics/current.trace.md', 'README.md'], fx.runner);
  await assert.rejects(fs.access(path.dirname(descriptorPath)));
});

await test('staged-validation retries only Core-selected immutable Parent reads and keeps the returned gate authoritative', async () => {
  const runtime = { root: '/runtime', entrypoint: '/runtime/tiinex-portable.mjs', nodeExecutable: 'node', dispose: async () => undefined };
  const fs = await import('node:fs/promises');
  const target = 'https://github.com/Tiinex/business/blob/' + 'a'.repeat(40) + '/.topics/project.trace.md';
  const read = { target, repository: 'Tiinex/business', commit: 'a'.repeat(40), path: '.topics/project.trace.md', markdown: '# Continuity Context\n', sha256: 'b'.repeat(64) };
  const requested = [];
  let dir = '';
  const fx = fakeRunner(async (_key, index, call) => {
    const staged = call.args[call.args.indexOf('--staged') + 1];
    dir = path.dirname(staged);
    assert.deepEqual(JSON.parse(await fs.readFile(staged, 'utf8')), {stagedPaths: ['.topics/current.trace.md']});
    const retry = call.args.includes('--parent-repository-reads');
    if (retry) assert.deepEqual(JSON.parse(await fs.readFile(call.args[call.args.indexOf('--parent-repository-reads') + 1], 'utf8')), [read]);
    return {code: 1, stdout: JSON.stringify({status:'blocked',state:'blocked',blockingFindingCount:1,parentRepositoryTargets:[target,target],findings:[]}), stderr:''};
  });
  const result = await projectStagedValidation(runtime, '/repo', ['.topics/current.trace.md'], fx.runner, async url => {requested.push(url);return read;});
  assert.deepEqual(requested,[target]);
  assert.equal(fx.calls.length,2);
  assert.equal(result.state,'blocked'); // the host cannot promote a read to acceptance
  await assert.rejects(fs.access(dir));
});

await test('staged path discovery is exact, null-delimited, and slash-normalized before shared validation', async () => {
  const fx = fakeRunner({ 'git diff --cached --name-only --diff-filter=ACMR -z': { code: 0, stdout: '.topics\\a.trace.md\0README.md\0', stderr: '' } });
  assert.deepEqual(await listStagedPaths('/repo', fx.runner), ['.topics/a.trace.md', 'README.md']);
  assert.deepEqual(fx.calls[0].args, ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z']);
});

await test('Receive dirty-worktree helpers stash, discard, commit, and stage without touching ignored files through git clean -x', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-receive-dirty-'));
  await fs.mkdir(path.join(tmp, 'tools'), { recursive: true });
  const helper = path.join(tmp, 'tools', 'tiinex-commit-message.mjs');
  await fs.writeFile(helper, '// fixture');
  const sha = 'c'.repeat(40);
  try {
    let dirty = true;
    const stashFx = fakeRunner((key) => {
      if (key === 'git rev-parse --show-toplevel') return { code: 0, stdout: tmp + '\n', stderr: '' };
      if (key === 'git config --get remote.origin.url') return { code: 0, stdout: 'git@github.com:Tiinex/core.git\n', stderr: '' };
      if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'refactor\n', stderr: '' };
      if (key.startsWith('git status --porcelain')) return { code: 0, stdout: dirty ? ' M src/a.ts\0?? note.txt\0' : '', stderr: '' };
      if (key.startsWith('git stash push ')) { dirty = false; return { code: 0, stdout: 'Saved\n', stderr: '' }; }
      return { code: 0, stdout: '', stderr: '' };
    });
    await stashWorkingTree(tmp, stashFx.runner);
    assert.ok(stashFx.calls.some((call) => call.args[0] === 'stash' && call.args.includes('--include-untracked')));

    dirty = true;
    const discardFx = fakeRunner((key) => {
      if (key === 'git rev-parse --show-toplevel') return { code: 0, stdout: tmp + '\n', stderr: '' };
      if (key === 'git config --get remote.origin.url') return { code: 0, stdout: 'git@github.com:Tiinex/core.git\n', stderr: '' };
      if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'refactor\n', stderr: '' };
      if (key.startsWith('git status --porcelain')) return { code: 0, stdout: dirty ? ' M src/a.ts\0' : '', stderr: '' };
      if (key === 'git clean -fd') { dirty = false; return { code: 0, stdout: '', stderr: '' }; }
      return { code: 0, stdout: '', stderr: '' };
    });
    await discardWorkingTree(tmp, discardFx.runner);
    assert.ok(discardFx.calls.some((call) => call.args.join(' ') === 'clean -fd'));
    assert.equal(discardFx.calls.some((call) => call.args.includes('-x')), false);

    dirty = true;
    const commitFx = fakeRunner((key) => {
      if (key === 'git rev-parse --show-toplevel') return { code: 0, stdout: tmp + '\n', stderr: '' };
      if (key === 'git config --get remote.origin.url') return { code: 0, stdout: 'git@github.com:Tiinex/core.git\n', stderr: '' };
      if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'refactor\n', stderr: '' };
      if (key.startsWith('git status --porcelain')) return { code: 0, stdout: dirty ? ' M src/a.ts\0' : '', stderr: '' };
      if (key === 'git diff --cached --quiet') return { code: 1, stdout: '', stderr: '' };
      if (key.startsWith('node ' + helper)) return { code: 0, stdout: 'Tiinex: preserve local work\n', stderr: '' };
      if (key.startsWith('git commit -m ')) { dirty = false; return { code: 0, stdout: '', stderr: '' }; }
      if (key === 'git rev-parse HEAD') return { code: 0, stdout: sha + '\n', stderr: '' };
      return { code: 0, stdout: '', stderr: '' };
    });
    const committed = await commitWorkingTree(tmp, 'node', commitFx.runner);
    assert.equal(committed.commitSha, sha);

    const stageFx = fakeRunner((key) => key === 'git diff --cached --quiet' ? { code: 1, stdout: '', stderr: '' } : { code: 0, stdout: '', stderr: '' });
    assert.equal(await stageLandingChanges(tmp, [], stageFx.runner), true);
    assert.deepEqual(stageFx.calls.map((call) => call.args.join(' ')), ['add -A', 'diff --cached --quiet']);
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
});

await test('landing stage preserves pre-landing ignored files even when the incoming ignore rules stop ignoring them', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const { execFile } = await import('node:child_process');
  const { promisify } = await import('node:util');
  const run = promisify(execFile);
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-preserved-ignore-'));
  const git = async (...args) => (await run('git', args, { cwd: tmp })).stdout;
  try {
    await git('init', '-q');
    await git('config', 'user.name', 'Tiinex Test');
    await git('config', 'user.email', 'tiinex@example.invalid');
    await fs.writeFile(path.join(tmp, '.gitignore'), '.env\n', 'utf8');
    await fs.writeFile(path.join(tmp, 'tracked.txt'), 'before\n', 'utf8');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'baseline');
    await fs.writeFile(path.join(tmp, '.env'), 'SECRET=preserve-me\n', 'utf8');
    await fs.writeFile(path.join(tmp, '.gitignore'), '# incoming snapshot no longer ignores .env\n', 'utf8');
    await fs.writeFile(path.join(tmp, 'tracked.txt'), 'after\n', 'utf8');

    assert.equal(await stageLandingChanges(tmp, ['.env']), true);
    const staged = (await git('diff', '--cached', '--name-only')).trim().split(/\r?\n/).filter(Boolean).sort();
    assert.deepEqual(staged, ['.gitignore', 'tracked.txt']);
    const status = await git('status', '--porcelain=v1', '--untracked-files=all');
    assert.match(status, /\?\? \.env/);
    assert.equal(await fs.readFile(path.join(tmp, '.env'), 'utf8'), 'SECRET=preserve-me\n');
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
});

await test('Stage=no can unstage a successful Git-native Incoming merge without absorbing preserved human dirt', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const { execFile } = await import('node:child_process');
  const { promisify } = await import('node:util');
  const run = promisify(execFile);
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-incoming-unstaged-'));
  const git = async (...args) => (await run('git', args, { cwd: tmp })).stdout;
  try {
    await git('init', '-q');
    await git('config', 'user.name', 'Tiinex Test');
    await git('config', 'user.email', 'tiinex@example.invalid');
    await fs.writeFile(path.join(tmp, 'incoming.txt'), 'base\n', 'utf8');
    await fs.writeFile(path.join(tmp, 'human.txt'), 'base\n', 'utf8');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'base');
    const baseBranch = (await git('branch', '--show-current')).trim();

    await git('switch', '-q', '-c', 'incoming');
    await fs.writeFile(path.join(tmp, 'incoming.txt'), 'incoming\n', 'utf8');
    await fs.writeFile(path.join(tmp, 'added.txt'), 'incoming-added\n', 'utf8');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'incoming');
    const incomingSha = (await git('rev-parse', 'HEAD')).trim();

    await git('switch', '-q', baseBranch);
    await fs.writeFile(path.join(tmp, 'human.txt'), 'human-preserved\n', 'utf8');
    const stagedBefore = new Set(await listStagedMutationPaths(tmp));
    assert.equal(stagedBefore.size, 0);

    const merged = await mergeCommitNoCommit(tmp, incomingSha);
    assert.deepEqual(merged.conflicts, []);
    const newlyStaged = (await listStagedMutationPaths(tmp)).filter((item) => !stagedBefore.has(item));
    assert.deepEqual(newlyStaged, ['added.txt', 'incoming.txt']);
    await unstageLandingPaths(tmp, newlyStaged);

    assert.deepEqual(await listStagedMutationPaths(tmp), []);
    const status = await git('status', '--porcelain=v1', '--untracked-files=all');
    assert.match(status, / M human\.txt/);
    assert.match(status, / M incoming\.txt/);
    assert.match(status, /\?\? added\.txt/);
    await fs.access(path.join(tmp, '.git', 'MERGE_HEAD'));
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
});

await test('checkout-only payload eligibility requires a clean exact HEAD published to upstream', async () => {
  const sha = 'c'.repeat(40);
  const clean = fakeRunner((key) => {
    if (key === 'git rev-parse --show-toplevel') return { code: 0, stdout: '/repo\n', stderr: '' };
    if (key === 'git config --get remote.origin.url') return { code: 0, stdout: 'git@github.com:Tiinex/site.git\n', stderr: '' };
    if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'main\n', stderr: '' };
    if (key.startsWith('git status --porcelain')) return { code: 0, stdout: '', stderr: '' };
    if (key === 'git rev-parse --verify HEAD^{commit}') return { code: 0, stdout: `${sha}\n`, stderr: '' };
    if (key === 'git rev-parse --verify @{u}^{commit}') return { code: 0, stdout: `${sha}\n`, stderr: '' };
    return { code: 0, stdout: '', stderr: '' };
  });
  assert.deepEqual(await payloadCheckoutEligibility('/repo', clean.runner), { eligible: true, reason: 'qualified-exact-checkout', repository: 'git@github.com:Tiinex/site.git', ref: sha, branch: 'main' });

  const dirty = fakeRunner((key) => {
    if (key === 'git rev-parse --show-toplevel') return { code: 0, stdout: '/repo\n', stderr: '' };
    if (key === 'git config --get remote.origin.url') return { code: 0, stdout: 'git@github.com:Tiinex/site.git\n', stderr: '' };
    if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'main\n', stderr: '' };
    if (key.startsWith('git status --porcelain')) return { code: 0, stdout: ' M src/a.ts\0', stderr: '' };
    return { code: 0, stdout: '', stderr: '' };
  });
  assert.equal((await payloadCheckoutEligibility('/repo', dirty.runner)).reason, 'workspace-is-dirty');
  assert.equal(dirty.calls.some((call) => call.args.join(' ') === 'rev-parse --verify HEAD^{commit}'), false);
});

await test('Git safety helpers honor .gitignore for future paths and report dirty paths exactly once', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const { execFile } = await import('node:child_process');
  const { promisify } = await import('node:util');
  const run = promisify(execFile);
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-git-safety-'));
  const git = async (...args) => (await run('git', args, { cwd: tmp })).stdout;
  try {
    await git('init', '-q');
    await git('config', 'user.name', 'Tiinex Test');
    await git('config', 'user.email', 'tiinex@example.invalid');
    await fs.writeFile(path.join(tmp, '.gitignore'), 'ignored/\n*.secret\n', 'utf8');
    await fs.writeFile(path.join(tmp, 'tracked.txt'), 'base\n', 'utf8');
    await fs.writeFile(path.join(tmp, 'staged.txt'), 'base\n', 'utf8');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'baseline');

    assert.deepEqual(await checkIgnoredPaths(tmp, ['ignored/future.txt', 'future.secret', 'visible.txt']), ['future.secret', 'ignored/future.txt']);

    await fs.writeFile(path.join(tmp, 'tracked.txt'), 'working\n', 'utf8');
    await fs.writeFile(path.join(tmp, 'staged.txt'), 'staged\n', 'utf8');
    await git('add', 'staged.txt');
    await fs.writeFile(path.join(tmp, 'new.txt'), 'untracked\n', 'utf8');
    assert.deepEqual(await dirtyWorkingTreePaths(tmp), ['new.txt', 'staged.txt', 'tracked.txt']);
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
});

await test('Git-native Incoming merge leaves real unmerged index entries for VS Code Merge Editor', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const { execFile } = await import('node:child_process');
  const { promisify } = await import('node:util');
  const run = promisify(execFile);
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-git-conflict-'));
  const git = async (...args) => (await run('git', args, { cwd: tmp })).stdout;
  try {
    await git('init', '-q');
    await git('config', 'user.name', 'Tiinex Test');
    await git('config', 'user.email', 'tiinex@example.invalid');
    await fs.writeFile(path.join(tmp, 'conflict.txt'), 'base\n', 'utf8');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'base');
    const baseBranch = (await git('branch', '--show-current')).trim();

    await git('switch', '-q', '-c', 'incoming');
    await fs.writeFile(path.join(tmp, 'conflict.txt'), 'incoming\n', 'utf8');
    await git('commit', '-qam', 'incoming');
    const incomingSha = (await git('rev-parse', 'HEAD')).trim();

    await git('switch', '-q', baseBranch);
    await fs.writeFile(path.join(tmp, 'conflict.txt'), 'local\n', 'utf8');
    await git('commit', '-qam', 'local');

    const result = await mergeCommitNoCommit(tmp, incomingSha);
    assert.deepEqual(result.conflicts, ['conflict.txt']);
    assert.equal(result.alreadyUpToDate, false);
    await fs.access(path.join(tmp, '.git', 'MERGE_HEAD'));
    const unresolved = (await git('diff', '--name-only', '--diff-filter=U')).trim().split(/\r?\n/).filter(Boolean);
    assert.deepEqual(unresolved, ['conflict.txt']);
    await git('merge', '--abort');
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
});

await test('branch preflight rejects dirty worktrees before branch mutation', async () => {
  const fx = fakeRunner((key) => {
    if (key === 'git rev-parse --show-toplevel') return { code: 0, stdout: '/repo\n', stderr: '' };
    if (key === 'git config --get remote.origin.url') return { code: 0, stdout: 'git@github.com:Tiinex/site.git\n', stderr: '' };
    if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'main\n', stderr: '' };
    if (key.startsWith('git status --porcelain')) return { code: 0, stdout: ' M source.ts\0', stderr: '' };
    return { code: 0, stdout: '', stderr: '' };
  });
  await rejectsCode(() => preflightExistingLocalBranch('/repo', 'refactor', fx.runner), 'tiinex.git.branch-switch-dirty-worktree');
  assert.equal(fx.calls.some((call) => call.args[0] === 'switch'), false);
});

await test('landing commit uses a trusted supplied message and exact push rejects unrelated ahead commits', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-landing-commit-'));
  const sha = 'a'.repeat(40);
  const fx = fakeRunner((key) => {
    if (key === 'git rev-parse --show-toplevel') return { code: 0, stdout: tmp + '\n', stderr: '' };
    if (key === 'git config --get remote.origin.url') return { code: 0, stdout: 'git@github.com:Tiinex/site.git\n', stderr: '' };
    if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'refactor\n', stderr: '' };
    if (key.startsWith('git status --porcelain')) return { code: 0, stdout: ' M src/a.ts\0', stderr: '' };
    if (key === 'git rev-parse --abbrev-ref --symbolic-full-name @{u}') return { code: 0, stdout: 'origin/refactor\n', stderr: '' };
    if (key === 'git rev-list --count @{u}..HEAD') return { code: 0, stdout: '0\n', stderr: '' };
    if (key === 'git rev-list --count HEAD..@{u}') return { code: 0, stdout: '0\n', stderr: '' };
    if (key === 'git diff --cached --quiet') return { code: 1, stdout: '', stderr: '' };
    if (key === 'git rev-parse HEAD') return { code: 0, stdout: sha + '\n', stderr: '' };
    return { code: 0, stdout: '', stderr: '' };
  });
  try {
    const commit = await stageLandingCommit(tmp, 'Tiinex Receive: site', [], fx.runner);
    assert.equal(commit.commitSha, sha);
    assert.equal(commit.message, 'Tiinex Receive: site');
    assert.equal(fx.calls.some((call) => call.command === 'node'), false);
    const pushFx = fakeRunner((key) => {
      if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'refactor\n', stderr: '' };
      if (key === 'git rev-parse --abbrev-ref --symbolic-full-name @{u}') return { code: 0, stdout: 'origin/refactor\n', stderr: '' };
      if (key === 'git rev-parse HEAD') return { code: 0, stdout: sha + '\n', stderr: '' };
      if (key === 'git rev-list --count @{u}..HEAD') return { code: 0, stdout: '2\n', stderr: '' };
      if (key === 'git rev-list --count HEAD..@{u}') return { code: 0, stdout: '0\n', stderr: '' };
      return { code: 0, stdout: '', stderr: '' };
    });
    await rejectsCode(() => pushExactLandingCommit(tmp, commit, pushFx.runner), 'tiinex.git.push-unrelated-ahead:2:0');
    assert.equal(pushFx.calls.some((call) => call.args[0] === 'push'), false);
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
});

await test('commit message delegates to repository helper instead of reimplementing derivation', async () => {
  const root = path.resolve(HERE, '..');
  const helper = path.join(root, 'tools', 'tiinex-commit-message.mjs');
  const { runner, calls } = fakeRunner((key) => key.includes(helper) ? { code: 0, stdout: 'Tiinex: qualified message\n', stderr: '' } : undefined);
  // The real helper is not present in this extension repo, so point at a temporary repository-like path containing one.
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-commit-test-'));
  await fs.mkdir(path.join(tmp, 'tools'), { recursive: true });
  await fs.writeFile(path.join(tmp, 'tools', 'tiinex-commit-message.mjs'), '// fixture');
  const actualHelper = path.join(tmp, 'tools', 'tiinex-commit-message.mjs');
  const fx = fakeRunner((key) => key.includes(actualHelper) ? { code: 0, stdout: 'Tiinex: qualified message\n', stderr: '' } : undefined);
  try {
    assert.equal(await generateTiinexCommitMessage(tmp, 'node', fx.runner), 'Tiinex: qualified message');
    assert.deepEqual(fx.calls[0].args, [actualHelper]);
    assert.equal(fx.calls[0].env?.ELECTRON_RUN_AS_NODE, '1');
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
  assert.equal(calls.length, 0);
});

await test('Stage Commit Push fails closed on detached HEAD', async () => {
  const fx = fakeRunner({ 'git symbolic-ref --quiet --short HEAD': { code: 1, stdout: '', stderr: '' } });
  await rejectsCode(() => stageCommitPush('/repo', 'node', fx.runner), 'tiinex.git.detached-head');
  assert.equal(fx.calls.length, 1);
});

await test('Stage Commit Push fails closed when upstream is missing', async () => {
  const fx = fakeRunner({
    'git symbolic-ref --quiet --short HEAD': { code: 0, stdout: 'main\n', stderr: '' },
    'git rev-parse --abbrev-ref --symbolic-full-name @{u}': { code: 1, stdout: '', stderr: '' }
  });
  await rejectsCode(() => stageCommitPush('/repo', 'node', fx.runner), 'tiinex.git.missing-upstream');
  assert.equal(fx.calls.length, 2);
});

await test('Stage Commit Push fails closed when staging yields no changes', async () => {
  const fx = fakeRunner({
    'git symbolic-ref --quiet --short HEAD': { code: 0, stdout: 'main\n', stderr: '' },
    'git rev-parse --abbrev-ref --symbolic-full-name @{u}': { code: 0, stdout: 'origin/main\n', stderr: '' },
    'git add -A': { code: 0, stdout: '', stderr: '' },
    'git diff --cached --quiet': { code: 0, stdout: '', stderr: '' }
  });
  await rejectsCode(() => stageCommitPush('/repo', 'node', fx.runner), 'tiinex.git.no-staged-changes');
  assert.equal(fx.calls.some((call) => call.args[0] === 'push'), false);
});


await test('Stage Commit Push validates the staged Tiinex path set before commit-message derivation or commit', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-staged-gate-test-'));
  await fs.mkdir(path.join(tmp, 'tools'), { recursive: true });
  const helper = path.join(tmp, 'tools', 'tiinex-commit-message.mjs');
  await fs.writeFile(helper, '// fixture');
  const fx = fakeRunner((key) => {
    if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'main\n', stderr: '' };
    if (key === 'git rev-parse --abbrev-ref --symbolic-full-name @{u}') return { code: 0, stdout: 'origin/main\n', stderr: '' };
    if (key === 'git diff --cached --quiet') return { code: 1, stdout: '', stderr: '' };
    if (key === 'git diff --cached --name-only --diff-filter=ACMR -z') return { code: 0, stdout: '.topics/current.trace.md\0notes.txt\0', stderr: '' };
    if (key.startsWith('node ' + helper)) return { code: 0, stdout: 'Tiinex: gated\n', stderr: '' };
    if (key === 'git rev-parse HEAD') return { code: 0, stdout: 'b'.repeat(40) + '\n', stderr: '' };
    return { code: 0, stdout: '', stderr: '' };
  });
  const order = [];
  try {
    await stageCommitPush(tmp, 'node', fx.runner, async (paths) => { order.push('validate'); assert.deepEqual(paths, ['.topics/current.trace.md', 'notes.txt']); });
    const commands = fx.calls.map((call) => `${call.command} ${call.args.join(' ')}`);
    assert.equal(order[0], 'validate');
    assert(commands.indexOf('git diff --cached --name-only --diff-filter=ACMR -z') < commands.findIndex((item) => item.startsWith('node ')));
    assert(commands.findIndex((item) => item.startsWith('node ')) < commands.findIndex((item) => item.startsWith('git commit -m ')));
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
});

await test('Stage Commit Push uses helper after staging and pushes only after successful commit', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-push-test-'));
  await fs.mkdir(path.join(tmp, 'tools'), { recursive: true });
  const helper = path.join(tmp, 'tools', 'tiinex-commit-message.mjs');
  await fs.writeFile(helper, '// fixture');
  const fx = fakeRunner((key) => {
    if (key === 'git symbolic-ref --quiet --short HEAD') return { code: 0, stdout: 'main\n', stderr: '' };
    if (key === 'git rev-parse --abbrev-ref --symbolic-full-name @{u}') return { code: 0, stdout: 'origin/main\n', stderr: '' };
    if (key === 'git diff --cached --quiet') return { code: 1, stdout: '', stderr: '' };
    if (key.startsWith('node ' + helper)) return { code: 0, stdout: 'Tiinex: one\n\nBody', stderr: '' };
    return { code: 0, stdout: '', stderr: '' };
  });
  try {
    const result = await stageCommitPush(tmp, 'node', fx.runner);
    assert.equal(result.branch, 'main');
    assert.equal(result.upstream, 'origin/main');
    assert.equal(result.message, 'Tiinex: one\n\nBody');
    const commands = fx.calls.map((call) => `${call.command} ${call.args.join(' ')}`);
    assert(commands.indexOf('git add -A') < commands.findIndex((item) => item.startsWith('node ')));
    assert(commands.findIndex((item) => item.startsWith('git commit -m ')) < commands.indexOf('git push'));
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
});


await test('Candidate 018 keeps lineage as artifact membership and normalizes native VS Code UX affordances', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  const packageBuilder = await fs.readFile(path.join(root, 'src', 'packageBuilder.ts'), 'utf8');
  const commands = new Map((manifest.contributes?.commands || []).map((item) => [item.command, item]));
  assert.equal(commands.get('tiinex.outgoing.excludeRoute')?.icon, '$(circle-slash)');
  assert.equal(commands.get('tiinex.outgoing.detachHandoff')?.icon, '$(debug-disconnect)');
  assert.equal((manifest.contributes?.commands || []).some((item) => item.icon === '$(unlink)'), false);
  const vscode195CodiconsUsedByTiinex = new Set([
    'account', 'add', 'arrow-down', 'arrow-right', 'arrow-swap', 'arrow-up', 'check', 'circle-slash', 'clear-all', 'close', 'cloud', 'cloud-download',
    'comment', 'copy', 'debug-disconnect', 'diff', 'file-zip', 'folder-opened', 'git-merge', 'git-pull-request-create',
    'discard', 'link', 'list-selection', 'list-tree', 'new-file', 'package', 'paperclip', 'preview', 'references', 'refresh', 'replace-all',
    'robot', 'root-folder-opened', 'save', 'send', 'settings', 'target', 'tools', 'trash'
  ]);
  assert.equal(commands.get('tiinex.agent.previewRoleSync')?.icon, '$(robot)');
  const contributedCodicons = (manifest.contributes?.commands || [])
    .map((item) => typeof item.icon === 'string' && /^\$\(([^)]+)\)$/.exec(item.icon)?.[1])
    .filter(Boolean);
  assert.deepEqual([...new Set(contributedCodicons)].sort(), [...vscode195CodiconsUsedByTiinex].sort());

  const changedSourcePrompt = tree.slice(tree.indexOf('Changing Workspace source will remove'), tree.indexOf('const previousBySourceKey'));
  assert.match(changedSourcePrompt, /'Continue'/);
  assert.doesNotMatch(changedSourcePrompt, /'Cancel'/);

  const projection = tree.slice(tree.indexOf("if (section === 'outgoing' && node.data.kind === 'draft'"), tree.indexOf("if (node.data.kind === 'directory'", tree.indexOf("if (section === 'outgoing' && node.data.kind === 'draft'")));
  assert.match(projection, /projectedOutgoingRoutePointerNodes\(\{ draft: tracked \}\)/);
  const helper = tree.slice(tree.indexOf('function projectedOutgoingRoutePointerNodes'), tree.indexOf('function projectedPendingSemanticNode'));
  assert.doesNotMatch(helper, /fullLineage|TreeLineageMode|lineage/);
  assert.match(helper, /Participant Role pointer/);
  assert.match(helper, /\[\['From Reference', 'From'\], \['To Reference', 'To'\]\]/);
  assert.match(helper, /`\$\{party\} endpoint reference`/);
  assert.match(helper, /Handoff pointer/);
  assert.match(tree, /collapsible: vscode\.TreeItemCollapsibleState\.Collapsed,\n\s+draftId: item\.id, workspaceId/);

  assert.match(tree, /revealFileInNativeFolder\(target\)/);
  assert.match(packageBuilder, /action === 'Open Folder'[\s\S]*revealFileInNativeFolder\(target\)/);
});

await test('Marketplace surface is release-auditable without embedding a legacy publishing credential path', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  const readme = await fs.readFile(path.join(root, 'README.md'), 'utf8');
  const changelog = await fs.readFile(path.join(root, 'CHANGELOG.md'), 'utf8');
  const support = await fs.readFile(path.join(root, 'SUPPORT.md'), 'utf8');
  const releaseDoc = await fs.readFile(path.join(root, 'docs', 'MARKETPLACE-RELEASE.md'), 'utf8');
  const vscodeignore = await fs.readFile(path.join(root, '.vscodeignore'), 'utf8');
  const gitignore = await fs.readFile(path.join(root, '.gitignore'), 'utf8');
  const releaseCheck = await fs.readFile(path.join(root, 'scripts', 'release-check.mjs'), 'utf8');

  assert.equal(manifest.publisher, 'tiinex');
  assert.equal(manifest.license, 'Apache-2.0');
  assert.match(manifest.repository?.url || '', /github\.com\/Tiinex\/extension-vscode/);
  assert.equal(manifest.homepage, 'https://github.com/Tiinex/extension-vscode');
  assert.equal(manifest.bugs?.url, 'https://github.com/Tiinex/extension-vscode/issues');
  assert.ok(Array.isArray(manifest.keywords) && manifest.keywords.includes('handoff') && manifest.keywords.includes('tiinex'));
  assert.equal(manifest.pricing, 'Free');
  assert.equal(manifest.icon, 'media/tiinex-marketplace.png');
  assert.equal(manifest.galleryBanner?.color, '#123a52');
  assert.equal(manifest.galleryBanner?.theme, 'dark');
  assert.equal(manifest.capabilities?.untrustedWorkspaces?.supported, false);
  assert.equal(manifest.capabilities?.virtualWorkspaces?.supported, false);
  assert.equal(manifest.scripts['release:audit'], 'node scripts/release-check.mjs');
  assert.equal(manifest.scripts['vscode:prepublish'], 'npm run release:audit && npm run vsix:release');
  assert.match(manifest.scripts['release:check'], /npm run vsix:release/);
  assert.ok(vscodeignore.split(/\r?\n/).includes('dist/*.vsix'));
  assert.match(manifest.scripts['release:check'], /node scripts\/release-validation\.mjs/);
  const releaseValidation = await fs.readFile(path.join(root, 'scripts', 'release-validation.mjs'), 'utf8');
  assert.match(releaseValidation, /npm\(\['run','validate'\]\)/);
  assert.match(releaseValidation, /env\.TIINEX_RELEASE_CHECK='1'/);
  assert.match(readme, /Search for \*\*Tiinex\*\*/);
  assert.match(readme, /Install the extension published by \*\*tiinex\*\*/);
  assert.match(readme, /Discovery → Incoming → Outgoing → Pack → Transport/);
  assert.match(readme, /Leaves vs Full Lineage/);
  assert.match(readme, /npm run release:check/);
  assert.match(changelog, /## Unreleased/);
  assert.match(support, /Tiinex VS Code issue tracker/);
  assert.match(releaseDoc, /Entra\/workload identity/);
  assert.match(releaseDoc, /official `vsce package`/);
  for (const pattern of ['src/**', 'test/**', 'scripts/**', '.topics/**', '.vscode/**', 'dist-audit/**']) assert.ok(vscodeignore.split(/\r?\n/).includes(pattern), pattern);
  assert.ok(gitignore.split(/\r?\n/).includes('dist-audit/'));
  assert.doesNotMatch(releaseCheck, /VSCE_PAT|Personal Access Token|PAT=/i);
  assert.match(releaseCheck, /at least 128x128/);
  assert.doesNotMatch(releaseCheck, /No Marketplace top-level PNG icon/);
});



await test('Workspace initialization delegates source identity and ignore semantics to shared Core', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const init = await fs.readFile(path.join(root, 'src', 'workspaceInitialization.ts'), 'utf8');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  const packageBuilder = await fs.readFile(path.join(root, 'src', 'packageBuilder.ts'), 'utf8');
  assert.doesNotMatch(init, /repositoryFact|portableRepositoryIdentity|workspaceIdFrom|titleFromRepository/);
  assert.match(init, /initializeWorkspaceDirectory/);
  assert.match(init, /prepareHostCoreRuntime/);
  assert.doesNotMatch(init, /prepareBundledRuntime/);
  assert.doesNotMatch(init, /repositoryFact|portableRepositoryIdentity|resolveLatestGitHubSchema|httpsGet|schema-material|schema-target/);
  assert.doesNotMatch(init, /'--repository'|'--ref'|'--workspace-id'|'--title'/);
  assert.match(init, /\['init-workspace', root, '--authors', 'local-user', '--compact'\]/);
  const initializeMethod = tree.slice(tree.indexOf('async initializeWorkspace'), tree.indexOf('private async parentArtifactForResource'));
  assert.doesNotMatch(initializeMethod, /repositoryRootForResource/);
  assert.match(initializeMethod, /selected\.isDirectory\(\) \? resource\.fsPath : path\.dirname\(resource\.fsPath\)/);
  assert.match(initializeMethod, /workspaceFolders \|\| \[\]/);
  assert.match(initializeMethod, /initializeWorkspaceDirectory\(this\.extensionPath, root, candidateRoots\)/);
  assert.doesNotMatch(packageBuilder, /ignoredPathsWithoutRepository|check-ignore|workspace-exclusions|repositoryRoots\(\)|repositoryFact\(/);
});

await test('Dependency-mode tasks switch the complete Tiinex dev composition without changing Build linked extension semantics', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const { spawnSync } = await import('node:child_process');
  const root = path.resolve(HERE, '..');
  const tasks = JSON.parse(await fs.readFile(path.join(root, '.vscode', 'tasks.json'), 'utf8')).tasks || [];
  const byLabel = new Map(tasks.map((item) => [item.label, item]));
  assert.deepEqual(byLabel.get('Tiinex: Build linked extension'), {
    label: 'Tiinex: Build linked extension',
    type: 'npm',
    script: 'dev:build',
    dependsOrder: 'sequence',
    dependsOn: ['Tiinex: npm install'],
    group: { kind: 'build', isDefault: true },
    problemMatcher: '$tsc',
    presentation: { reveal: 'always', panel: 'shared', clear: true, showReuseMessage: false }
  });
  assert.deepEqual(byLabel.get('Tiinex: Switch all to Local')?.args, ['scripts/core-mode.mjs', 'all-local']);
  assert.deepEqual(byLabel.get('Tiinex: Switch all to Latest')?.args, ['scripts/core-mode.mjs', 'all-latest']);

  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-dependency-mode-'));
  try {
    const extension = path.join(scratch, 'extension-vscode');
    const packageDir = async (name, manifest) => {
      const target = path.join(scratch, name);
      await fs.mkdir(target, { recursive: true });
      await fs.writeFile(path.join(target, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
      return target;
    };
    await packageDir('core', { name: '@tiinex/core', version: '1.0.0' });
    await packageDir('native', { name: '@tiinex/native', version: '1.0.0', tiinex: { contentSource: { registeredSurfaces: 'recursive', executableSchemaCompanions: true } } });
    await packageDir('interop-openai', { name: '@tiinex/interop-openai', version: '1.0.0', tiinex: { contentSource: { registeredSurfaces: 'recursive' } } });
    await fs.mkdir(path.join(extension, 'scripts'), { recursive: true });
    await fs.mkdir(path.join(extension, '.vscode'), { recursive: true });
    await fs.copyFile(path.join(root, 'scripts', 'core-mode.mjs'), path.join(extension, 'scripts', 'core-mode.mjs'));
    await fs.writeFile(path.join(extension, 'package.json'), `${JSON.stringify({ name: 'tiinex-vscode', version: '1.0.0', dependencies: { '@tiinex/core': '1.0.0' } }, null, 2)}\n`);
    const runMode = (mode) => spawnSync(process.execPath, ['scripts/core-mode.mjs', mode], {
      cwd: extension,
      encoding: 'utf8',
      env: { ...process.env, TIINEX_DEPENDENCY_MODE_DRY_RUN: '1' }
    });
    let run = runMode('all-local');
    assert.equal(run.status, 0, run.stderr || run.stdout);
    let state = JSON.parse(await fs.readFile(path.join(extension, '.vscode', 'link', 'dependency-mode.json'), 'utf8'));
    assert.equal(state.mode, 'all-local');
    assert.deepEqual(state.packages.map((item) => item.name), ['@tiinex/core']);
    assert.deepEqual(state.contentPackages.map((item) => item.name), ['@tiinex/interop-openai', '@tiinex/native']);
    assert.match(run.stdout, /file:\.\.\/core/);
    assert.match(run.stdout, /file:\.\.\/native/);
    assert.match(run.stdout, /file:\.\.\/interop-openai/);

    run = runMode('install');
    assert.equal(run.status, 0, run.stderr || run.stdout);
    assert.match(run.stdout, /dependency mode preserved: all-local/);

    run = runMode('all-latest');
    assert.equal(run.status, 0, run.stderr || run.stdout);
    state = JSON.parse(await fs.readFile(path.join(extension, '.vscode', 'link', 'dependency-mode.json'), 'utf8'));
    assert.equal(state.mode, 'all-latest');
    assert.deepEqual(state.contentPackages.map((item) => item.name), ['@tiinex/interop-openai', '@tiinex/native']);
    assert.match(run.stdout, /@tiinex\/core@latest/);
    assert.match(run.stdout, /@tiinex\/native@latest/);
    assert.match(run.stdout, /@tiinex\/interop-openai@latest/);
  } finally { await fs.rm(scratch, { recursive: true, force: true }); }
});

await test('Diagnostics shares the same host runtime composition path as Replace, Initialize, Incoming and Pack', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const diagnostics = await fs.readFile(path.join(root, 'src', 'diagnostics.ts'), 'utf8');
  assert.match(diagnostics, /prepareHostCoreRuntime/);
  assert.doesNotMatch(diagnostics, /prepareWorkspaceCoreRuntime/);
  assert.match(diagnostics, /prepareDiagnosticsRuntime/);
});


await test('Host Core runtime collapses physical path aliases before declaring source ambiguity', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'tiinex-core-alias-'));
  try {
    const extension = path.join(scratch, 'extension-vscode');
    const core = path.join(scratch, 'core');
    const alias = path.join(scratch, 'core-alias');
    await fs.mkdir(path.join(extension, '.vscode', 'link'), { recursive: true });
    await fs.mkdir(path.join(core, 'tools'), { recursive: true });
    await fs.writeFile(path.join(core, 'package.json'), JSON.stringify({ name: '@tiinex/core', version: '1.0.0' }));
    await fs.writeFile(path.join(core, 'tools', 'tiinex-portable.mjs'), 'export {};\n');
    await fs.symlink(core, alias, directoryLinkType);
    assert.equal(await fs.realpath(alias), await fs.realpath(core));
    assert.ok((await fs.lstat(alias)).isSymbolicLink());
    await fs.writeFile(path.join(extension, '.vscode', 'link', 'dependency-mode.json'), JSON.stringify({ mode: 'all-local', coreRoot: '../core' }));
    const runtime = await prepareHostCoreRuntime(extension, [alias, core], process.execPath);
    try { assert.equal(await fs.realpath(runtime.root), await fs.realpath(core)); }
    finally { await runtime.dispose(); }

    const other = path.join(scratch, 'other-core');
    await fs.mkdir(path.join(other, 'tools'), { recursive: true });
    await fs.writeFile(path.join(other, 'package.json'), JSON.stringify({ name: '@tiinex/core', version: '1.0.0' }));
    await fs.writeFile(path.join(other, 'tools', 'tiinex-portable.mjs'), 'export {};\n');
    await assert.rejects(() => prepareHostCoreRuntime(extension, [core, other], process.execPath), /tiinex\.core-source-runtime\.ambiguous/);
  } finally { await fs.rm(scratch, { recursive: true, force: true }); }
});

await test('Incoming qualified-match projection and Outgoing fallback share the Host Core runtime boundary', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  const builder = await fs.readFile(path.join(root, 'src', 'packageBuilder.ts'), 'utf8');
  const deltaStart = tree.indexOf('private async packageDeltaView');
  const deltaEnd = tree.indexOf('private deltaDescription', deltaStart);
  const delta = tree.slice(deltaStart, deltaEnd);
  assert.match(delta, /prepareHostCoreRuntime\(this\.extensionPath, localRoots/);
  assert.doesNotMatch(delta, /prepareBundledRuntime/);
  assert.doesNotMatch(delta, /catch\s*\{\s*return \{ workspaces: new Map\(index\.workspaces/);
  const selectedStart = builder.indexOf('async function prepareSelectedCoreManufactureRuntime');
  const selectedEnd = builder.indexOf('function participantProjectionFromCoreResult', selectedStart);
  const selected = builder.slice(selectedStart, selectedEnd);
  assert.match(selected, /prepareHostCoreRuntime\(extensionPath, openWorkspaceRoots\(\), nodeExecutable\(\)\)/);
  assert.match(selected, /requested\.has/);
  assert.match(selected, /isCorePackageManifest/);
});


await test('Selected Core manufacture is authoritative, routed Major receives observed filenames, and Handoff navigation prefers Markdown Preview', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const builder = await fs.readFile(path.join(root, 'src', 'packageBuilder.ts'), 'utf8');
  const bootstrap = await fs.readFile(path.join(root, 'src', 'tiinex', 'bootstrap.ts'), 'utf8');
  const tree = await fs.readFile(path.join(root, 'src', 'operatorTrees.ts'), 'utf8');
  assert.match(builder, /prepareSelectedHostCoreRuntime/);
  assert.match(builder, /appendHostCarrierProgressionArgs/);
  assert.doesNotMatch(builder, /if \(!packageParentPath\) \{\s*const existingNames = existingFilenames/);
  assert.match(bootstrap, /Other open Core roots[\s\S]*not competing runtime candidates/);
  assert.match(tree, /openCarrierMarkdown\(state\.index, route\.workspaceId, artifact\.path, true\)/);
  assert.match(tree, /createQuickPick<SourceItem>/);
  assert.match(tree, /resolveExclusiveWorkspaceSourceSelection/);
  assert.match(tree, /projectOutgoingSourcePreset/);
  assert.match(tree, /onDidTriggerButton/);
  assert.match(tree, /Parent-carried Workspaces are the baseline/);
});

console.log(`\n${count}/${count} Tiinex VS Code bridge core cases passed.`);

await test('Transition Definition and Companion forms consume real Core-owned nested declaration creation contracts', async () => {
  const { buildArtifactCreationContract } = await import('@tiinex/core/schemas/creation.contracts.js');
  const definition = buildArtifactCreationContract({ schemaId: 'tiinex.transition.definition.v1', transitionType: 'create-artifact' });
  const companion = buildArtifactCreationContract({ schemaId: 'tiinex.schema.transition.companion.v1', transitionType: 'create-artifact' });
  assert.equal(definition.status, 'ready', 'Save as Transition must not be exposed without real Core rendering');
  assert.equal(companion.status, 'ready', 'companion authoring is not a host-synthesized Markdown path');
  const sections = projectArtifactAuthoringModel(definition, {}).sections;
  for (const [parent, expectedParts] of [
    ['Lifecycle And Continuity Effects', ['Lifecycle Effects', 'Parent Effects']],
    ['Placement Intent', ['Destination Bindings', 'Output Placements']]
  ]) {
    const section = sections.find(item => item.key === parent);
    assert.equal(section?.kind, 'composite', parent);
    assert.deepEqual(section.parts?.map(item => item.key), expectedParts, parent);
    assert.ok(section.parts.every(item => item.kind === 'repeatable' && item.allowNone), parent);
  }
  assert.equal(projectArtifactAuthoringModel(companion, {}).sections.find(item => item.key === 'Transition Attachments')?.kind, 'repeatable');
  const host = await (await import('node:fs/promises')).readFile(path.resolve(HERE, '../src/operatorTrees.ts'), 'utf8');
  const panel = await (await import('node:fs/promises')).readFile(path.resolve(HERE, '../src/artifactAuthoringPanel.ts'), 'utf8');
  assert.match(host, /saveTransition: async \(submission\) => \{/);
  assert.match(host, /transitionModel\.status !== 'ready'/);
  assert.match(host, /targetDirectory: destination/);
  assert.match(panel, /if \(message\?\.type === 'save-transition'\)/);
  assert.match(panel, /function compositeSection\(/);
  assert.match(panel, /if\(busy\)return;vscode\.postMessage\(\{type:'pick-reference'/);
});

await test('Move/Rebase Explorer and Attach to Form expose one qualified Core planning/apply boundary', async () => {
  const fs = await import('node:fs/promises');
  const root = path.resolve(HERE, '..');
  const pkg = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  const contextActions = pkg.contributes.menus['tiinex.explorer.actions'];
  assert.ok(pkg.contributes.commands.some((entry) => entry.command === 'tiinex.artifact.moveRebase'));
  assert.ok(contextActions.some((entry) => entry.command === 'tiinex.artifact.moveRebase' && entry.when === '!explorerResourceIsFolder'));
  const explorer = await fs.readFile(path.join(root, 'src/operatorTrees.ts'), 'utf8');
  const host = await fs.readFile(path.join(root, 'src/vscode/lineageMaintenance.ts'), 'utf8');
  const form = await fs.readFile(path.join(root, 'src/vscode/attachFileToForm.ts'), 'utf8');
  assert.match(explorer, /register\('tiinex\.artifact\.moveRebase'/);
  assert.match(explorer, /moveArtifactFromExplorer\(this\.extensionPath/);
  assert.match(host, /qualifyInstalledCore\(extensionPath, { purpose: 'host-operation' }\)/);
  assert.match(host, /projectPortableLineageMaintenance\(/);
  assert.match(host, /inspectPortableAssetRelocationWorkspace\(/);
  assert.match(host, /applyPortableLineageMaintenancePlan\(/);
  assert.match(host, /confirmPreview\(plan/);
  assert.match(form, /pendingAttachments/);
  assert.doesNotMatch(form, /relocateOrdinaryFileForForm\(/, 'Attach must defer all mutation until Create');
  assert.doesNotMatch(form, /Not yet supported by the qualified Core asset contract|Moving and lineage-renaming ordinary files requires/);
  const gallery = path.join(root, '.topics/presentation/vscode-extension/readme');
  const media = await fs.readdir(gallery);
  assert.ok(media.includes('01-tiinex-overview.png') && media.includes('02-guided-entry-what-where.png'));
  assert.deepEqual(media.filter((name) => name.endsWith('.gif')), [], 'No large GIFs retained in VS Code .topics presentation');
  const bytes = (await Promise.all(media.filter(name => name.endsWith('.png')).map(async name => (await fs.stat(path.join(gallery,name))).size))).reduce((a,b) => a+b,0);
  assert.ok(bytes < 1024 * 1024, 'Croppped README still images should total less than 1 MiB');
});

await test('large disk-backed carrier members and aggregate extraction have no historical fixed host ceiling', async () => {
  const { execFileSync } = await import('node:child_process');
  execFileSync(process.execPath, ['--max-old-space-size=96', path.join(HERE, 'large-carrier-streaming.regression.cjs')], { stdio: 'inherit' });
});

await test('Outgoing carried workspace staging preserves optional-path narrowing across ZIP callbacks', async () => {
  const { execFileSync } = await import('node:child_process');
  execFileSync(process.execPath, [path.join(HERE, 'outgoing-archive-path-typecheck.regression.cjs')], { stdio: 'inherit' });
});
