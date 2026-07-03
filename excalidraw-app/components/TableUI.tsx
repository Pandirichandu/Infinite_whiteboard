import React, { useState, useEffect } from "react";
import { createTable, modifyTable, findTableBorder } from "../../packages/element/src/table";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "../../packages/element/src/types";

interface TableUIProps {
  excalidrawAPI: ExcalidrawImperativeAPI;
  isDialogOpen: boolean;
  onCloseDialog: () => void;
  elements: readonly ExcalidrawElement[];
}

export const TableUI = ({ excalidrawAPI, isDialogOpen, onCloseDialog, elements }: TableUIProps) => {
  // Dialog State
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);

  // Selected Table State
  const [selectedTableGroupId, setSelectedTableGroupId] = useState<string | null>(null);

  useEffect(() => {
    const appState = excalidrawAPI.getAppState();
    if (!appState || !appState.selectedElementIds) {
      setSelectedTableGroupId(null);
      return;
    }

    const selectedIds = Object.keys(appState.selectedElementIds).filter(
      (id) => appState.selectedElementIds[id],
    );

    if (selectedIds.length === 0) {
      setSelectedTableGroupId(null);
      return;
    }

    // Check if any selected element belongs to a table group
    for (const id of selectedIds) {
      const el = elements.find((e) => e.id === id);
      if (el && el.groupIds && el.groupIds.length > 0) {
        // Look for the table border in this group
        const tableGroupId = el.groupIds[0];
        const border = findTableBorder(elements, tableGroupId);
        if (border) {
          setSelectedTableGroupId(tableGroupId);
          return;
        }
      }
    }

    setSelectedTableGroupId(null);
  }, [elements, excalidrawAPI]);

  const handleCreateTable = () => {
    if (rows < 1 || cols < 1) return;

    const appState = excalidrawAPI.getAppState();
    const zoomVal = appState.zoom.value;
    const colWidth = 120;
    const rowHeight = 40;

    // Calculate center of visible screen in canvas coords
    const x = (-appState.scrollX + window.innerWidth / 2) / zoomVal - (cols * colWidth) / 2;
    const y = (-appState.scrollY + window.innerHeight / 2) / zoomVal - (rows * rowHeight) / 2;

    const newTableElements = createTable(x, y, cols, rows, colWidth, rowHeight);

    excalidrawAPI.updateScene({
      elements: [...excalidrawAPI.getSceneElements(), ...newTableElements],
    });

    onCloseDialog();
  };

  const handleModifyTable = (action: "addRow" | "addColumn" | "deleteRow" | "deleteColumn") => {
    if (!selectedTableGroupId) return;

    const currentElements = excalidrawAPI.getSceneElements();
    const updatedElements = modifyTable(currentElements, selectedTableGroupId, action);

    excalidrawAPI.updateScene({
      elements: updatedElements,
    });
  };

  return (
    <>
      {/* 1. Create Table Dialog */}
      {isDialogOpen && (
        <div
          style={{
            position: "fixed",
            left: 0,
            top: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(0, 0, 0, 0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100000,
            backdropFilter: "blur(2px)",
          }}
        >
          <div
            style={{
              backgroundColor: "var(--island-bg-color, #ffffff)",
              border: "1px solid var(--border-color, #ced4da)",
              borderRadius: "8px",
              padding: "1.5rem",
              width: "300px",
              boxShadow: "0 4px 16px rgba(0, 0, 0, 0.15)",
              color: "var(--text-primary-color, #1e1e1e)",
            }}
          >
            <h3 style={{ margin: "0 0 1rem 0" }}>Insert Table</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label>Rows:</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={rows}
                  onChange={(e) => setRows(Math.max(1, parseInt(e.target.value) || 1))}
                  style={{
                    width: "80px",
                    padding: "0.25rem",
                    border: "1px solid var(--border-color, #ced4da)",
                    borderRadius: "4px",
                    textAlign: "center",
                    backgroundColor: "var(--input-bg-color, #ffffff)",
                    color: "var(--text-primary-color, #1e1e1e)",
                  }}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label>Columns:</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={cols}
                  onChange={(e) => setCols(Math.max(1, parseInt(e.target.value) || 1))}
                  style={{
                    width: "80px",
                    padding: "0.25rem",
                    border: "1px solid var(--border-color, #ced4da)",
                    borderRadius: "4px",
                    textAlign: "center",
                    backgroundColor: "var(--input-bg-color, #ffffff)",
                    color: "var(--text-primary-color, #1e1e1e)",
                  }}
                />
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
              <button
                onClick={onCloseDialog}
                style={{
                  padding: "0.5rem 1rem",
                  border: "1px solid var(--border-color, #ced4da)",
                  backgroundColor: "transparent",
                  color: "var(--text-primary-color, #1e1e1e)",
                  borderRadius: "4px",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleCreateTable}
                style={{
                  padding: "0.5rem 1rem",
                  border: "none",
                  backgroundColor: "var(--color-brand, #6366f1)",
                  color: "#ffffff",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontWeight: "bold",
                }}
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Selected Table Floating Action Toolbar */}
      {selectedTableGroupId && (
        <div
          style={{
            position: "fixed",
            bottom: "80px",
            left: "50%",
            transform: "translateX(-50%)",
            backgroundColor: "var(--island-bg-color, #ffffff)",
            border: "1px solid var(--border-color, #ced4da)",
            borderRadius: "8px",
            padding: "0.5rem",
            display: "flex",
            gap: "0.5rem",
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
            zIndex: 9999,
          }}
        >
          <button
            onClick={() => handleModifyTable("addRow")}
            style={{
              padding: "0.25rem 0.5rem",
              fontSize: "0.85rem",
              borderRadius: "4px",
              border: "1px solid var(--border-color, #ced4da)",
              backgroundColor: "transparent",
              color: "var(--text-primary-color, #1e1e1e)",
              cursor: "pointer",
            }}
            title="Add Row to Table"
          >
            ➕ Row
          </button>
          <button
            onClick={() => handleModifyTable("addColumn")}
            style={{
              padding: "0.25rem 0.5rem",
              fontSize: "0.85rem",
              borderRadius: "4px",
              border: "1px solid var(--border-color, #ced4da)",
              backgroundColor: "transparent",
              color: "var(--text-primary-color, #1e1e1e)",
              cursor: "pointer",
            }}
            title="Add Column to Table"
          >
            ➕ Col
          </button>
          <button
            onClick={() => handleModifyTable("deleteRow")}
            style={{
              padding: "0.25rem 0.5rem",
              fontSize: "0.85rem",
              borderRadius: "4px",
              border: "1px solid var(--border-color, #ced4da)",
              backgroundColor: "transparent",
              color: "var(--text-primary-color, #1e1e1e)",
              cursor: "pointer",
            }}
            title="Remove Last Row"
          >
            ➖ Row
          </button>
          <button
            onClick={() => handleModifyTable("deleteColumn")}
            style={{
              padding: "0.25rem 0.5rem",
              fontSize: "0.85rem",
              borderRadius: "4px",
              border: "1px solid var(--border-color, #ced4da)",
              backgroundColor: "transparent",
              color: "var(--text-primary-color, #1e1e1e)",
              cursor: "pointer",
            }}
            title="Remove Last Column"
          >
            ➖ Col
          </button>
        </div>
      )}
    </>
  );
};
