import React, { useState, useEffect } from "react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "../../packages/element/src/types";

interface SlidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  excalidrawAPI: ExcalidrawImperativeAPI;
  elements: readonly ExcalidrawElement[];
}

export const SlidePanel = ({ isOpen, onClose, excalidrawAPI, elements }: SlidePanelProps) => {
  const [frames, setFrames] = useState<ExcalidrawElement[]>([]);
  const [isPresenting, setIsPresenting] = useState(false);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

  // Scan and filter for frame elements, sorted by their creation order or spatial position
  useEffect(() => {
    const frameElements = elements
      .filter((el) => el.type === "frame" && !el.isDeleted)
      .sort((a, b) => {
        // Sort spatially: left-to-right, then top-to-bottom
        if (Math.abs(a.y - b.y) < 50) {
          return a.x - b.x;
        }
        return a.y - b.y;
      });
    setFrames(frameElements);
  }, [elements]);

  const handleGoToSlide = (index: number) => {
    if (index < 0 || index >= frames.length) return;
    setCurrentSlideIndex(index);
    const frame = frames[index];
    excalidrawAPI.scrollToContent(frame, {
      animate: true,
      fitToContent: true,
      duration: 800,
    });
  };

  const handleNextSlide = () => {
    if (currentSlideIndex < frames.length - 1) {
      handleGoToSlide(currentSlideIndex + 1);
    }
  };

  const handlePrevSlide = () => {
    if (currentSlideIndex > 0) {
      handleGoToSlide(currentSlideIndex - 1);
    }
  };

  const handleStartPresentation = () => {
    if (frames.length === 0) return;
    setIsPresenting(true);
    handleGoToSlide(0);
  };

  const handleExitPresentation = () => {
    setIsPresenting(false);
  };

  // Listen to arrow keys during presentation mode
  useEffect(() => {
    if (!isPresenting) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "Space") {
        e.preventDefault();
        handleNextSlide();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrevSlide();
      } else if (e.key === "Escape") {
        e.preventDefault();
        handleExitPresentation();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPresenting, currentSlideIndex, frames]);

  if (!isOpen && !isPresenting) return null;

  return (
    <>
      {/* 1. Left Slides Sidebar */}
      {isOpen && !isPresenting && (
        <div
          style={{
            position: "fixed",
            left: 0,
            top: 0,
            height: "100%",
            width: "280px",
            backgroundColor: "var(--island-bg-color, #ffffff)",
            borderRight: "1px solid var(--border-color, #ced4da)",
            boxShadow: "2px 0 12px rgba(0,0,0,0.15)",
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
              <span>🖼️</span> Slide Deck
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

          <button
            onClick={handleStartPresentation}
            disabled={frames.length === 0}
            style={{
              padding: "0.6rem",
              borderRadius: "6px",
              border: "none",
              backgroundColor: "var(--color-brand, #6366f1)",
              color: "#ffffff",
              fontWeight: "bold",
              cursor: frames.length === 0 ? "not-allowed" : "pointer",
              marginBottom: "1rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
              fontSize: "0.9rem",
              opacity: frames.length === 0 ? 0.6 : 1,
            }}
          >
            <span>▶️</span> Present Slideshow
          </button>

          <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {frames.length === 0 ? (
              <div style={{ textAlign: "center", padding: "2rem 0", opacity: 0.6, fontSize: "0.85rem" }}>
                No frames found on canvas. Use the Frame tool to create slides!
              </div>
            ) : (
              frames.map((frame, index) => (
                <div
                  key={frame.id}
                  onClick={() => handleGoToSlide(index)}
                  style={{
                    padding: "0.75rem",
                    borderRadius: "6px",
                    border: "1px solid var(--border-color, #ced4da)",
                    backgroundColor: "var(--input-bg-color, #ffffff)",
                    cursor: "pointer",
                    transition: "all 0.2s",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    fontSize: "0.9rem",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = "var(--color-brand, #6366f1)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = "var(--border-color, #ced4da)";
                  }}
                >
                  <div
                    style={{
                      width: "24px",
                      height: "24px",
                      borderRadius: "4px",
                      backgroundColor: "rgba(99, 102, 241, 0.1)",
                      color: "var(--color-brand, #6366f1)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: "bold",
                      fontSize: "0.8rem",
                    }}
                  >
                    {index + 1}
                  </div>
                  <div style={{ fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>
                    {(frame as any).name || `Slide ${index + 1}`}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 2. Presentation Controls Dashboard */}
      {isPresenting && (
        <div
          style={{
            position: "fixed",
            bottom: "30px",
            left: "50%",
            transform: "translateX(-50%)",
            backgroundColor: "rgba(30, 30, 30, 0.95)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: "50px",
            padding: "0.5rem 1.5rem",
            display: "flex",
            alignItems: "center",
            gap: "1.5rem",
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
            zIndex: 100000,
            backdropFilter: "blur(8px)",
            color: "#ffffff",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <span style={{ fontSize: "1.1rem" }}>🖼️</span>
            <span style={{ fontSize: "0.9rem", fontWeight: "bold" }}>
              {(frames[currentSlideIndex] as any)?.name || `Slide ${currentSlideIndex + 1}`}
            </span>
            <span style={{ opacity: 0.5, fontSize: "0.8rem", marginLeft: "0.25rem" }}>
              ({currentSlideIndex + 1} of {frames.length})
            </span>
          </div>

          <div style={{ width: "1px", height: "20px", backgroundColor: "rgba(255,255,255,0.2)" }} />

          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              onClick={handlePrevSlide}
              disabled={currentSlideIndex === 0}
              style={{
                background: "none",
                border: "none",
                color: "#ffffff",
                fontSize: "1.2rem",
                cursor: currentSlideIndex === 0 ? "not-allowed" : "pointer",
                opacity: currentSlideIndex === 0 ? 0.3 : 0.8,
              }}
              title="Previous Slide (Left Arrow)"
            >
              ⬅️
            </button>
            <button
              onClick={handleNextSlide}
              disabled={currentSlideIndex === frames.length - 1}
              style={{
                background: "none",
                border: "none",
                color: "#ffffff",
                fontSize: "1.2rem",
                cursor: currentSlideIndex === frames.length - 1 ? "not-allowed" : "pointer",
                opacity: currentSlideIndex === frames.length - 1 ? 0.3 : 0.8,
              }}
              title="Next Slide (Right Arrow / Space)"
            >
              ➡️
            </button>
          </div>

          <div style={{ width: "1px", height: "20px", backgroundColor: "rgba(255,255,255,0.2)" }} />

          <button
            onClick={handleExitPresentation}
            style={{
              padding: "0.35rem 0.75rem",
              borderRadius: "20px",
              border: "none",
              backgroundColor: "rgba(255, 255, 255, 0.15)",
              color: "#ffffff",
              fontSize: "0.8rem",
              fontWeight: "bold",
              cursor: "pointer",
              transition: "background 0.2s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "rgba(225, 29, 72, 0.8)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "rgba(255, 255, 255, 0.15)";
            }}
          >
            Exit Show
          </button>
        </div>
      )}
    </>
  );
};
