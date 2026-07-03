import React from "react";

import { sceneCoordsToViewportCoords } from "@excalidraw/common";

import "./CollaboratorCursor.scss";

import type { Collaborator } from "../types";

interface CollaboratorCursorProps {
  collaborator: Collaborator;
  appState: any;
}

export const CollaboratorCursor = ({
  collaborator,
  appState,
}: CollaboratorCursorProps) => {
  const { pointer, username, color, avatarUrl, isTyping, userState } =
    collaborator;

  if (!pointer || pointer.renderCursor === false) {
    return null;
  }

  const coords = sceneCoordsToViewportCoords(
    {
      sceneX: pointer.x,
      sceneY: pointer.y,
    },
    appState,
  );

  const getInitials = (name: string | null | undefined) => {
    if (!name) {
      return "?";
    }
    const parts = name.split(" ");
    return parts
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  const cursorColor = color?.background || "#6366f1";
  const initials = getInitials(username);
  const isIdle = userState === "idle" || userState === "away";

  return (
    <div
      className={`collab-cursor ${isIdle ? "idle" : ""}`}
      style={
        {
          left: `${coords.x}px`,
          top: `${coords.y}px`,
          "--cursor-color": cursorColor,
        } as React.CSSProperties
      }
    >
      <svg
        className="cursor-arrow"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill={cursorColor}
        stroke="white"
        strokeWidth="2"
      >
        <path d="M5.64 4.636l12.728 12.728-4.242 1.414-2.829 5.657-5.657-19.8z" />
      </svg>
      <div className="cursor-label">
        <div className="cursor-avatar">
          {avatarUrl ? (
            <img src={avatarUrl} alt={username || "User"} />
          ) : (
            <span>{initials}</span>
          )}
        </div>
        <span className="cursor-name">{username || "Anonymous"}</span>
        {isTyping && <span className="cursor-typing">typing...</span>}
        {isIdle && <span className="cursor-idle">⏸ Away</span>}
      </div>
    </div>
  );
};
export default CollaboratorCursor;
