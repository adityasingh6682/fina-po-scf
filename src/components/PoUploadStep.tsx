import { useRef, useState } from "react";
import {
  Camera,
  ChevronRight,
  CircleCheck,
  FileText,
  RefreshCw,
  ScanText,
  SquarePen,
  Trash2,
  Upload,
  Zap,
} from "lucide-react";
import { FilePreview } from "@/components/FilePreview";
import { FinaButton } from "@/components/FinaButton";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

const FEATURES = [
  {
    icon: ScanText,
    title: "Auto-Extract",
    desc: "AI extracts buyer info and SKU details automatically",
  },
  {
    icon: CircleCheck,
    title: "Review & Edit",
    desc: "Verify extracted data before creating the order",
  },
  { icon: Zap, title: "Save Time", desc: "10x faster than manual data entry" },
];

function formatSize(b: number) {
  return b < 1024 * 1024 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`;
}

/** Same formats the file picker offers, enforced for dropped files too. */
function isSupportedPoFile(f: File) {
  return (
    /^(application\/pdf|image\/(png|jpe?g))$/i.test(f.type) || /\.(pdf|png|jpe?g)$/i.test(f.name)
  );
}

/** Step 1: add the purchase order document, or skip to manual entry. */
export function PoUploadStep({
  file,
  onFile,
  onManual,
  onOpenCamera,
  revealErrors = false,
}: {
  file: File | null;
  onFile: (file: File | null) => void;
  /** Continue without a document. */
  onManual: () => void;
  /** Desktop webcam capture; phones use the native camera through the file input. */
  onOpenCamera: () => void;
  /** Set when the user tries to continue without a document. */
  revealErrors?: boolean;
}) {
  const isMobile = useIsMobile();
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [unsupported, setUnsupported] = useState(false);

  const accept = (f: File | null | undefined) => {
    if (!f) return;
    if (!isSupportedPoFile(f)) {
      setUnsupported(true);
      return;
    }
    setUnsupported(false);
    onFile(f);
  };

  const browse = () => inputRef.current?.click();
  const takePhoto = () => (isMobile ? cameraInputRef.current?.click() : onOpenCamera());

  const uploadButton = (primary: boolean) => (
    <FinaButton
      variant={primary ? "primary" : "secondary"}
      size="lg"
      className="w-full px-4"
      onClick={browse}
    >
      <Upload className="h-4 w-4" /> {isMobile ? "Upload File" : "Browse Files"}
    </FinaButton>
  );
  const cameraButton = (primary: boolean) => (
    <FinaButton
      variant={primary ? "primary" : "secondary"}
      size="lg"
      className="w-full px-4"
      onClick={takePhoto}
    >
      <Camera className="h-4 w-4" /> Take Photo
    </FinaButton>
  );

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        aria-label="Upload purchase order"
        accept=".pdf,.png,.jpg,.jpeg"
        className="hidden"
        onChange={(e) => {
          accept(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        aria-label="Take a photo of the purchase order"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            setUnsupported(false);
            onFile(f);
          }
          e.target.value = "";
        }}
      />

      {file ? (
        <>
          <div className="overflow-hidden rounded-xl border border-border bg-card animate-in fade-in-0 duration-200">
            <FilePreview
              key={`${file.name}-${file.size}`}
              file={file}
              className="h-[168px] w-full bg-secondary md:h-[220px]"
            />
            <div className="flex items-center gap-3 border-t border-border p-3">
              <span className="grid h-10 w-10 flex-none place-items-center rounded-lg bg-brand/10 text-brand">
                <FileText className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold text-foreground">{file.name}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted-foreground">
                  <CircleCheck className="h-3.5 w-3.5 flex-none text-success" />
                  Added · {formatSize(file.size)}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 divide-x divide-border border-t border-border">
              <button
                type="button"
                onClick={browse}
                className="inline-flex h-12 items-center justify-center gap-2 text-[14px] font-semibold text-foreground outline-none transition-colors hover:bg-accent focus-visible:bg-accent"
              >
                <RefreshCw className="h-4 w-4" /> Replace
              </button>
              <button
                type="button"
                onClick={() => onFile(null)}
                className="inline-flex h-12 items-center justify-center gap-2 text-[14px] font-semibold text-destructive outline-none transition-colors hover:bg-destructive/10 focus-visible:bg-destructive/10"
              >
                <Trash2 className="h-4 w-4" /> Remove
              </button>
            </div>
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
            Next, you'll check the supplier, order and delivery details before anything is sent.
          </p>
        </>
      ) : (
        <>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              accept(e.dataTransfer.files?.[0]);
            }}
            className={cn(
              "flex flex-col items-center rounded-xl border border-dashed px-4 py-6 text-center transition-colors md:py-10",
              drag ? "border-brand bg-brand/10" : "border-foreground/20 bg-card/60",
            )}
          >
            <span className="grid h-12 w-12 place-items-center rounded-full bg-brand/10 text-brand">
              <Upload className="h-5 w-5" />
            </span>
            <p className="mt-3 text-[15px] font-semibold text-foreground">
              <span className="md:hidden">Add your purchase order</span>
              <span className="hidden md:inline">Drag and drop your purchase order here</span>
            </p>
            <p className="mt-1 text-[13px] text-muted-foreground">PDF, PNG or JPG</p>
            <div className="mt-5 grid w-full max-w-[420px] grid-cols-1 gap-3 min-[340px]:grid-cols-2">
              {isMobile ? (
                <>
                  {cameraButton(true)}
                  {uploadButton(false)}
                </>
              ) : (
                <>
                  {uploadButton(true)}
                  {cameraButton(false)}
                </>
              )}
            </div>
          </div>

          {unsupported ? (
            <p role="alert" className="mt-3 text-[13px] text-destructive">
              That file type isn't supported. Upload a PDF, PNG or JPG.
            </p>
          ) : revealErrors ? (
            <p role="alert" data-invalid="true" className="mt-3 text-[13px] text-destructive">
              Upload a purchase order or take a photo to continue, or enter the details manually.
            </p>
          ) : null}

          <div
            className="my-4 flex items-center gap-3 text-[12px] text-muted-foreground"
            aria-hidden
          >
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>

          <button
            type="button"
            onClick={onManual}
            className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-3.5 text-left outline-none transition-colors hover:border-brand/50 focus-visible:ring-2 focus-visible:ring-brand/25"
          >
            <span className="grid h-10 w-10 flex-none place-items-center rounded-lg bg-secondary text-foreground">
              <SquarePen className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-foreground">
                Enter Details Manually
              </span>
              <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">
                No document? Add the supplier and order details yourself.
              </span>
            </span>
            <ChevronRight className="h-4 w-4 flex-none text-muted-foreground" />
          </button>

          <ul className="mt-6 hidden grid-cols-3 gap-6 border-t border-border pt-5 md:grid">
            {FEATURES.map((f) => (
              <li key={f.title} className="flex min-w-0 gap-3">
                <f.icon className="mt-0.5 h-[18px] w-[18px] flex-none text-brand" />
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-foreground">{f.title}</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
                    {f.desc}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
