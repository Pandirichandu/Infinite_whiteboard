import { get, set, keys, del } from "idb-keyval";

import type { ExcalidrawElement } from "@excalidraw/element/types";

export interface Project {
  id: string;
  name: string;
  elements: ExcalidrawElement[];
  appState: any;
  updatedAt: number;
  thumbnail: string;
}

const PROJECT_PREFIX = "excalidraw-project-";

export const saveProject = async (
  id: string,
  name: string,
  elements: ExcalidrawElement[],
  appState: any,
  files: any = {},
): Promise<Project> => {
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
    console.error("Failed to generate thumbnail:", e);
  }

  const project: Project = {
    id,
    name: name || "Untitled Whiteboard",
    elements,
    appState,
    updatedAt: Date.now(),
    thumbnail,
  };
  await set(`${PROJECT_PREFIX}${id}`, project);
  return project;
};

export const loadProjects = async (): Promise<Project[]> => {
  try {
    const allKeys = await keys();
    const projectKeys = allKeys.filter(
      (key) => typeof key === "string" && key.startsWith(PROJECT_PREFIX),
    );
    const projects: Project[] = [];
    for (const key of projectKeys) {
      const proj = await get(key);
      if (proj) {
        projects.push(proj);
      }
    }
    return projects.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch (e) {
    console.error("Failed to load projects:", e);
    return [];
  }
};

export const deleteProject = async (id: string): Promise<void> => {
  await del(`${PROJECT_PREFIX}${id}`);
};
export default { saveProject, loadProjects, deleteProject };
