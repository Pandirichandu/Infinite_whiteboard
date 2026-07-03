import React from "react";

import type { PluginDefinition } from "./PluginManager";

export const PLUGIN_REGISTRY: PluginDefinition[] = [
  {
    id: "json-viewer",
    name: "JSON Viewer",
    version: "1.0.0",
    description:
      "Inspect elements and coordinate arrays as live formatted JSON code blocks.",
    icon: "⚙️",
    author: "Built-in",
    hasPanel: true,
    panelTitle: "JSON Viewer",
    renderPanel: (api, state) => {
      const active = state.elements.filter((el) => !el.isDeleted);
      const jsonStr = JSON.stringify(
        active.map((el) => ({
          id: el.id,
          type: el.type,
          x: Math.round(el.x),
          y: Math.round(el.y),
          width: Math.round(el.width),
          height: Math.round(el.height),
        })),
        null,
        2,
      );
      return (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            height: "100%",
            padding: 12,
          }}
        >
          <textarea
            readOnly
            style={{
              flex: 1,
              background: "#121212",
              color: "#34d399",
              fontFamily: "monospace",
              padding: 8,
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 6,
              resize: "none",
              fontSize: "0.75rem",
            }}
            value={jsonStr}
          />
        </div>
      );
    },
  },
  {
    id: "element-counter",
    name: "Element Stats Counter",
    version: "1.0.0",
    description:
      "Detailed dashboard analyzing canvas element counts and layer complexity.",
    icon: "📊",
    author: "Built-in",
    hasPanel: true,
    panelTitle: "Element Stats",
    renderPanel: (api, state) => {
      const active = state.elements.filter((el) => !el.isDeleted);
      const counts = active.reduce((acc, el) => {
        acc[el.type] = (acc[el.type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      return (
        <div style={{ padding: 16, color: "white" }}>
          <h4 style={{ margin: "0 0 12px 0", fontSize: "0.9rem" }}>
            Canvas Stats
          </h4>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {Object.entries(counts).map(([type, count]) => (
              <div
                key={type}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.8rem",
                  background: "rgba(255,255,255,0.04)",
                  padding: "6px 10px",
                  borderRadius: 6,
                }}
              >
                <span style={{ textTransform: "capitalize", opacity: 0.8 }}>
                  {type}s
                </span>
                <strong>{count}</strong>
              </div>
            ))}
            <hr
              style={{
                border: "none",
                borderTop: "1px solid rgba(255,255,255,0.08)",
                margin: "8px 0",
              }}
            />
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "0.85rem",
                fontWeight: "bold",
                padding: "4px 10px",
              }}
            >
              <span>Total elements</span>
              <span>{active.length}</span>
            </div>
          </div>
        </div>
      );
    },
  },
  {
    id: "grid-snap",
    name: "Enhanced Grid spacing",
    version: "1.0.0",
    description: "Set spacing inputs for precise alignment configurations.",
    icon: "📏",
    author: "Built-in",
    hasPanel: true,
    panelTitle: "Grid Configuration",
    renderPanel: (api, state, forceUpdate) => {
      const currentGridSize = state.appState.gridSize || 20;
      const isGridEnabled = state.appState.gridSize !== null;

      return (
        <div
          style={{
            padding: 16,
            color: "white",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <h4 style={{ margin: 0, fontSize: "0.9rem" }}>Grid Options</h4>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: "0.85rem",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={isGridEnabled}
              onChange={(e) => {
                api.updateScene({
                  appState: {
                    gridSize: e.target.checked ? currentGridSize : null,
                  } as any,
                });
                forceUpdate();
              }}
            />
            Enable Alignment Grid
          </label>
          {isGridEnabled && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontSize: "0.75rem", opacity: 0.7 }}>
                Grid Size (pixels)
              </span>
              <input
                type="number"
                min="5"
                max="100"
                value={currentGridSize}
                onChange={(e) => {
                  const val = parseInt(e.target.value) || 20;
                  api.updateScene({
                    appState: { gridSize: val },
                  });
                  forceUpdate();
                }}
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  padding: "8px 12px",
                  borderRadius: 6,
                  color: "white",
                  outline: "none",
                  fontSize: "0.8rem",
                }}
              />
            </div>
          )}
        </div>
      );
    },
  },
  {
    id: "color-palette",
    name: "Quick Color Swaps",
    version: "1.0.0",
    description:
      "Applies stroke colors immediately on selecting target canvas components.",
    icon: "🎨",
    author: "Built-in",
    hasPanel: true,
    panelTitle: "Palette Manager",
    renderPanel: (api, state) => {
      const colors = [
        "#6366f1",
        "#10b981",
        "#3b82f6",
        "#f59e0b",
        "#ef4444",
        "#8b5cf6",
        "#ec4899",
        "#14b8a6",
      ];

      const handleApplyColor = (color: string) => {
        const selectedIds = state.appState.selectedElementIds || {};
        const selectedCount = Object.keys(selectedIds).filter(
          (k) => selectedIds[k],
        ).length;
        if (selectedCount === 0) {
          api.showToast("Please select elements first!", "error");
          return;
        }
        const updated = state.elements.map((el) => {
          if (selectedIds[el.id]) {
            return { ...el, strokeColor: color };
          }
          return el;
        });
        api.updateScene({ elements: updated });
        api.showToast(`Applied stroke color ${color} to selection!`, "success");
      };

      return (
        <div style={{ padding: 16, color: "white" }}>
          <h4 style={{ margin: "0 0 6px 0", fontSize: "0.9rem" }}>
            Quick Swatches
          </h4>
          <p style={{ fontSize: "0.75rem", opacity: 0.7, marginBottom: 14 }}>
            Apply color immediately to selected elements
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: 8,
            }}
          >
            {colors.map((color) => (
              <button
                key={color}
                onClick={() => handleApplyColor(color)}
                style={{
                  width: "100%",
                  height: 36,
                  borderRadius: 6,
                  border: "2px solid rgba(255,255,255,0.12)",
                  cursor: "pointer",
                  background: color,
                  boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                  transition: "transform 0.1s",
                }}
              />
            ))}
          </div>
        </div>
      );
    },
  },
  {
    id: "presentation-mode",
    name: "Slide Presentation",
    version: "1.0.0",
    description:
      "Scan whiteboard frames and step jump step-by-step to emulate slideshow layouts.",
    icon: "📽️",
    author: "Built-in",
    hasPanel: true,
    panelTitle: "Slides Manager",
    renderPanel: (api, state) => {
      const frames = state.elements.filter(
        (el) => el.type === "frame" && !el.isDeleted,
      );

      const handleJumpToFrame = (frame: any) => {
        api.updateScene({
          appState: {
            scrollX: -frame.x + (window.innerWidth - frame.width) / 2,
            scrollY: -frame.y + (window.innerHeight - frame.height) / 2,
            zoom: { value: 1 } as any,
          },
        });
        api.showToast(`Navigated to Slide: ${frame.name || "Slide"}`, "info");
      };

      return (
        <div style={{ padding: 16, color: "white" }}>
          <h4 style={{ margin: "0 0 6px 0", fontSize: "0.9rem" }}>Slides</h4>
          <p style={{ fontSize: "0.75rem", opacity: 0.7, marginBottom: 14 }}>
            Click to target viewport on slide frame elements
          </p>
          {frames.length === 0 ? (
            <div
              style={{
                fontSize: "0.8rem",
                opacity: 0.6,
                padding: "16px 0",
                textAlign: "center",
              }}
            >
              No frames found. Add frame elements to initialize slides!
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {frames.map((frame, index) => (
                <button
                  key={frame.id}
                  onClick={() => handleJumpToFrame(frame)}
                  style={{
                    textAlign: "left",
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 8,
                    padding: "10px 14px",
                    color: "white",
                    cursor: "pointer",
                    fontSize: "0.8rem",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    transition: "background 0.2s",
                  }}
                >
                  <span>
                    Slide {index + 1}: {(frame as any).name || "Untitled"}
                  </span>
                  <span style={{ opacity: 0.6 }}>➔</span>
                </button>
              ))}
            </div>
          )}
        </div>
      );
    },
  },
  {
    id: "export-mermaid",
    name: "Export Mermaid Code",
    version: "1.0.0",
    description:
      "Inspect rectangle boundaries and bound lines to auto-build Mermaid Flowcharts.",
    icon: "🔱",
    author: "Built-in",
    hasPanel: true,
    panelTitle: "Mermaid Exporter",
    renderPanel: (api, state) => {
      const active = state.elements.filter((el) => !el.isDeleted);
      const nodes = active.filter((el) =>
        ["rectangle", "ellipse", "diamond"].includes(el.type),
      );
      const arrows = active.filter((el) => el.type === "arrow");

      let mermaidCode = "graph TD\n";

      nodes.forEach((n: any, idx) => {
        const labelText = n.name || `Node_${idx + 1}`;
        const id = n.id.replace(/[^a-zA-Z0-9]/g, "");
        if (n.type === "diamond") {
          mermaidCode += `  ${id}{"${labelText}"}\n`;
        } else if (n.type === "ellipse") {
          mermaidCode += `  ${id}(("${labelText}"))\n`;
        } else {
          mermaidCode += `  ${id}["${labelText}"]\n`;
        }
      });

      arrows.forEach((arrow: any) => {
        if (arrow.startBinding && arrow.endBinding) {
          const fromId = arrow.startBinding.elementId.replace(
            /[^a-zA-Z0-9]/g,
            "",
          );
          const toId = arrow.endBinding.elementId.replace(/[^a-zA-Z0-9]/g, "");
          mermaidCode += `  ${fromId} --> ${toId}\n`;
        }
      });

      const handleCopy = () => {
        navigator.clipboard.writeText(mermaidCode);
        api.showToast("Mermaid diagram copied to clipboard!", "success");
      };

      return (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            height: "100%",
            padding: 12,
          }}
        >
          <textarea
            readOnly
            style={{
              flex: 1,
              background: "#121212",
              color: "#fbbf24",
              fontFamily: "monospace",
              padding: 8,
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 6,
              resize: "none",
              fontSize: "0.75rem",
              marginBottom: 10,
            }}
            value={mermaidCode}
          />
          <button
            onClick={handleCopy}
            style={{
              background: "#6366f1",
              color: "white",
              border: "none",
              borderRadius: 6,
              padding: "8px",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: "0.8rem",
            }}
          >
            📋 Copy Code
          </button>
        </div>
      );
    },
  },
];
