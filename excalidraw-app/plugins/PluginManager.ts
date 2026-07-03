import type { ExcalidrawElement } from "@excalidraw/element/types";

import type { AppState } from "../../packages/excalidraw/types";

export interface PluginAPI {
  getElements: () => readonly ExcalidrawElement[];
  updateScene: (data: {
    elements?: ExcalidrawElement[];
    appState?: Partial<AppState>;
  }) => void;
  showToast: (
    message: string,
    type?: "success" | "error" | "info" | "primary",
  ) => void;
  setStorage: (pluginId: string, key: string, value: any) => Promise<void>;
  getStorage: (pluginId: string, key: string) => Promise<any>;
}

export interface PluginDefinition {
  id: string;
  name: string;
  version: string;
  description: string;
  icon: string;
  author: string;
  hasPanel?: boolean;
  panelTitle?: string;
  renderPanel?: (
    api: PluginAPI,
    state: { elements: readonly ExcalidrawElement[]; appState: AppState },
    forceUpdate: () => void,
  ) => React.ReactNode;
}

export class PluginManager {
  private activePluginIds: Set<string> = new Set();
  private api: PluginAPI;
  private onUpdateCallback?: () => void;

  constructor(api: PluginAPI, onUpdate?: () => void) {
    this.api = api;
    this.onUpdateCallback = onUpdate;
    this.loadInstalledPlugins();
  }

  private loadInstalledPlugins() {
    try {
      const stored = localStorage.getItem("excalidraw-installed-plugins");
      if (stored) {
        const ids = JSON.parse(stored);
        this.activePluginIds = new Set(ids);
      } else {
        // Enable a few default ones on fresh load
        this.activePluginIds = new Set(["json-viewer", "element-counter"]);
        this.persistInstalledPlugins();
      }
    } catch (e) {
      console.error("Failed to load installed plugins:", e);
    }
  }

  private persistInstalledPlugins() {
    localStorage.setItem(
      "excalidraw-installed-plugins",
      JSON.stringify(Array.from(this.activePluginIds)),
    );
    this.onUpdateCallback?.();
  }

  public install(pluginId: string): void {
    this.activePluginIds.add(pluginId);
    this.persistInstalledPlugins();
    this.api.showToast(`Plugin activated successfully!`, "success");
  }

  public uninstall(pluginId: string): void {
    this.activePluginIds.delete(pluginId);
    this.persistInstalledPlugins();
    this.api.showToast(`Plugin deactivated successfully!`, "info");
  }

  public isInstalled(pluginId: string): boolean {
    return this.activePluginIds.has(pluginId);
  }

  public getActivePluginIds(): string[] {
    return Array.from(this.activePluginIds);
  }
}
