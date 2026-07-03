import React, { useState, useEffect } from "react";

import { exportToPDF } from "../../data/exportToPDF";
import { exportToPPTX } from "../../data/exportToPPTX";
import { exportToMermaid } from "../../data/exportToMermaid";
import { exportToPlantUML } from "../../data/exportToPlantUML";

import "./RichExportDialog.scss";

interface RichExportDialogProps {
  excalidrawAPI: any;
  initialTab?: "pdf" | "pptx" | "mermaid" | "plantuml";
  onClose: () => void;
}

export const RichExportDialog = ({
  excalidrawAPI,
  initialTab = "pdf",
  onClose,
}: RichExportDialogProps) => {
  const [activeTab, setActiveTab] = useState<
    "pdf" | "pptx" | "mermaid" | "plantuml"
  >(initialTab);
  const [filename, setFilename] = useState("my-whiteboard");

  const [highQuality, setHighQuality] = useState(true);

  const [slideTitle, setSlideTitle] = useState("Project Whiteboard");
  const [searchable, setSearchable] = useState(true);

  const [codePreview, setCodePreview] = useState("");

  useEffect(() => {
    const sceneElements = excalidrawAPI ? excalidrawAPI.getSceneElements() : [];
    if (activeTab === "mermaid") {
      setCodePreview(exportToMermaid(sceneElements));
    } else if (activeTab === "plantuml") {
      setCodePreview(exportToPlantUML(sceneElements));
    }
  }, [activeTab, excalidrawAPI]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(codePreview);
    if (excalidrawAPI) {
      excalidrawAPI.setToast({ message: "Code copied to clipboard!" });
    }
  };

  const handleDownloadCode = () => {
    const blob = new Blob([codePreview], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${filename}.${activeTab === "mermaid" ? "mmd" : "puml"}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExport = async () => {
    if (!excalidrawAPI) {
      return;
    }
    try {
      if (activeTab === "pdf") {
        await exportToPDF(excalidrawAPI, filename, highQuality);
      } else if (activeTab === "pptx") {
        await exportToPPTX(excalidrawAPI, filename, slideTitle, searchable);
      }
      onClose();
    } catch (e) {
      console.error(e);
      excalidrawAPI.setToast({ message: "Export failed!" });
    }
  };

  return (
    <div className="rich-export-overlay" onClick={onClose}>
      <div className="rich-export-modal" onClick={(e) => e.stopPropagation()}>
        <header className="rich-export-header">
          <h3>Rich Document Export</h3>
          <button className="close-btn" onClick={onClose}>
            ✕
          </button>
        </header>

        <div className="rich-export-tabs">
          <button
            className={`tab-btn ${activeTab === "pdf" ? "active" : ""}`}
            onClick={() => setActiveTab("pdf")}
          >
            📄 PDF
          </button>
          <button
            className={`tab-btn ${activeTab === "pptx" ? "active" : ""}`}
            onClick={() => setActiveTab("pptx")}
          >
            📊 PPTX
          </button>
          <button
            className={`tab-btn ${activeTab === "mermaid" ? "active" : ""}`}
            onClick={() => setActiveTab("mermaid")}
          >
            🔱 Mermaid
          </button>
          <button
            className={`tab-btn ${activeTab === "plantuml" ? "active" : ""}`}
            onClick={() => setActiveTab("plantuml")}
          >
            🪐 PlantUML
          </button>
        </div>

        <div className="rich-export-body">
          <div className="input-group">
            <label>Filename</label>
            <input
              type="text"
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              placeholder="Enter output filename"
            />
          </div>

          {activeTab === "pdf" && (
            <div className="options-panel">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={highQuality}
                  onChange={(e) => setHighQuality(e.target.checked)}
                />
                High Quality Export (3x scale rendering)
              </label>
              <p className="description">
                Generates a vector-aligned high quality document ideal for
                printing or scaling.
              </p>
              <button className="action-btn" onClick={handleExport}>
                Export PDF Document
              </button>
            </div>
          )}

          {activeTab === "pptx" && (
            <div className="options-panel">
              <div className="input-group">
                <label>Slide Title</label>
                <input
                  type="text"
                  value={slideTitle}
                  onChange={(e) => setSlideTitle(e.target.value)}
                />
              </div>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={searchable}
                  onChange={(e) => setSearchable(e.target.checked)}
                />
                Extract text elements (enables search in PowerPoint)
              </label>
              <p className="description">
                Converts standard canvas layouts to editable slides compatible
                with Microsoft Office & Google Slides.
              </p>
              <button className="action-btn" onClick={handleExport}>
                Export PPTX Slide
              </button>
            </div>
          )}

          {(activeTab === "mermaid" || activeTab === "plantuml") && (
            <div className="code-panel">
              <div className="code-actions">
                <button onClick={handleCopyCode}>📋 Copy to Clipboard</button>
                <button onClick={handleDownloadCode}>💾 Download File</button>
              </div>
              <textarea className="code-preview" readOnly value={codePreview} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export default RichExportDialog;
