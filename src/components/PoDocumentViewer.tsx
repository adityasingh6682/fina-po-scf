import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { FileText, FileWarning, Loader2, X, ZoomIn, ZoomOut } from "lucide-react";
import { findHits, type DocTerm, type TextBox } from "@/components/po-doc-highlights";
import { loadPdfjs, pageTextBoxes } from "@/lib/pdf-text";
import type { PoRegion } from "@/lib/po-document";
import { useIsMobile } from "@/hooks/use-mobile";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

/** Long PDFs stop here so a phone never renders dozens of large canvases. */
const MAX_PAGES = 20;
const ZOOM_LEVELS = [1, 1.5, 2, 3];
/** What the viewer highlights, and a key (the step) that says when to jump to it again. */
type HighlightProps = {
  /** The sections of a readable PO for this step. When set, they replace the text search. */
  regions: PoRegion[] | null;
  terms: DocTerm[];
  focusKey: number;
};
type PageReport = { found: string[]; textRuns: number };
type LoadedPdf = {
  doc: PDFDocumentProxy;
  transform: (m1: number[], m2: number[]) => number[];
  count: number;
  hidden: number;
  /** Canvas width in device pixels — above screen size, so zooming in stays sharp. */
  renderWidth: number;
};

/** True on screens wide enough to dock the document beside the form. */
export function useCanDockDocument() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1180px)");
    const onChange = () => setWide(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return wide;
}

/** One PDF page: its canvas, plus boxes over the current step's details. */
function PdfPage({
  pdf,
  n,
  regions,
  terms,
  onReport,
}: {
  pdf: LoadedPdf;
  n: number;
  regions: PoRegion[] | null;
  terms: DocTerm[];
  onReport: (page: number, report: PageReport) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ratio, setRatio] = useState(1 / Math.SQRT2);
  const [boxes, setBoxes] = useState<TextBox[] | null>(null);

  useEffect(() => {
    let alive = true;
    let renderTask: { promise: Promise<unknown>; cancel: () => void } | null = null;
    (async () => {
      const page = await pdf.doc.getPage(n);
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!alive || !canvas || !ctx) return;
      const base = page.getViewport({ scale: 1 });
      setRatio(base.width / base.height);
      const viewport = page.getViewport({ scale: pdf.renderWidth / base.width });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      renderTask = page.render({ canvasContext: ctx, viewport });
      await renderTask.promise;

      const runs = await pageTextBoxes(page, pdf.transform);
      if (alive) setBoxes(runs);
    })().catch(() => {
      if (alive) setBoxes([]);
    });
    return () => {
      alive = false;
      renderTask?.cancel();
    };
  }, [pdf, n]);

  const hits = useMemo(() => {
    if (!boxes) return [];
    if (regions) return regions.filter((r) => r.page === n).map((r) => ({ ...r, key: r.label }));
    return findHits(boxes, terms);
  }, [boxes, regions, terms, n]);
  /** A section gets more breathing room than a single matched word. */
  const pad = regions ? 3 : 2;
  const found = Array.from(new Set(hits.map((hit) => hit.key))).join("|");
  const textRuns = boxes?.length ?? -1;
  useEffect(() => {
    if (textRuns >= 0) onReport(n, { found: found ? found.split("|") : [], textRuns });
  }, [n, found, textRuns, onReport]);

  return (
    <div className="relative overflow-hidden rounded-md bg-white" style={{ aspectRatio: ratio }}>
      <canvas ref={canvasRef} aria-label={`Page ${n}`} className="block h-full w-full" />
      {hits.map((hit, i) => (
        <span
          key={i}
          data-po-hit
          title={hit.label}
          className="absolute rounded-[4px] bg-brand/12 ring-[1.5px] ring-brand mix-blend-multiply dark:bg-brand/30 animate-in fade-in-0 duration-300"
          style={{
            left: `calc(${hit.x * 100}% - ${pad}px)`,
            top: `calc(${hit.y * 100}% - ${pad}px)`,
            width: `calc(${hit.w * 100}% + ${pad * 2}px)`,
            height: `calc(${hit.h * 100}% + ${pad * 2}px)`,
          }}
        />
      ))}
    </div>
  );
}

/**
 * The whole uploaded document, scrollable and zoomable: an image as-is, a PDF
 * page by page. pdfjs is loaded lazily, so it never runs during SSR.
 */
function PoDocumentPages({ file, regions, terms, focusKey }: { file: File } & HighlightProps) {
  const isImage = file.type.startsWith("image/");
  const scrollRef = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [zoom, setZoom] = useState(1);
  const [reports, setReports] = useState<Record<number, PageReport>>({});

  useEffect(() => {
    let alive = true;
    setState("loading");
    setPdf(null);
    setReports({});
    setZoom(1);

    if (isImage) {
      const url = URL.createObjectURL(file);
      setSrc(url);
      return () => {
        alive = false;
        URL.revokeObjectURL(url);
      };
    }

    let task: Awaited<ReturnType<(typeof import("pdfjs-dist"))["getDocument"]>> | null = null;
    (async () => {
      try {
        const pdfjs = await loadPdfjs();
        task = pdfjs.getDocument({ data: await file.arrayBuffer() });
        const doc = await task.promise;
        if (!alive) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const width = (scrollRef.current?.clientWidth || 600) - 24;
        const count = Math.min(doc.numPages, MAX_PAGES);
        setPdf({
          doc,
          transform: pdfjs.Util.transform,
          count,
          hidden: doc.numPages - count,
          renderWidth: Math.min(Math.round(width * dpr * 1.5), 1400),
        });
        setState("ready");
      } catch {
        if (alive) setState("error");
      }
    })();

    return () => {
      alive = false;
      void task?.destroy();
    };
  }, [file, isImage]);

  const onReport = useCallback((page: number, report: PageReport) => {
    setReports((current) => ({ ...current, [page]: report }));
  }, []);

  const reported = Object.values(reports);
  const foundCount = new Set(reported.flatMap((report) => report.found)).size;
  const pagesRead = !!pdf && reported.length >= pdf.count;
  const hasText = reported.some((report) => report.textRuns > 0);

  // Opening the document, or moving to another step, brings the first highlight into view.
  const focused = useRef<number | null>(null);
  useEffect(() => {
    if (!foundCount || focused.current === focusKey) return;
    focused.current = focusKey;
    const frame = requestAnimationFrame(() => {
      const scroller = scrollRef.current;
      const hit = scroller?.querySelector<HTMLElement>("[data-po-hit]");
      if (!scroller || !hit) return;
      const offset = hit.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
      scroller.scrollTo({ top: scroller.scrollTop + offset - scroller.clientHeight / 3 });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusKey, foundCount]);

  const labels = Array.from(new Set(regions?.map((r) => r.label)));
  const status = regions
    ? labels.length
      ? labels.join(", ")
      : "Nothing on the PO relates to this step"
    : !terms.length
      ? "No details to check on this step"
      : isImage
        ? "Highlights aren't available for photos"
        : !pagesRead
          ? "Looking for this step's details…"
          : !hasText
            ? "This PDF has no selectable text to highlight"
            : foundCount
              ? `${foundCount} of ${terms.length} details from this step highlighted`
              : "None of this step's details appear in the document";

  const level = ZOOM_LEVELS.indexOf(zoom);
  const zoomButton =
    "grid h-9 w-9 place-items-center rounded-lg text-foreground outline-none transition-colors hover:bg-foreground/5 focus-visible:bg-foreground/5 disabled:cursor-not-allowed disabled:text-muted-foreground/50 disabled:hover:bg-transparent";

  return (
    <>
      <div className="flex flex-none items-center gap-2 border-b border-border py-1.5 pl-4 pr-2">
        <p
          aria-live="polite"
          className="flex min-w-0 flex-1 items-center gap-2 text-[12px] leading-snug text-muted-foreground"
        >
          {foundCount > 0 && (
            <span
              aria-hidden
              className="h-3 w-3 flex-none rounded-[3px] bg-brand/25 ring-1 ring-brand"
            />
          )}
          <span className="min-w-0">{status}</span>
        </p>
        <div className="flex flex-none items-center">
          <button
            type="button"
            aria-label="Zoom out"
            disabled={level <= 0}
            onClick={() => setZoom(ZOOM_LEVELS[level - 1])}
            className={zoomButton}
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Reset zoom"
            onClick={() => setZoom(1)}
            className="h-9 min-w-[3.25rem] rounded-lg px-1 text-[12px] font-semibold tabular-nums text-foreground outline-none transition-colors hover:bg-foreground/5 focus-visible:bg-foreground/5"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            aria-label="Zoom in"
            disabled={level >= ZOOM_LEVELS.length - 1}
            onClick={() => setZoom(ZOOM_LEVELS[level + 1])}
            className={zoomButton}
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-auto overscroll-contain bg-secondary/60 p-3"
      >
        {state === "loading" && (
          <div className="flex h-40 items-center justify-center gap-2 text-[13px] text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Opening document…
          </div>
        )}
        {state === "error" && (
          <div className="flex h-40 flex-col items-center justify-center gap-1.5 px-6 text-center text-[13px] text-muted-foreground">
            <FileWarning className="h-5 w-5" /> This document can't be shown here.
          </div>
        )}
        {/* Zoom widens the pages; the scroll area then pans in both directions. */}
        <div style={{ width: `${zoom * 100}%` }}>
          {isImage
            ? src && (
                <img
                  src={src}
                  alt="Uploaded purchase order"
                  onLoad={() => setState("ready")}
                  onError={() => setState("error")}
                  className={state === "ready" ? "block w-full rounded-md" : "hidden"}
                />
              )
            : pdf && (
                <div className="space-y-3">
                  {Array.from({ length: pdf.count }, (_, i) => (
                    <PdfPage
                      key={i}
                      pdf={pdf}
                      n={i + 1}
                      regions={regions}
                      terms={terms}
                      onReport={onReport}
                    />
                  ))}
                </div>
              )}
        </div>
        {pdf && pdf.hidden > 0 && (
          <p className="pt-3 text-center text-[12px] text-muted-foreground">
            Showing the first {MAX_PAGES} pages. {pdf.hidden} more not shown.
          </p>
        )}
      </div>
    </>
  );
}

function FileName({ file }: { file: File }) {
  return (
    <span className="flex min-w-0 items-center gap-2 text-[13px] font-normal text-muted-foreground">
      <FileText className="h-3.5 w-3.5 flex-none text-brand" />
      <span className="truncate">{file.name}</span>
    </span>
  );
}

/** Wide screens: the document sits beside the form, so both stay usable at once. */
export function PoDocumentPanel({
  file,
  onClose,
  regions,
  terms,
  focusKey,
}: { file: File; onClose: () => void } & HighlightProps) {
  return (
    <aside
      aria-label="Uploaded purchase order"
      className="flex w-[400px] flex-none flex-col border-l border-border bg-card animate-in fade-in-0 slide-in-from-right-2 duration-200 2xl:w-[480px]"
    >
      <div className="flex items-center gap-3 border-b border-border py-3 pl-4 pr-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold text-foreground">Your Purchase Order</h2>
          <FileName file={file} />
        </div>
        <button
          type="button"
          aria-label="Close document"
          onClick={onClose}
          className="grid h-9 w-9 flex-none place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:bg-foreground/5"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <PoDocumentPages file={file} regions={regions} terms={terms} focusKey={focusKey} />
    </aside>
  );
}

/** Phones get a tall bottom sheet; tablets and small laptops get a dialog. */
export function PoDocumentSheet({
  file,
  open,
  onOpenChange,
  regions,
  terms,
  focusKey,
}: {
  file: File;
  open: boolean;
  onOpenChange: (open: boolean) => void;
} & HighlightProps) {
  const isMobile = useIsMobile();
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="h-[88dvh]">
          <DrawerHeader className="gap-0.5 pb-3 text-left">
            <DrawerTitle className="text-[16px]">Your Purchase Order</DrawerTitle>
            <DrawerDescription asChild>
              <div>
                <FileName file={file} />
              </div>
            </DrawerDescription>
          </DrawerHeader>
          <PoDocumentPages file={file} regions={regions} terms={terms} focusKey={focusKey} />
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[85vh] max-w-2xl flex-col gap-0 overflow-hidden p-0">
        <div className="border-b border-border px-5 py-4 pr-12">
          <DialogTitle className="text-[16px]">Your Purchase Order</DialogTitle>
          <DialogDescription asChild>
            <div className="mt-1">
              <FileName file={file} />
            </div>
          </DialogDescription>
        </div>
        <PoDocumentPages file={file} regions={regions} terms={terms} focusKey={focusKey} />
      </DialogContent>
    </Dialog>
  );
}
