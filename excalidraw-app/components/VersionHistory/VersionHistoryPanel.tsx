import React, { useEffect, useState, useCallback } from "react";

import {
  loadVersions,
  deleteVersion,
  saveVersion,
} from "../../data/versionHistory";

import "./VersionHistoryPanel.scss";

import type { Version } from "../../data/versionHistory";

interface VersionHistoryPanelProps {
  projectId: string;
  excalidrawAPI: any;
  onClose: () => void;
  onPreview: (version: Version | null) => void;
  onRestore: (version: Version) => void;
  currentPreviewVersionId?: string;
}

export const VersionHistoryPanel = ({
  projectId,
  excalidrawAPI,
  onClose,
  onPreview,
  onRestore,
  currentPreviewVersionId,
}: VersionHistoryPanelProps) => {
  const [versions, setVersions] = useState<Version[]>([]);
  const [manualLabel, setManualLabel] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const fetchVersions = useCallback(async () => {
    const list = await loadVersions(projectId);
    setVersions(list);
  }, [projectId]);

  useEffect(() => {
    fetchVersions();
  }, [projectId, fetchVersions]);

  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!excalidrawAPI) {
      return;
    }
    setIsSaving(true);
    try {
      const elements = excalidrawAPI.getSceneElements();
      const appState = excalidrawAPI.getAppState();
      const files = excalidrawAPI.getFiles();
      const label = manualLabel.trim() || "Manual Save";
      await saveVersion(projectId, elements, appState, files, label);
      setManualLabel("");
      await fetchVersions();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (versionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this version?")) {
      const list = await deleteVersion(projectId, versionId);
      setVersions(list);
      if (currentPreviewVersionId === versionId) {
        onPreview(null);
      }
    }
  };

  const formatTime = (ts: number) => {
    return new Date(ts).toLocaleString();
  };

  return (
    <div className="version-panel">
      <header className="version-panel__header">
        <h3>Version History</h3>
        <button className="version-panel__close" onClick={onClose}>
          ✕
        </button>
      </header>

      <form className="version-panel__save-form" onSubmit={handleSaveManual}>
        <input
          type="text"
          placeholder="Name this version..."
          value={manualLabel}
          onChange={(e) => setManualLabel(e.target.value)}
          required
        />
        <button type="submit" disabled={isSaving}>
          {isSaving ? "Saving..." : "💾 Save"}
        </button>
      </form>

      <div className="version-panel__list">
        {versions.length === 0 ? (
          <div className="version-panel__empty">No versions saved yet.</div>
        ) : (
          versions.map((v) => {
            const isPreviewing = currentPreviewVersionId === v.id;
            return (
              <div
                key={v.id}
                className={`version-item ${isPreviewing ? "previewing" : ""}`}
                onClick={() => onPreview(v)}
              >
                <div className="version-item__thumb-container">
                  {v.thumbnail ? (
                    <img
                      src={v.thumbnail}
                      alt="Thumbnail"
                      className="version-thumb"
                    />
                  ) : (
                    <div className="version-thumb-placeholder" />
                  )}
                </div>
                <div className="version-info">
                  <span className="version-label">{v.label}</span>
                  <span className="version-time">
                    {formatTime(v.timestamp)}
                  </span>
                </div>
                <div className="version-actions">
                  <button
                    className="restore-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRestore(v);
                    }}
                  >
                    Restore
                  </button>
                  <button
                    className="delete-btn"
                    onClick={(e) => handleDelete(v.id, e)}
                  >
                    ✕
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
export default VersionHistoryPanel;
