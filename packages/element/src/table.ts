import { newElement, newTextElement, newLinearElement } from "./newElement";
import type { ExcalidrawElement } from "./types";
import { randomId } from "@excalidraw/common";

export interface TableConfig {
  rows: number;
  cols: number;
  colWidth: number;
  rowHeight: number;
}

export const createTable = (
  x: number,
  y: number,
  cols: number,
  rows: number,
  colWidth = 120,
  rowHeight = 40,
  cellValues: Record<string, string> = {},
): ExcalidrawElement[] => {
  const groupId = `table-group-${randomId()}`;
  const width = cols * colWidth;
  const height = rows * rowHeight;
  const elements: ExcalidrawElement[] = [];

  // 1. Outer border rectangle
  const border = newElement({
    type: "rectangle",
    x,
    y,
    width,
    height,
    strokeColor: "#1c7ed6",
    backgroundColor: "transparent",
    fillStyle: "solid",
    roughness: 0,
    strokeWidth: 2,
    groupIds: [groupId],
  });

  // Inject table metadata into customData
  (border as any).customData = {
    isTableBorder: true,
    tableGroupId: groupId,
    rows,
    cols,
    colWidth,
    rowHeight,
  };
  elements.push(border);

  // 2. Vertical lines
  for (let i = 1; i < cols; i++) {
    const lx = x + i * colWidth;
    const vLine = newLinearElement({
      type: "line",
      x: lx,
      y,
      width: 0,
      height,
      points: [
        [0, 0] as any,
        [0, height] as any,
      ],
      strokeColor: "#ced4da",
      strokeWidth: 1,
      roughness: 0,
      groupIds: [groupId],
    });
    (vLine as any).customData = { isTableGridLine: true, tableGroupId: groupId };
    elements.push(vLine);
  }

  // 3. Horizontal lines
  for (let j = 1; j < rows; j++) {
    const ly = y + j * rowHeight;
    const hLine = newLinearElement({
      type: "line",
      x,
      y: ly,
      width,
      height: 0,
      points: [
        [0, 0] as any,
        [width, 0] as any,
      ],
      strokeColor: "#ced4da",
      strokeWidth: 1,
      roughness: 0,
      groupIds: [groupId],
    });
    (hLine as any).customData = { isTableGridLine: true, tableGroupId: groupId };
    elements.push(hLine);
  }

  // 4. Text cells
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = x + c * colWidth;
      const cy = y + r * rowHeight;
      const cellKey = `${r},${c}`;
      const defaultText = cellValues[cellKey] ?? `Cell ${r + 1},${c + 1}`;

      const cellText = newTextElement({
        text: defaultText,
        x: cx + 8,
        y: cy + (rowHeight - 16) / 2,
        width: colWidth - 16,
        fontSize: 14,
        fontFamily: 1,
        textAlign: "center",
        verticalAlign: "middle",
        groupIds: [groupId],
      });

      (cellText as any).customData = {
        isTableCell: true,
        row: r,
        col: c,
        tableGroupId: groupId,
      };
      elements.push(cellText);
    }
  }

  return elements;
};

export const findTableBorder = (
  elements: readonly ExcalidrawElement[],
  tableGroupId: string,
): ExcalidrawElement | null => {
  return (
    elements.find(
      (el) =>
        el.customData?.isTableBorder &&
        el.customData?.tableGroupId === tableGroupId,
    ) || null
  );
};

export const getTableCellsMap = (
  elements: readonly ExcalidrawElement[],
  tableGroupId: string,
): Record<string, string> => {
  const cellsMap: Record<string, string> = {};
  elements.forEach((el) => {
    if (
      el.type === "text" &&
      el.customData?.isTableCell &&
      el.customData?.tableGroupId === tableGroupId
    ) {
      const row = el.customData.row;
      const col = el.customData.col;
      cellsMap[`${row},${col}`] = (el as any).text || "";
    }
  });
  return cellsMap;
};

export const modifyTable = (
  allElements: readonly ExcalidrawElement[],
  tableGroupId: string,
  action: "addRow" | "addColumn" | "deleteRow" | "deleteColumn",
): ExcalidrawElement[] => {
  const border = findTableBorder(allElements, tableGroupId);
  if (!border) {
    return [...allElements];
  }

  const { rows, cols, colWidth, rowHeight } = border.customData as any;
  const x = border.x;
  const y = border.y;

  const cellValues = getTableCellsMap(allElements, tableGroupId);

  let newRows = rows;
  let newCols = cols;
  const newCellValues: Record<string, string> = {};

  if (action === "addRow") {
    newRows = rows + 1;
    // Keep old values
    Object.keys(cellValues).forEach((key) => {
      newCellValues[key] = cellValues[key];
    });
  } else if (action === "addColumn") {
    newCols = cols + 1;
    Object.keys(cellValues).forEach((key) => {
      newCellValues[key] = cellValues[key];
    });
  } else if (action === "deleteRow" && rows > 1) {
    newRows = rows - 1;
    // Keep values except last row
    Object.keys(cellValues).forEach((key) => {
      const [r, c] = key.split(",").map(Number);
      if (r < newRows) {
        newCellValues[`${r},${c}`] = cellValues[key];
      }
    });
  } else if (action === "deleteColumn" && cols > 1) {
    newCols = cols - 1;
    // Keep values except last column
    Object.keys(cellValues).forEach((key) => {
      const [r, c] = key.split(",").map(Number);
      if (c < newCols) {
        newCellValues[`${r},${c}`] = cellValues[key];
      }
    });
  } else {
    // No-op
    return [...allElements];
  }

  // Generate new table elements
  const newTableElements = createTable(
    x,
    y,
    newCols,
    newRows,
    colWidth,
    rowHeight,
    newCellValues,
  );

  // Filter out old table elements that share this tableGroupId
  const remainingElements = allElements.filter(
    (el) => el.customData?.tableGroupId !== tableGroupId,
  );

  return [...remainingElements, ...newTableElements];
};
