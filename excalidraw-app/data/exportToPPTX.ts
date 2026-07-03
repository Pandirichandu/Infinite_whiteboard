import pptxgen from "pptxgenjs";

export async function exportToPPTX(
  excalidrawAPI: any,
  filename = "whiteboard",
  slideTitle = "Project Whiteboard",
  searchable = true,
) {
  const pptx = new pptxgen();
  pptx.layout = "LAYOUT_WIDE";

  const slide = pptx.addSlide();

  const canvas = await excalidrawAPI.exportToCanvas({
    elements: excalidrawAPI.getSceneElements(),
    appState: excalidrawAPI.getAppState(),
    files: excalidrawAPI.getFiles(),
    scale: 2,
  });

  const imgData = canvas.toDataURL("image/png");

  slide.addImage({
    data: imgData,
    x: 0,
    y: 0,
    w: 13.33,
    h: 7.5,
  });

  if (searchable) {
    const textElements = excalidrawAPI
      .getSceneElements()
      .filter((el: any) => el.type === "text" && !el.isDeleted);

    const elements = excalidrawAPI
      .getSceneElements()
      .filter((el: any) => !el.isDeleted);
    if (elements.length > 0) {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      elements.forEach((el: any) => {
        minX = Math.min(minX, el.x);
        minY = Math.min(minY, el.y);
        maxX = Math.max(maxX, el.x + el.width);
        maxY = Math.max(maxY, el.y + el.height);
      });
      const sceneW = maxX - minX || 800;
      const sceneH = maxY - minY || 600;

      textElements.forEach((el: any) => {
        const relX = (el.x - minX) / sceneW;
        const relY = (el.y - minY) / sceneH;
        const relW = el.width / sceneW;
        const relH = el.height / sceneH;

        slide.addText(el.text, {
          x: relX * 13.33,
          y: relY * 7.5,
          w: Math.max(relW * 13.33, 1),
          h: Math.max(relH * 7.5, 0.4),
          fontSize: Math.max(Math.round(el.fontSize * (7.5 / sceneH) * 72), 8),
          color: "000000",
          hidden: true,
        } as any);
      });
    }
  }

  pptx.writeFile({ fileName: `${filename}.pptx` });
}
