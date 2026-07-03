import type { ExcalidrawElement } from "@excalidraw/element/types";

export function exportToMermaid(
  elements: readonly ExcalidrawElement[],
): string {
  const lines = ["graph TD"];
  const active = elements.filter((el) => !el.isDeleted);

  const nodes = active.filter((el) =>
    ["rectangle", "ellipse", "diamond"].includes(el.type),
  );
  const arrows = active.filter((el) => el.type === "arrow");

  nodes.forEach((n: any, idx) => {
    const labelText = n.name || n.text || `Node_${idx + 1}`;
    const id = safeId(n.id);
    if (n.type === "diamond") {
      lines.push(`  ${id}{"${labelText}"}`);
    } else if (n.type === "ellipse") {
      lines.push(`  ${id}(("${labelText}"))`);
    } else {
      lines.push(`  ${id}["${labelText}"]`);
    }
  });

  arrows.forEach((arrow: any) => {
    if (arrow.startBinding && arrow.endBinding) {
      const fromId = safeId(arrow.startBinding.elementId);
      const toId = safeId(arrow.endBinding.elementId);
      const label = arrow.text ? `|"${arrow.text}"|` : "";
      lines.push(`  ${fromId} -->${label} ${toId}`);
    }
  });

  return lines.join("\n");
}

function safeId(id: string) {
  return `n${id.replace(/[^a-zA-Z0-9]/g, "_").slice(0, 8)}`;
}
