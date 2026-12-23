import type { PDFPageProxy } from "pdfjs-dist";
import { readPoDocument, type PoDocument, type TextBox } from "./po-document";

/** pdfjs is loaded on demand, so it never runs during SSR. */
export async function loadPdfjs() {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjs;
}

/** A page's own text, positioned as fractions of the page so boxes scale with zoom. */
export async function pageTextBoxes(
  page: PDFPageProxy,
  transform: (m1: number[], m2: number[]) => number[],
): Promise<TextBox[]> {
  const base = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const runs: TextBox[] = [];
  for (const item of content.items) {
    if (!("str" in item) || !item.str.trim()) continue;
    const m = transform(base.transform, item.transform as number[]);
    const height = Math.hypot(m[2], m[3]);
    runs.push({
      str: item.str,
      x: m[4] / base.width,
      y: (m[5] - height) / base.height,
      w: item.width / base.width,
      h: (height * 1.2) / base.height,
    });
  }
  return runs;
}

/** Reads the uploaded PO on this device. Null for photos, scans and unfamiliar layouts. */
export async function readPoFile(file: File): Promise<PoDocument | null> {
  if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) return null;
  try {
    const pdfjs = await loadPdfjs();
    const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
    try {
      const doc = await task.promise;
      const pages: TextBox[][] = [];
      for (let n = 1; n <= Math.min(doc.numPages, 20); n++)
        pages.push(await pageTextBoxes(await doc.getPage(n), pdfjs.Util.transform));
      return readPoDocument(pages);
    } finally {
      void task.destroy();
    }
  } catch {
    return null;
  }
}
