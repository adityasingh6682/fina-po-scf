import { useEffect, useRef, useState } from "react";
import { Loader2, FileWarning } from "lucide-react";

/**
 * Clipped preview of the first page of an uploaded file.
 *
 * Images are shown directly; PDFs are rendered with pdfjs, loaded lazily so the
 * library never runs during SSR. The box keeps a fixed height and hides the
 * overflow, so only the top slice of the document is visible.
 */
export function FilePreview({ file, className }: { file: File; className?: string }) {
  const isImage = file.type.startsWith("image/");
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let alive = true;
    const url = URL.createObjectURL(file);
    setState("loading");
    setSrc(null);

    if (isImage) {
      const img = new Image();
      img.onload = () => {
        if (alive) {
          setSrc(url);
          setState("ready");
        }
      };
      img.onerror = () => {
        if (alive) setState("error");
      };
      img.src = url;
      return () => {
        alive = false;
        URL.revokeObjectURL(url);
      };
    }

    (async () => {
      let task: Awaited<ReturnType<typeof import("pdfjs-dist")["getDocument"]>> | null = null;
      try {
        const pdfjs = await import("pdfjs-dist");
        const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default;

        task = pdfjs.getDocument({ data: await file.arrayBuffer() });
        const doc = await task.promise;
        if (!alive) return;

        const page = await doc.getPage(1);
        const box = boxRef.current;
        const canvas = canvasRef.current;
        if (!box || !canvas) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: (box.clientWidth * dpr) / base.width });
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        await page.render({ canvasContext: ctx, viewport }).promise;
        if (alive) setState("ready");
      } catch {
        if (alive) setState("error");
      } finally {
        await task?.destroy();
      }
    })();

    return () => {
      alive = false;
      URL.revokeObjectURL(url);
    };
  }, [file, isImage]);

  return (
    <div ref={boxRef} className={`relative overflow-hidden ${className ?? ""}`}>
      {state === "loading" && (
        <div className="flex h-full w-full items-center justify-center gap-2 text-[13px] text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Preparing preview…
        </div>
      )}
      {state === "error" && (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[13px] text-muted-foreground">
          <FileWarning className="h-5 w-5" /> Preview isn't available for this file
        </div>
      )}
      <div className={state === "ready" ? "h-full w-full" : "invisible absolute inset-0"}>
        {isImage ? (
          <img src={src ?? undefined} alt="" className="h-full w-full object-cover object-top" />
        ) : (
          <canvas ref={canvasRef} className="block w-full" />
        )}
      </div>
    </div>
  );
}
