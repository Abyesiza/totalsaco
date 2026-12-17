import type { PdfPageText, PdfTextFragment } from "@/types/statement-import";

export interface PdfReadProgress {
  page: number;
  pageCount: number;
}

/** Reads positioned text from every page in a pdf.js web worker. Browser only. */
export async function readPdfText(
  data: ArrayBuffer,
  onProgress?: (progress: PdfReadProgress) => void,
  signal?: AbortSignal,
): Promise<PdfPageText[]> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerPort) {
    pdfjs.GlobalWorkerOptions.workerPort = new Worker(
      new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url),
      { type: "module" },
    );
  }

  const task = pdfjs.getDocument({ data: new Uint8Array(data) });
  const pdf = await task.promise;
  const pages: PdfPageText[] = [];

  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      if (signal?.aborted) throw new DOMException("Import cancelled", "AbortError");
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const fragments: PdfTextFragment[] = [];

      for (const item of content.items) {
        if (!("str" in item) || !item.str.trim()) continue;
        const [, , , scaleY, x, y] = item.transform as number[];
        fragments.push({ text: item.str, x, y, width: item.width, height: item.height || Math.abs(scaleY) });
      }

      pages.push({ pageNumber, fragments });
      page.cleanup();
      onProgress?.({ page: pageNumber, pageCount: pdf.numPages });
    }
  } finally {
    await task.destroy();
  }

  return pages;
}
