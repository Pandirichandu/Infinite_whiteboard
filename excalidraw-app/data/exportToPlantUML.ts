import type { ExcalidrawElement } from "@excalidraw/element/types";

export function exportToPlantUML(
  elements: readonly ExcalidrawElement[],
): string {
  const lines = ["@startuml", ""];
  const active = elements.filter((el) => !el.isDeleted);

  const nodes = active.filter((el) =>
    ["rectangle", "ellipse", "diamond"].includes(el.type),
  );
  const arrows = active.filter((el) => el.type === "arrow");

  nodes.forEach((n: any) => {
    const labelText = n.name || n.text || n.id.slice(0, 6);
    const id = safeId(n.id);
    if (n.type === "diamond") {
      lines.push(`class "${labelText}" as ${id} << (D,orchid) >>`);
    } else if (n.type === "ellipse") {
      lines.push(`usecase "${labelText}" as ${id}`);
    } else {
      lines.push(`rectangle "${labelText}" as ${id}`);
    }
  });

  arrows.forEach((arrow: any) => {
    if (arrow.startBinding && arrow.endBinding) {
      const fromId = safeId(arrow.startBinding.elementId);
      const toId = safeId(arrow.endBinding.elementId);
      const label = arrow.text ? ` : ${arrow.text}` : "";
      lines.push(`${fromId} --> ${toId}${label}`);
    }
  });

  lines.push("", "@enduml");
  return lines.join("\n");
}

function safeId(id: string) {
  return `n${id.replace(/[^a-zA-Z0-9]/g, "_").slice(0, 8)}`;
}
