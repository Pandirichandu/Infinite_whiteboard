import React, { useMemo } from "react";
import { getCommonBounds } from "@excalidraw/element";
import { sceneCoordsToViewportCoords } from "@excalidraw/common";

import type { NonDeletedExcalidrawElement } from "@excalidraw/element/types";

import "./FloatingContextBar.scss";

import type { AppClassProperties, UIAppState } from "../../types";

interface FloatingContextBarProps {
  app: AppClassProperties;
  appState: UIAppState;
  elements: readonly NonDeletedExcalidrawElement[];
  children: React.ReactNode;
}

export const FloatingContextBar = ({
  app,
  appState,
  elements,
  children,
}: FloatingContextBarProps) => {
  const selectedElements = useMemo(() => {
    return (elements || []).filter(
      (el) => appState?.selectedElementIds?.[el.id],
    );
  }, [elements, appState?.selectedElementIds]);

  if (
    selectedElements.length === 0 ||
    appState?.viewModeEnabled ||
    !app?.state?.zoom ||
    typeof app.state.scrollX !== "number" ||
    typeof app.state.scrollY !== "number" ||
    typeof appState.offsetLeft !== "number" ||
    typeof appState.offsetTop !== "number"
  ) {
    return null;
  }

  // Calculate bounding box in scene coords
  const [minX, minY, maxX] = getCommonBounds(selectedElements);

  // Convert to viewport coords
  // Center horizontally relative to bounds
  const centerX = (minX + maxX) / 2;

  const { x: viewX, y: viewY } = sceneCoordsToViewportCoords(
    { sceneX: centerX, sceneY: minY },
    app.state,
  );

  const left = viewX - appState.offsetLeft;
  const top = viewY - appState.offsetTop;

  return (
    <div
      className="floating-context-bar"
      style={{
        left: `${left}px`,
        top: `${top - 8}px`, // Place it 8px above selection box
      }}
    >
      <div className="floating-context-bar__content">{children}</div>
    </div>
  );
};
