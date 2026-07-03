import { get, set } from "idb-keyval";

import type { ExcalidrawElement } from "@excalidraw/element/types";

import type { AppState } from "../../packages/excalidraw/types";

export interface Version {
  id: string;
  projectId: string;
  timestamp: number;
  label: string;
  elements: readonly ExcalidrawElement[];
  appState: Partial<AppState>;
  thumbnail: string;
}

export const getVersionsKey = (projectId: string) =>
  `excalidraw-versions-${projectId}`;

export const loadVersions = async (projectId: string): Promise<Version[]> => {
  if (!projectId) {
    return [];
  }
  const list = await get<Version[]>(getVersionsKey(projectId));
  return (list || []).sort((a, b) => b.timestamp - a.timestamp);
};

export const saveVersion = async (
  projectId: string,
  elements: readonly ExcalidrawElement[],
  appState: Partial<AppState>,
  files: any = {},
  label: string = "Auto-save",
): Promise<Version> => {
  let thumbnail = "";
  try {
    const { exportToCanvas } = await import("@excalidraw/utils");
    const activeElements = elements.filter((el) => !el.isDeleted);
    if (activeElements.length > 0) {
      const canvas = await exportToCanvas({
        elements: activeElements,
        appState: {
          exportBackground: true,
          viewBackgroundColor: appState.viewBackgroundColor || "#ffffff",
        },
        files: files || {},
        maxWidthOrHeight: 220,
      });
      thumbnail = canvas.toDataURL("image/webp", 0.7);
    }
  } catch (e) {
    console.error("Failed to generate thumbnail for version:", e);
  }

  const versions = await loadVersions(projectId);

  const newVersion: Version = {
    id: `ver-${Date.now()}-${Math.random()}`,
    projectId,
    timestamp: Date.now(),
    label,
    elements: JSON.parse(JSON.stringify(elements)),
    appState: {
      viewBackgroundColor: appState.viewBackgroundColor,
      theme: appState.theme,
    },
    thumbnail,
  };

  const updatedVersions = [newVersion, ...versions].slice(0, 50);
  await set(getVersionsKey(projectId), updatedVersions);
  return newVersion;
};

export const deleteVersion = async (
  projectId: string,
  versionId: string,
): Promise<Version[]> => {
  const versions = await loadVersions(projectId);
  const updatedVersions = versions.filter((v) => v.id !== versionId);
  await set(getVersionsKey(projectId), updatedVersions);
  return updatedVersions;
};
