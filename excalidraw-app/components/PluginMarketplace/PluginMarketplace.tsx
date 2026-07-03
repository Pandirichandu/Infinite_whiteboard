import React, { useEffect, useState } from "react";

import { PLUGIN_REGISTRY } from "../../plugins/registry";

import "./PluginMarketplace.scss";

import type { PluginManager } from "../../plugins/PluginManager";

interface PluginMarketplaceProps {
  pluginManager: PluginManager;
  onClose: () => void;
  refresh: () => void;
}

export const PluginMarketplace = ({
  pluginManager,
  onClose,
  refresh,
}: PluginMarketplaceProps) => {
  const [installedIds, setInstalledIds] = useState<string[]>([]);

  useEffect(() => {
    setInstalledIds(pluginManager.getActivePluginIds());
  }, [pluginManager]);

  const handleToggleInstall = (pluginId: string) => {
    if (pluginManager.isInstalled(pluginId)) {
      pluginManager.uninstall(pluginId);
    } else {
      pluginManager.install(pluginId);
    }
    setInstalledIds(pluginManager.getActivePluginIds());
    refresh();
  };

  return (
    <div className="plugin-modal-overlay" onClick={onClose}>
      <div
        className="plugin-modal-content"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="plugin-modal-header">
          <h3>Plugin Marketplace</h3>
          <button className="close-btn" onClick={onClose}>
            ✕
          </button>
        </header>
        <div className="plugin-modal-grid">
          {PLUGIN_REGISTRY.map((plugin) => {
            const isInstalled = installedIds.includes(plugin.id);
            return (
              <div key={plugin.id} className="plugin-card">
                <div className="plugin-card__icon">{plugin.icon}</div>
                <div className="plugin-card__info">
                  <h4>{plugin.name}</h4>
                  <span className="author">by {plugin.author}</span>
                  <p>{plugin.description}</p>
                </div>
                <button
                  className={`install-btn ${isInstalled ? "installed" : ""}`}
                  onClick={() => handleToggleInstall(plugin.id)}
                >
                  {isInstalled ? "Uninstall" : "Install"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
export default PluginMarketplace;
