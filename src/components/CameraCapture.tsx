import { useEffect, useRef, useState } from "react";
import { Camera, SwitchCamera, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

/**
 * Live camera capture dialog.
 *
 * Mobile uses the native camera app instead (a hidden input with
 * capture="environment" in create-po.tsx), so this dialog is mainly
 * desktop/tablet: it previews the camera feed and lets the user snap a photo
 * of their purchase order, which is returned as a JPEG File.
 */
export function CameraCapture({
  open,
  onOpenChange,
  onCapture,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCapture: (file: File) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setError(null);

    const stop = () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };

    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing },
          audio: false,
        });
        if (!alive) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        stop();
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          try {
            await videoRef.current.play();
          } catch {
            // autoplay is fine — muted video
          }
        }
      } catch {
        if (alive) setError("We couldn't access your camera. Allow camera access and try again.");
      }
    })();

    return () => {
      alive = false;
      stop();
    };
  }, [open, facing]);

  const capture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (facing === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          onCapture(new File([blob], `po-photo-${Date.now()}.jpg`, { type: "image/jpeg" }));
          onOpenChange(false);
        }
      },
      "image/jpeg",
      0.92,
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="h-[100dvh] max-h-none w-screen max-w-none gap-0 overflow-hidden rounded-none border-0 bg-black p-0 sm:h-auto sm:w-[520px] sm:max-w-[520px] sm:rounded-2xl [&>button]:hidden">
        <DialogTitle className="sr-only">Take a photo of your purchase order</DialogTitle>
        <div className="relative flex h-full flex-col sm:h-[440px]">
          <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent px-4 py-3">
            <span className="text-[14px] font-semibold text-white">Take a photo</span>
            <button
              type="button"
              aria-label="Close camera"
              onClick={() => onOpenChange(false)}
              className="grid h-9 w-9 place-items-center rounded-full bg-white/15 text-white backdrop-blur"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {error ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
              <Camera className="h-8 w-8 text-white/70" />
              <p className="text-[14px] text-white/80">{error}</p>
            </div>
          ) : (
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="h-full w-full flex-1 object-cover"
              style={facing === "user" ? { transform: "scaleX(-1)" } : undefined}
            />
          )}

          <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-center gap-8 bg-gradient-to-t from-black/70 to-transparent px-6 pb-6 pt-10">
            <button
              type="button"
              aria-label="Switch camera"
              onClick={() => setFacing((f) => (f === "environment" ? "user" : "environment"))}
              className="grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white backdrop-blur"
            >
              <SwitchCamera className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Capture photo"
              onClick={capture}
              disabled={!!error}
              className="grid h-16 w-16 place-items-center rounded-full bg-white ring-4 ring-white/30 transition-transform active:scale-95 disabled:opacity-40"
            >
              <span className="h-12 w-12 rounded-full bg-white ring-2 ring-black/10" />
            </button>
            <span aria-hidden className="h-11 w-11" />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
