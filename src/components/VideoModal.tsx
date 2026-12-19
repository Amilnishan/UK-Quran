import { useEffect, useRef } from 'react';

export interface VideoModalProps {
  open: boolean;
  src: string | null;
  fileName?: string;
  title?: string;
  onClose: () => void;
}

interface WebKitVideoElement extends HTMLVideoElement {
  webkitEnterFullscreen?: () => void;
  webkitRequestFullscreen?: () => void;
}

export function VideoModal({ open, src, fileName, title, onClose }: VideoModalProps) {
  const videoRef = useRef<WebKitVideoElement | null>(null);

  useEffect(() => {
    if (!open) return;
    document.body.classList.add('modal-open');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.classList.remove('modal-open');
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    const videoEl = videoRef.current;
    return () => {
      if (videoEl) {
        try {
          videoEl.pause();
        } catch {
          // Ignore pause errors during unmount
        }
      }
    };
  }, [src, open]);

  if (!open || !src) return null;

  const handleFullscreen = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.requestFullscreen) {
      void video.requestFullscreen();
    } else if (video.webkitEnterFullscreen) {
      video.webkitEnterFullscreen();
    } else if (video.webkitRequestFullscreen) {
      video.webkitRequestFullscreen();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Video player'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-[4px]"
    >
      <div className="relative flex w-full max-w-[800px] flex-col gap-3 rounded-[20px] bg-white p-4 shadow-[0_20px_50px_rgba(0,0,0,0.4)]">
        <div className="flex w-full items-center justify-between gap-2">
          <span className="truncate pl-1 text-sm font-semibold text-slate-700">{title ?? ''}</span>
          <div className="flex items-center gap-2.5">
            <a
              href={src}
              download={fileName || true}
              title="Download Video"
              aria-label="Download Video"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-800 no-underline transition-colors hover:bg-slate-200"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-[18px] w-[18px]"
                aria-hidden="true"
              >
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M5 21h14" />
              </svg>
            </a>

            <button
              type="button"
              onClick={handleFullscreen}
              title="Fullscreen"
              aria-label="Fullscreen"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-0 bg-slate-100 text-slate-800 transition-colors hover:bg-slate-200"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-[18px] w-[18px]"
                aria-hidden="true"
              >
                <path d="M15 3h6v6" />
                <path d="m21 3-7 7" />
                <path d="M9 21H3v-6" />
                <path d="m3 21 7-7" />
              </svg>
            </button>

            <button
              type="button"
              onClick={onClose}
              title="Close"
              aria-label="Close"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-0 bg-slate-100 text-lg font-bold text-slate-800 transition-colors hover:bg-slate-200"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="w-full overflow-hidden rounded-xl bg-black">
          <video
            ref={videoRef}
            controls
            autoPlay
            playsInline
            src={src}
            className="block h-auto max-h-[75vh] w-full rounded-xl"
          />
        </div>
      </div>
    </div>
  );
}
