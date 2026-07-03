import React, { useState, useEffect, useRef } from "react";
import { newElement } from "../../packages/element/src/newElement";
import { newElementWith } from "../../packages/element/src/mutateElement";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "../../packages/element/src/types";

interface CommentsUIProps {
  excalidrawAPI: ExcalidrawImperativeAPI;
  isPlacingComment: boolean;
  setIsPlacingComment: (placing: boolean) => void;
  elements: readonly ExcalidrawElement[];
}

interface Reply {
  id: string;
  author: string;
  timestamp: number;
  text: string;
}

export const CommentsUI = ({
  excalidrawAPI,
  isPlacingComment,
  setIsPlacingComment,
  elements,
}: CommentsUIProps) => {
  const [activePin, setActivePin] = useState<ExcalidrawElement | null>(null);
  const [newCommentText, setNewCommentText] = useState("");
  const [isNewCommentModalOpen, setIsNewCommentModalOpen] = useState(false);
  const [clickCoords, setClickCoords] = useState<{ x: number; y: number } | null>(null);

  const [replyText, setReplyText] = useState("");

  const cardRef = useRef<HTMLDivElement | null>(null);

  // 1. Detect click on canvas when placing comment is active
  useEffect(() => {
    if (!isPlacingComment) return;

    const handleCanvasClick = (e: MouseEvent) => {
      // Ignore if clicking on UI overlays
      if ((e.target as HTMLElement).closest(".excalidraw-ui-top-right") || 
          (e.target as HTMLElement).closest(".CommentsUI-modal")) {
        return;
      }

      const appState = excalidrawAPI.getAppState();
      const zoomVal = appState.zoom.value;

      // Convert screen click to canvas coordinate
      const x = (e.clientX - appState.scrollX) / zoomVal;
      const y = (e.clientY - appState.scrollY) / zoomVal;

      setClickCoords({ x, y });
      setIsNewCommentModalOpen(true);
      setIsPlacingComment(false);
    };

    window.addEventListener("click", handleCanvasClick, true);
    return () => window.removeEventListener("click", handleCanvasClick, true);
  }, [isPlacingComment, excalidrawAPI, setIsPlacingComment]);

  // 2. Detect click on existing comment pins
  useEffect(() => {
    const appState = excalidrawAPI.getAppState();
    if (!appState || !appState.selectedElementIds) return;

    const selectedIds = Object.keys(appState.selectedElementIds).filter(
      (id) => appState.selectedElementIds[id],
    );

    if (selectedIds.length === 1) {
      const selectedEl = elements.find((el) => el.id === selectedIds[0]);
      if (selectedEl && selectedEl.customData?.isCommentPin) {
        setActivePin(selectedEl);
        return;
      }
    }

    // Hide active pin if we click away
    const handleOutsideClick = (e: MouseEvent) => {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
        setActivePin(null);
      }
    };
    window.addEventListener("mousedown", handleOutsideClick);
    return () => window.removeEventListener("mousedown", handleOutsideClick);
  }, [elements, excalidrawAPI]);

  const handleCreateCommentPin = () => {
    if (!clickCoords || !newCommentText.trim()) return;

    const username = localStorage.getItem("excalidraw-username") || "Anonymous";

    const pin = newElement({
      type: "rectangle",
      x: clickCoords.x - 14,
      y: clickCoords.y - 14,
      width: 28,
      height: 28,
      strokeColor: "#fab005",
      backgroundColor: "#ffec99",
      fillStyle: "solid",
      roughness: 0,
      strokeWidth: 2,
      roundness: { type: 3 }, // Circle shape
    });

    (pin as any).customData = {
      isCommentPin: true,
      author: username,
      timestamp: Date.now(),
      text: newCommentText,
      replies: [],
    };

    excalidrawAPI.updateScene({
      elements: [...excalidrawAPI.getSceneElements(), pin],
    });

    setNewCommentText("");
    setIsNewCommentModalOpen(false);
    setClickCoords(null);
  };

  const handleAddReply = () => {
    if (!activePin || !replyText.trim()) return;

    const username = localStorage.getItem("excalidraw-username") || "Anonymous";

    const newReply: Reply = {
      id: `reply-${Date.now()}`,
      author: username,
      timestamp: Date.now(),
      text: replyText,
    };

    const updatedElements = excalidrawAPI.getSceneElements().map((el) => {
      if (el.id === activePin.id) {
        return newElementWith(el, {
          customData: {
            ...(el.customData || {}),
            replies: [...((el.customData as any)?.replies || []), newReply],
          },
        });
      }
      return el;
    });

    excalidrawAPI.updateScene({
      elements: updatedElements,
    });

    // Update locally displayed active pin state
    setActivePin({
      ...activePin,
      customData: {
        ...(activePin.customData || {}),
        replies: [...((activePin.customData as any)?.replies || []), newReply],
      },
    });
    setReplyText("");
  };

  const handleResolveComment = () => {
    if (!activePin) return;

    // Delete comment pin element
    const updatedElements = excalidrawAPI.getSceneElements().map((el) => {
      if (el.id === activePin.id) {
        return newElementWith(el, { isDeleted: true });
      }
      return el;
    });

    excalidrawAPI.updateScene({
      elements: updatedElements,
    });

    setActivePin(null);
  };

  // Position comments floating card in screen space relative to active pin
  const getCardStyle = (): React.CSSProperties => {
    if (!activePin) return { display: "none" };

    const appState = excalidrawAPI.getAppState();
    const zoomVal = appState.zoom.value;

    const screenX = activePin.x * zoomVal + appState.scrollX;
    const screenY = activePin.y * zoomVal + appState.scrollY;

    return {
      position: "fixed",
      left: `${screenX + 40}px`,
      top: `${screenY - 20}px`,
      width: "280px",
      backgroundColor: "var(--island-bg-color, #ffffff)",
      border: "1px solid var(--border-color, #ced4da)",
      borderRadius: "8px",
      boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
      zIndex: 10000,
      padding: "1rem",
      color: "var(--text-primary-color, #1e1e1e)",
      fontSize: "0.85rem",
      maxHeight: "350px",
      display: "flex",
      flexDirection: "column",
    };
  };

  return (
    <>
      {/* 1. Placing comment pin cursor overlay */}
      {isPlacingComment && (
        <div
          style={{
            position: "fixed",
            left: 0,
            top: 0,
            width: "100%",
            height: "100%",
            cursor: "cell",
            zIndex: 9998,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              position: "fixed",
              bottom: "20px",
              left: "50%",
              transform: "translateX(-50%)",
              backgroundColor: "rgba(30, 30, 30, 0.8)",
              color: "#ffffff",
              padding: "0.5rem 1rem",
              borderRadius: "20px",
              fontSize: "0.85rem",
              pointerEvents: "auto",
            }}
          >
            Click anywhere on the whiteboard to place a comment pin
          </div>
        </div>
      )}

      {/* 2. New Comment Modal */}
      {isNewCommentModalOpen && (
        <div
          className="CommentsUI-modal"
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
              padding: "1.25rem",
              width: "300px",
              boxShadow: "0 4px 16px rgba(0,0, 0, 0.15)",
              color: "var(--text-primary-color, #1e1e1e)",
            }}
          >
            <h3 style={{ margin: "0 0 0.75rem 0", fontSize: "1.1rem" }}>Add Comment</h3>
            <textarea
              value={newCommentText}
              onChange={(e) => setNewCommentText(e.target.value)}
              placeholder="Type your comment..."
              style={{
                width: "100%",
                height: "80px",
                padding: "0.5rem",
                borderRadius: "4px",
                border: "1px solid var(--border-color, #ced4da)",
                backgroundColor: "var(--input-bg-color, #ffffff)",
                color: "var(--text-primary-color, #1e1e1e)",
                resize: "none",
                fontFamily: "inherit",
                fontSize: "0.85rem",
                marginBottom: "1rem",
              }}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
              <button
                onClick={() => {
                  setIsNewCommentModalOpen(false);
                  setClickCoords(null);
                }}
                style={{
                  padding: "0.4rem 0.8rem",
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
                onClick={handleCreateCommentPin}
                style={{
                  padding: "0.4rem 0.8rem",
                  border: "none",
                  backgroundColor: "var(--color-brand, #6366f1)",
                  color: "#ffffff",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontWeight: "bold",
                }}
              >
                Post
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Floating Threaded Comment Card */}
      {activePin && (
        <div ref={cardRef} style={getCardStyle()}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "0.75rem",
              borderBottom: "1px solid var(--border-color, #ced4da)",
              paddingBottom: "0.35rem",
            }}
          >
            <span style={{ fontWeight: "bold" }}>Threaded Comments</span>
            <button
              onClick={handleResolveComment}
              style={{
                backgroundColor: "transparent",
                border: "none",
                color: "var(--color-brand-danger, #e11d48)",
                cursor: "pointer",
                fontWeight: "bold",
                fontSize: "0.8rem",
              }}
            >
              Resolve
            </button>
          </div>

          {/* Comment Thread List */}
          <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "0.75rem" }}>
            {/* Initial Comment */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", opacity: 0.7, marginBottom: "0.15rem" }}>
                <span style={{ fontWeight: "bold" }}>{activePin.customData?.author}</span>
                <span>{new Date(activePin.customData?.timestamp).toLocaleDateString()}</span>
              </div>
              <div style={{ lineHeight: 1.3 }}>{activePin.customData?.text}</div>
            </div>

            {/* Replies */}
            {activePin.customData?.replies?.map((reply: Reply) => (
              <div key={reply.id} style={{ paddingLeft: "0.75rem", borderLeft: "2px solid var(--color-brand, #6366f1)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", opacity: 0.7, marginBottom: "0.15rem" }}>
                  <span style={{ fontWeight: "bold" }}>{reply.author}</span>
                  <span>{new Date(reply.timestamp).toLocaleDateString()}</span>
                </div>
                <div style={{ lineHeight: 1.3 }}>{reply.text}</div>
              </div>
            ))}
          </div>

          {/* Reply Form */}
          <div style={{ display: "flex", gap: "0.35rem", marginTop: "auto" }}>
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write a reply..."
              onKeyDown={(e) => e.key === "Enter" && handleAddReply()}
              style={{
                flex: 1,
                padding: "0.35rem 0.5rem",
                borderRadius: "4px",
                border: "1px solid var(--border-color, #ced4da)",
                backgroundColor: "var(--input-bg-color, #ffffff)",
                color: "var(--text-primary-color, #1e1e1e)",
                fontSize: "0.8rem",
              }}
            />
            <button
              onClick={handleAddReply}
              style={{
                padding: "0.35rem 0.75rem",
                border: "none",
                backgroundColor: "var(--color-brand, #6366f1)",
                color: "#ffffff",
                borderRadius: "4px",
                cursor: "pointer",
                fontWeight: "bold",
                fontSize: "0.8rem",
              }}
            >
              Reply
            </button>
          </div>
        </div>
      )}
    </>
  );
};
