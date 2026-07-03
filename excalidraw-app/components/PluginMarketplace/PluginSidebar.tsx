import React, { useState, useEffect } from "react";

import { PLUGIN_REGISTRY } from "../../plugins/registry";

import "./PluginMarketplace.scss";

import type { PluginManager, PluginAPI } from "../../plugins/PluginManager";

interface PluginSidebarProps {
  pluginManager: PluginManager;
  excalidrawAPI: any;
  onClose: () => void;
}

export const PluginSidebar = ({
  pluginManager,
  excalidrawAPI,
  onClose,
}: PluginSidebarProps) => {
  const [activePluginId, setActivePluginId] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const forceUpdate = () => setTick((t) => t + 1);

  const installedPlugins = PLUGIN_REGISTRY.filter((p) =>
    pluginManager.isInstalled(p.id),
  );

  useEffect(() => {
    if (installedPlugins.length > 0 && !activePluginId) {
      setActivePluginId(installedPlugins[0].id);
    }
  }, [installedPlugins, activePluginId]);

  if (!excalidrawAPI) {
    return null;
  }

  const currentPlugin = PLUGIN_REGISTRY.find((p) => p.id === activePluginId);

  const api: PluginAPI = {
    getElements: () => excalidrawAPI.getSceneElements(),
    updateScene: (data) => excalidrawAPI.updateScene(data as any),
    showToast: (msg, type = "info") => {
      excalidrawAPI.setToast({ message: msg });
    },
    setStorage: async (pluginId, key, value) => {
      const { set } = await import("idb-keyval");
      await set(`plugin-storage-${pluginId}-${key}`, value);
    },
    getStorage: async (pluginId, key) => {
      const { get } = await import("idb-keyval");
      return await get(`plugin-storage-${pluginId}-${key}`);
    },
  };

  const currentElements = excalidrawAPI.getSceneElementsIncludingDeleted();
  const currentAppState = excalidrawAPI.getAppState();

  return (
    <div className="plugin-sidebar">
      <header className="plugin-sidebar__header">
        <h3>Extensions</h3>
        <button className="close-btn" onClick={onClose}>
          ✕
        </button>
      </header>

      {installedPlugins.length === 0 ? (
        <div className="plugin-sidebar__empty">
          No plugins active. Install plugins from the Marketplace!
        </div>
      ) : (
        <>
          <div className="plugin-sidebar__tabs">
            {installedPlugins.map((p) => (
              <button
                key={p.id}
                className={`tab-btn ${p.id === activePluginId ? "active" : ""}`}
                onClick={() => setActivePluginId(p.id)}
                title={p.name}
              >
                {p.icon}
              </button>
            ))}
          </div>
          <div className="plugin-sidebar__content">
            {currentPlugin?.renderPanel ? (
              currentPlugin.renderPanel(
                api,
                { elements: currentElements, appState: currentAppState },
                forceUpdate,
              )
            ) : (
              <div className="no-panel">
                This plugin has no interactive panel.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
export default PluginSidebar;
