import {
  newElement,
  newTextElement,
  newArrowElement,
} from "@excalidraw/element";
import type { ExcalidrawElement } from "@excalidraw/element/types";

interface SimpleNode {
  id: string;
  type: "rectangle" | "ellipse" | "diamond" | "text";
  x: number;
  y: number;
  width: number;
  height: number;
  text?: string;
  backgroundColor?: string;
  strokeColor?: string;
}

interface SimpleArrow {
  id: string;
  type: "arrow";
  from: string;
  to: string;
  text?: string;
}

type SimpleElement = SimpleNode | SimpleArrow;

export const generateDiagram = async (
  prompt: string,
  apiKey: string,
): Promise<readonly ExcalidrawElement[]> => {
  const systemPrompt = `You are a professional diagram generator. You convert a user's natural language request into a beautifully formatted flowchart/diagram represented as a JSON array of simplified Excalidraw elements.

You can generate the following element types:
1. Nodes ("rectangle", "ellipse", "diamond"):
   - id: string (unique identifier, e.g., "node1")
   - type: "rectangle" | "ellipse" | "diamond"
   - x: number (horizontal center position, try spacing them out nicely, e.g. 100, 300, 500)
   - y: number (vertical center position)
   - width: number (typically 120-180)
   - height: number (typically 60-100)
   - text: string (optional, text label inside the node)
   - backgroundColor: string (optional, HSL or hex color, choose modern, pastel colors matching Excalidraw aesthetic, e.g. "#e3faf2", "#e8f7ff", "#fff3bf")
   - strokeColor: string (optional, darker shade of the color matching Excalidraw aesthetic, e.g. "#0ca678", "#1971c2", "#f59f00")

2. Arrows ("arrow"):
   - id: string (unique identifier, e.g. "arrow1")
   - type: "arrow"
   - from: string (id of the source node)
   - to: string (id of the target node)
   - text: string (optional, text label on/near the arrow)

Make sure layout coordinates are clear and nodes do not overlap.
Return ONLY a valid JSON array of these elements. Do not include markdown code block quotes, explanation text, or anything else outside the JSON array.`;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      temperature: 0.2,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData?.error?.message || `API error: ${response.statusText}`,
    );
  }

  const result = await response.json();
  const content = result.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("No response content from OpenAI API");
  }

  // Parse the JSON object. Since we specified json_object format, it might be wrapped in a key
  const parsedObj = JSON.parse(content);
  let elementsArray: SimpleElement[] = [];

  if (Array.isArray(parsedObj)) {
    elementsArray = parsedObj;
  } else if (parsedObj.elements && Array.isArray(parsedObj.elements)) {
    elementsArray = parsedObj.elements;
  } else if (parsedObj.diagram && Array.isArray(parsedObj.diagram)) {
    elementsArray = parsedObj.diagram;
  } else {
    // Try to find any array inside the parsed object
    const foundArray = Object.values(parsedObj).find(Array.isArray);
    if (foundArray) {
      elementsArray = foundArray as SimpleElement[];
    } else {
      throw new Error("Could not extract elements array from API response");
    }
  }

  const generatedElements: ExcalidrawElement[] = [];
  const nodeMap = new Map<string, ExcalidrawElement>();

  // 1. Process all nodes first
  for (const item of elementsArray) {
    if (item.type !== "arrow") {
      // Calculate top-left from center coordinate for Excalidraw
      const width = item.width || 120;
      const height = item.height || 60;
      const x = item.x - width / 2;
      const y = item.y - height / 2;

      const elementProps = {
        type: item.type,
        x,
        y,
        width,
        height,
        backgroundColor: item.backgroundColor || "transparent",
        strokeColor: item.strokeColor || "#1e1e1e",
        fillStyle: "hachure" as const,
        roughness: 1,
        strokeWidth: 2,
        roundness: { type: 3 as const }, // Standard rounded border
      };

      const node = newElement(elementProps as any);

      generatedElements.push(node);
      nodeMap.set(item.id, node);

      // If text exists, create a bound text label
      if (item.text) {
        const textElement = newTextElement({
          text: item.text,
          fontSize: 16,
          fontFamily: 1, // Hand-drawn font
          textAlign: "center",
          verticalAlign: "middle",
          x: x + 10,
          y: y + height / 2 - 10,
          width: width - 20,
          containerId: node.id,
        });

        // Mutate node to link it to the text element
        (node as any).boundElements = [
          ...(node.boundElements || []),
          { type: "text", id: textElement.id },
        ];

        generatedElements.push(textElement);
      }
    }
  }

  // 2. Process all arrows
  for (const item of elementsArray) {
    if (item.type === "arrow") {
      const fromNode = nodeMap.get(item.from);
      const toNode = nodeMap.get(item.to);

      if (fromNode && toNode) {
        // Calculate centers
        const fromCenterX = fromNode.x + fromNode.width / 2;
        const fromCenterY = fromNode.y + fromNode.height / 2;
        const toCenterX = toNode.x + toNode.width / 2;
        const toCenterY = toNode.y + toNode.height / 2;

        // Create line from start to end (relative coordinates)
        const arrow = newArrowElement({
          type: "arrow",
          x: fromCenterX,
          y: fromCenterY,
          width: Math.abs(toCenterX - fromCenterX),
          height: Math.abs(toCenterY - fromCenterY),
          points: [[0, 0] as any, [toCenterX - fromCenterX, toCenterY - fromCenterY] as any],
          strokeColor: "#1e1e1e",
          strokeWidth: 2,
        });

        // Set bindings so they stick together
        (arrow as any).startBinding = {
          elementId: fromNode.id,
          focus: 0,
          gap: 4,
        };
        (arrow as any).endBinding = {
          elementId: toNode.id,
          focus: 0,
          gap: 4,
        };

        // Mutate bound nodes
        (fromNode as any).boundElements = [
          ...(fromNode.boundElements || []),
          { type: "arrow", id: arrow.id },
        ];
        (toNode as any).boundElements = [
          ...(toNode.boundElements || []),
          { type: "arrow", id: arrow.id },
        ];

        generatedElements.push(arrow);

        // If there's text on the arrow, place a label at the midpoint
        if (item.text) {
          const midX = (fromCenterX + toCenterX) / 2;
          const midY = (fromCenterY + toCenterY) / 2;
          const label = newTextElement({
            text: item.text,
            fontSize: 14,
            fontFamily: 1,
            x: midX - 50,
            y: midY - 10,
            width: 100,
            textAlign: "center",
          });
          generatedElements.push(label);
        }
      }
    }
  }

  return generatedElements;
};
