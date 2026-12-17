import * as vscode from 'vscode';
import { StandaloneWorkspaceCandidate, WorkspaceDiscoveryDismissals } from '../host/workspaceDiscovery';
import { latestWorkspaceCandidates, workspaceDisplayName } from '../core/carrierFilename';
import type { IndexedArtifact } from '../core/artifactTree';
import type { IndexedWorkspaceFile } from '../carrierIndex';

export interface WorkspaceDiscoveryInspection { workspaceId: string; artifacts: IndexedArtifact[]; files: IndexedWorkspaceFile[] }

export class WorkspaceDiscoveryNode extends vscode.TreeItem {
  constructor(readonly candidate: StandaloneWorkspaceCandidate, hideSuffix = false, readonly projection?: vscode.TreeItem) {
    super(projection?.label || workspaceDisplayName(candidate.name, candidate.kind, hideSuffix), projection ? (projection.collapsibleState ?? vscode.TreeItemCollapsibleState.None) : vscode.TreeItemCollapsibleState.Collapsed);
    this.id = candidate.source;
    this.description = candidate.kind === 'directory' ? 'Directory' : 'ZIP';
    this.tooltip = `${candidate.source}\nQualified Workspace — rechecked when received or packed.`;
    this.contextValue = 'tiinex.discoveryWorkspace';
    this.iconPath = new vscode.ThemeIcon(candidate.kind === 'directory' ? 'folder' : 'file-zip');
    if (projection) {
      this.id = `workspace-discovery:${projection.id}`;
      this.description = projection.description; this.tooltip = projection.tooltip; this.iconPath = projection.iconPath;
      this.contextValue = 'tiinex.discoveryWorkspaceContent';
      this.command = projection.command;
    }
  }
}

export class WorkspaceDiscoveryMessage extends vscode.TreeItem {
  constructor(label: string) {
    super(label, vscode.TreeItemCollapsibleState.None);
    this.id = 'workspace-discovery:empty';
    this.iconPath = new vscode.ThemeIcon('info');
  }
}
export type WorkspaceDiscoveryRow = WorkspaceDiscoveryNode | WorkspaceDiscoveryMessage;

export class WorkspaceDiscoveryTree implements vscode.TreeDataProvider<WorkspaceDiscoveryRow>, vscode.Disposable {
  private readonly changes = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this.changes.event;
  private readonly inspections = new Map<string, Promise<WorkspaceDiscoveryInspection>>();
  constructor(private readonly folder: () => string, private readonly qualify: (folder: string) => Promise<StandaloneWorkspaceCandidate[]>, private readonly displayOptions: () => { latestOnly: boolean; hideSuffix: boolean } = () => ({latestOnly:false,hideSuffix:false}), private readonly inspect?: (candidate: StandaloneWorkspaceCandidate) => Promise<WorkspaceDiscoveryInspection>, private readonly project?: (candidate: StandaloneWorkspaceCandidate, inspection: WorkspaceDiscoveryInspection, parent?: vscode.TreeItem) => vscode.TreeItem[]) {}
  private readonly dismissals = new WorkspaceDiscoveryDismissals();
  private projection?: { folder: string; value: Promise<StandaloneWorkspaceCandidate[]> };
  async close(node: WorkspaceDiscoveryNode): Promise<void> {
    if (node.projection) return;
    await this.dismissals.close(node.candidate);
    this.refresh();
  }
  async clear(): Promise<void> {
    // Clear all currently qualified sources, including rows hidden by Latest only.
    const candidates = await this.qualifiedCandidates();
    try { await this.dismissals.clear(candidates); }
    finally { this.refresh(); }
  }
  affectsClosedDirectory(target: string): boolean { return this.dismissals.affectsClosedDirectory(target); }
  refresh(): void { this.projection = undefined; this.inspections.clear(); this.changes.fire(); }
  dispose(): void { this.projection = undefined; this.inspections.clear(); this.changes.dispose(); }
  private async qualifiedCandidates(): Promise<StandaloneWorkspaceCandidate[]> {
    const folder = this.folder();
    if (!folder) return [];
    if (this.projection?.folder === folder) return this.projection.value;
    const value = this.qualify(folder).then(items => this.dismissals.visible(items));
    this.projection = { folder, value };
    try { return await value; }
    catch (error) { if (this.projection?.value === value) this.projection = undefined; throw error; }
  }
  getTreeItem(node: WorkspaceDiscoveryRow): vscode.TreeItem { return node; }
  async visibleRoots(): Promise<WorkspaceDiscoveryNode[]> {
    const candidates = await this.qualifiedCandidates();
    const options = this.displayOptions();
    return (options.latestOnly ? latestWorkspaceCandidates(candidates) : candidates).map(candidate => new WorkspaceDiscoveryNode(candidate, options.hideSuffix));
  }
  async getChildren(node?: WorkspaceDiscoveryRow): Promise<WorkspaceDiscoveryRow[]> {
    if (node) {
      if (!(node instanceof WorkspaceDiscoveryNode)) return [];
      if (!this.inspect || !this.project) return [];
      if (node.projection && node.collapsibleState === vscode.TreeItemCollapsibleState.None) return [];
      const source = node.candidate.source;
      let pending = this.inspections.get(source);
      if (!pending) { pending = this.inspect(node.candidate); this.inspections.set(source, pending); }
      try {
        const inspection = await pending;
        if (this.inspections.get(source) !== pending) return []; // refreshed during inspection
        return this.project(node.candidate, inspection, node.projection).map(item => new WorkspaceDiscoveryNode(node.candidate, false, item));
      } catch (error) {
        if (this.inspections.get(source) !== pending) return [];
        this.inspections.delete(source);
        const row = new vscode.TreeItem('Workspace inspection unavailable — refresh to retry');
        row.id = `${source}:inspection-error`; row.tooltip = String(error); row.iconPath = new vscode.ThemeIcon('warning');
        return [new WorkspaceDiscoveryNode(node.candidate, false, row)];
      }
    }
    if (!this.folder()) return [new WorkspaceDiscoveryMessage('You need to select a discovery folder')];
    const roots = await this.visibleRoots();
    return roots.length ? roots : [new WorkspaceDiscoveryMessage('No Workspaces found')];
  }
}
