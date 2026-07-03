import React, { useState } from "react";
import { PDFInfo, importPDFPages, readPDFInfo } from "../data/importPDF";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

interface PDFImportUIProps {
  excalidrawAPI: ExcalidrawImperativeAPI;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

export const PDFImportUI = ({ excalidrawAPI, fileInputRef }: PDFImportUIProps) => {
  const [pdfInfo, setPdfInfo] = useState<PDFInfo | null>(null);
  const [importMode, setImportMode] = useState<"all" | "range">("all");
  const [startPage, setStartPage] = useState(1);
  const [endPage, setEndPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setLoading(true);
    try {
      const info = await readPDFInfo(file);
      setPdfInfo(info);
      setStartPage(1);
      setEndPage(info.numPages);
      
      // If only 1 page, import immediately
      if (info.numPages === 1) {
        await importPDFPages(info, [1], excalidrawAPI);
        setPdfInfo(null);
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Failed to load PDF.");
    } finally {
      setLoading(false);
      // Reset file input value
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleImport = async () => {
    if (!pdfInfo) return;

    setError(null);
    setLoading(true);
    try {
      const pages: number[] = [];
      if (importMode === "all") {
        for (let p = 1; p <= pdfInfo.numPages; p++) {
          pages.push(p);
        }
      } else {
        const start = Math.max(1, Math.min(pdfInfo.numPages, startPage));
        const end = Math.max(start, Math.min(pdfInfo.numPages, endPage));
        for (let p = start; p <= end; p++) {
          pages.push(p);
        }
      }

      await importPDFPages(pdfInfo, pages, excalidrawAPI);
      setPdfInfo(null);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Failed to render PDF pages.");
    } finally {
      setLoading(false);
    }
  };

  if (loading && !pdfInfo) {
    return (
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
            width: "250px",
            textAlign: "center",
            boxShadow: "0 4px 16px rgba(0, 0, 0, 0.15)",
            color: "var(--text-primary-color, #1e1e1e)",
          }}
        >
          <div
            style={{
              width: "24px",
              height: "24px",
              border: "3px solid var(--color-brand, #6366f1)",
              borderTop: "3px solid transparent",
              borderRadius: "50%",
              animation: "spin 1s linear infinite",
              margin: "0 auto 1rem auto",
            }}
          />
          <div>Loading PDF...</div>
        </div>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <>
      <input
        type="file"
        ref={fileInputRef as any}
        onChange={handleFileChange}
        accept="application/pdf"
        style={{ display: "none" }}
      />

      {pdfInfo && (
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
              width: "350px",
              boxShadow: "0 4px 16px rgba(0, 0, 0, 0.15)",
              color: "var(--text-primary-color, #1e1e1e)",
            }}
          >
            <h3 style={{ margin: "0 0 0.5rem 0" }}>Import PDF</h3>
            <p style={{ margin: "0 0 1.25rem 0", fontSize: "0.85rem", opacity: 0.8 }}>
              File: {pdfInfo.fileName} ({pdfInfo.numPages} pages)
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "1.5rem" }}>
              <div style={{ display: "flex", gap: "1rem" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "0.35rem", cursor: "pointer" }}>
                  <input
                    type="radio"
                    name="pdf-import-mode"
                    checked={importMode === "all"}
                    onChange={() => setImportMode("all")}
                  />
                  Import All Pages
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "0.35rem", cursor: "pointer" }}>
                  <input
                    type="radio"
                    name="pdf-import-mode"
                    checked={importMode === "range"}
                    onChange={() => setImportMode("range")}
                  />
                  Page Range
                </label>
              </div>

              {importMode === "range" && (
                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                  <label style={{ fontSize: "0.9rem" }}>From:</label>
                  <input
                    type="number"
                    min={1}
                    max={pdfInfo.numPages}
                    value={startPage}
                    onChange={(e) => setStartPage(Math.max(1, Math.min(pdfInfo.numPages, parseInt(e.target.value) || 1)))}
                    style={{
                      width: "60px",
                      padding: "0.25rem",
                      border: "1px solid var(--border-color, #ced4da)",
                      borderRadius: "4px",
                      backgroundColor: "var(--input-bg-color, #ffffff)",
                      color: "var(--text-primary-color, #1e1e1e)",
                      textAlign: "center",
                    }}
                  />
                  <label style={{ fontSize: "0.9rem" }}>To:</label>
                  <input
                    type="number"
                    min={startPage}
                    max={pdfInfo.numPages}
                    value={endPage}
                    onChange={(e) => setEndPage(Math.max(startPage, Math.min(pdfInfo.numPages, parseInt(e.target.value) || 1)))}
                    style={{
                      width: "60px",
                      padding: "0.25rem",
                      border: "1px solid var(--border-color, #ced4da)",
                      borderRadius: "4px",
                      backgroundColor: "var(--input-bg-color, #ffffff)",
                      color: "var(--text-primary-color, #1e1e1e)",
                      textAlign: "center",
                    }}
                  />
                </div>
              )}
            </div>

            {error && (
              <div
                style={{
                  padding: "0.5rem",
                  borderRadius: "4px",
                  backgroundColor: "rgba(225, 29, 72, 0.1)",
                  color: "#e11d48",
                  fontSize: "0.85rem",
                  marginBottom: "1rem",
                }}
              >
                {error}
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
              <button
                onClick={() => setPdfInfo(null)}
                disabled={loading}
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
                onClick={handleImport}
                disabled={loading}
                style={{
                  padding: "0.5rem 1rem",
                  border: "none",
                  backgroundColor: "var(--color-brand, #6366f1)",
                  color: "#ffffff",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontWeight: "bold",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.35rem",
                }}
              >
                {loading ? "Importing..." : "Import"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
