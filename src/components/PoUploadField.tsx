import { useRef } from "react";
import { Upload, FileText, Trash2 } from "lucide-react";
import { FinaButton } from "@/components/FinaButton";

export function PoUploadField({
  label,
  hint,
  accept,
  file,
  onFile,
}: {
  label: string;
  hint: string;
  accept: string;
  file: File | null;
  onFile: (file: File | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div>
      {file ? (
        <div className="mt-2 flex items-center gap-3 rounded-full border border-input bg-card px-4 py-2.5">
          <FileText className="h-4 w-4 flex-none text-brand" />
          <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{file.name}</span>
          <FinaButton
            type="button"
            variant="tertiary"
            size="sm"
            aria-label={`Remove ${label}`}
            onClick={() => onFile(null)}
            className="h-7 w-7 flex-none rounded-full border-0 bg-transparent p-0 text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-4 w-4" />
          </FinaButton>
        </div>
      ) : (
        <FinaButton
          type="button"
          variant="tertiary"
          fullWidth
          onClick={() => inputRef.current?.click()}
          className="mt-2 h-auto justify-between rounded-full border-input bg-card px-4 py-2.5 text-[13px] font-medium text-muted-foreground hover:border-brand/50 hover:bg-card hover:text-foreground"
        >
          {label}
          <Upload className="h-4 w-4 text-brand" />
        </FinaButton>
      )}
      <div className="mt-1.5 text-[11px] text-muted-foreground">{hint}</div>
      <input
        ref={inputRef}
        type="file"
        aria-label={label}
        accept={accept}
        className="hidden"
        onChange={(event) => {
          onFile(event.target.files?.[0] ?? null);
          event.target.value = "";
        }}
      />
    </div>
  );
}
