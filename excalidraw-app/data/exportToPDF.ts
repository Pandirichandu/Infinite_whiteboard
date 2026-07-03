import { jsPDF } from "jspdf";

export async function exportToPDF(
  excalidrawAPI: any,
  filename = "whiteboard",
  highQuality = false,
) {
  const scale = highQuality ? 3 : 1.5;
  const canvas = await excalidrawAPI.exportToCanvas({
    elements: excalidrawAPI.getSceneElements(),
    appState: {
      ...excalidrawAPI.getAppState(),
      exportWithDarkMode: false,
    },
    files: excalidrawAPI.getFiles(),
    scale,
  });

  const isLandscape = canvas.width > canvas.height;

  const pdf = new jsPDF({
    orientation: isLandscape ? "landscape" : "portrait",
    unit: "px",
    format: [canvas.width / scale, canvas.height / scale],
  });

  const imgData = canvas.toDataURL("image/png", 1.0);
  pdf.addImage(
    imgData,
    "PNG",
    0,
    0,
    canvas.width / scale,
    canvas.height / scale,
  );
  pdf.save(`${filename}.pdf`);
}
