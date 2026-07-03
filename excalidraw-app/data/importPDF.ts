import { newElement, newImageElement } from "../../packages/element/src/newElement";
import type { ExcalidrawImperativeAPI, BinaryFiles } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement, FileId } from "../../packages/element/src/types";
import { randomId } from "@excalidraw/common";

const loadPdfJs = async () => {
  if ((window as any).pdfjsLib) {
    return (window as any).pdfjsLib;
  }

  // Load PDFJS from CDN
  const script = document.createElement("script");
  script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  document.head.appendChild(script);

  await new Promise((resolve, reject) => {
    script.onload = resolve;
    script.onerror = () => reject(new Error("Failed to load PDF.js library"));
  });

  const pdfjsLib = (window as any).pdfjsLib;
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  return pdfjsLib;
};

export interface PDFInfo {
  numPages: number;
  fileName: string;
  fileData: ArrayBuffer;
}

export const readPDFInfo = async (file: File): Promise<PDFInfo> => {
  const pdfjsLib = await loadPdfJs();
  const fileReader = new FileReader();

  const fileData = await new Promise<ArrayBuffer>((resolve, reject) => {
    fileReader.onload = () => resolve(fileReader.result as ArrayBuffer);
    fileReader.onerror = reject;
    fileReader.readAsArrayBuffer(file);
  });

  const loadingTask = pdfjsLib.getDocument({ data: fileData });
  const pdf = await loadingTask.promise;

  return {
    numPages: pdf.numPages,
    fileName: file.name,
    fileData,
  };
};

export const importPDFPages = async (
  pdfInfo: PDFInfo,
  pagesToImport: number[],
  excalidrawAPI: ExcalidrawImperativeAPI,
) => {
  const pdfjsLib = await loadPdfJs();
  const loadingTask = pdfjsLib.getDocument({ data: pdfInfo.fileData });
  const pdf = await loadingTask.promise;

  const appState = excalidrawAPI.getAppState();
  const zoomVal = appState.zoom.value;

  // Spatially place pages stacked vertically at the center of view
  let startX = (-appState.scrollX + window.innerWidth / 2) / zoomVal;
  let startY = (-appState.scrollY + window.innerHeight / 2) / zoomVal;

  const newElements: ExcalidrawElement[] = [];
  const newFiles: BinaryFiles = {};

  for (let i = 0; i < pagesToImport.length; i++) {
    const pageNum = pagesToImport[i];
    const page = await pdf.getPage(pageNum);

    // Standard high-quality render scale
    const viewport = page.getViewport({ scale: 1.5 });
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    if (!context) continue;

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    await page.render({
      canvasContext: context,
      viewport: viewport,
    }).promise;

    const dataURL = canvas.toDataURL("image/png");
    const fileId = `pdf-page-${randomId()}` as FileId;

    // Register file in Excalidraw files
    newFiles[fileId] = {
      id: fileId,
      dataURL: dataURL as any,
      mimeType: "image/png",
      created: Date.now(),
      lastRetrieved: Date.now(),
    };

    // Calculate dimensions in canvas
    const width = viewport.width / 1.5;
    const height = viewport.height / 1.5;

    const imageElement = newImageElement({
      type: "image",
      x: startX - width / 2,
      y: startY,
      width,
      height,
      fileId,
      status: "saved" as const,
    });

    // Add scale property for Excalidraw image type
    (imageElement as any).scale = [1, 1];

    newElements.push(imageElement);

    // Stack next page 40px below current page
    startY += height + 40;
  }

  // Update files registry and insert elements to scene
  excalidrawAPI.addFiles(Object.values(newFiles));
  excalidrawAPI.updateScene({
    elements: [...excalidrawAPI.getSceneElements(), ...newElements],
  });

  // Focus and fit newly imported pages
  excalidrawAPI.scrollToContent(newElements, { animate: true, fitToContent: true });
};
