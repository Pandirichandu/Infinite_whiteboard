import React, { useState } from "react";
import { generateDiagram } from "../ai/aiHelper";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

interface AISidebarProps {
  isOpen: boolean;
  onClose: () => void;
  excalidrawAPI: ExcalidrawImperativeAPI;
}

export const AISidebar = ({ isOpen, onClose, excalidrawAPI }: AISidebarProps) => {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    setError(null);
    const apiKey = import.meta.env.VITE_OPENAI_API_KEY;

    if (!apiKey) {
      setError(
        "OpenAI API Key is missing. Please define VITE_OPENAI_API_KEY in your local .env file (e.g. .env.development)."
      );
      return;
    }

    if (!prompt.trim()) {
      setError("Please enter a prompt.");
      return;
    }

    setLoading(true);
    try {
      const newElements = await generateDiagram(prompt, apiKey);
      
      // Update scene with generated elements
      excalidrawAPI.updateScene({
        elements: [
          ...excalidrawAPI.getSceneElements(),
          ...newElements,
        ],
      });
      
      // Zoom and scroll to fit the newly generated elements
      excalidrawAPI.scrollToContent(newElements, { animate: true, fitToContent: true });
      
      setPrompt("");
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Failed to generate diagram.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        right: 0,
        top: 0,
        height: "100%",
        width: "360px",
        backgroundColor: "var(--island-bg-color, #ffffff)",
        borderLeft: "1px solid var(--border-color, #ced4da)",
        boxShadow: "-2px 0 12px rgba(0,0,0,0.15)",
        zIndex: 99999,
        padding: "1.5rem",
        display: "flex",
        flexDirection: "column",
        color: "var(--text-primary-color, #1e1e1e)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1.5rem",
        }}
      >
        <h3 style={{ margin: 0, fontSize: "1.2rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span>🤖</span> AI Diagram Generator
        </h3>
        <button
          onClick={onClose}
          style={{
            background: "none",
            border: "none",
            fontSize: "1.5rem",
            cursor: "pointer",
            color: "var(--text-primary-color, #1e1e1e)",
            opacity: 0.6,
          }}
        >
          &times;
        </button>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "1rem" }}>
        <p style={{ margin: 0, fontSize: "0.85rem", opacity: 0.8 }}>
          Describe the flowchart, process, or sequence you want to generate.
        </p>

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. Draw a user login sequence with 3 steps: 1. User enters email/password. 2. Server validates. 3. Redirect to dashboard."
          style={{
            width: "100%",
            height: "150px",
            padding: "0.75rem",
            borderRadius: "6px",
            border: "1px solid var(--border-color, #ced4da)",
            backgroundColor: "var(--input-bg-color, #ffffff)",
            color: "var(--text-primary-color, #1e1e1e)",
            fontFamily: "inherit",
            fontSize: "0.9rem",
            resize: "none",
          }}
          disabled={loading}
        />

        {error && (
          <div
            style={{
              padding: "0.75rem",
              borderRadius: "6px",
              backgroundColor: "rgba(225, 29, 72, 0.1)",
              color: "#e11d48",
              fontSize: "0.85rem",
              lineHeight: 1.4,
              border: "1px solid rgba(225, 29, 72, 0.2)",
            }}
          >
            {error}
          </div>
        )}

        <button
          onClick={handleGenerate}
          disabled={loading}
          style={{
            padding: "0.75rem",
            borderRadius: "6px",
            border: "none",
            backgroundColor: "var(--color-brand, #6366f1)",
            color: "#ffffff",
            fontWeight: "bold",
            cursor: loading ? "not-allowed" : "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            fontSize: "0.95rem",
            boxShadow: "0 2px 6px rgba(99, 102, 241, 0.3)",
          }}
        >
          {loading ? (
            <>
              <div
                style={{
                  width: "16px",
                  height: "16px",
                  border: "2px solid #ffffff",
                  borderTop: "2px solid transparent",
                  borderRadius: "50%",
                  animation: "spin 1s linear infinite",
                }}
              />
              Generating...
            </>
          ) : (
            "Generate Diagram"
          )}
        </button>
      </div>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};
