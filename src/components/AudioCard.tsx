import { useEffect, useRef } from 'react';

export interface AudioCardProps {
  title: string;
  src: string;
  isActive: boolean;
  onActivate: () => void;
  onEnded: () => void;
}

export function AudioCard({ title, src, isActive, onActivate, onEnded }: AudioCardProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    if (isActive) {
      el.play().catch(() => {
        // Browser may block autoplay if triggered indirectly; controls remain visible.
      });
    } else {
      el.pause();
    }
  }, [isActive]);

  return (
    <div className="flex w-full flex-col gap-2.5 rounded-2xl border border-slate-100 bg-white px-4 py-3.5 shadow-[0_4px_15px_rgba(0,0,0,0.05)]">
      <div className="flex items-center gap-2.5">
        {!isActive && (
          <button
            type="button"
            onClick={onActivate}
            aria-label={`Play ${title}`}
            className="inline-flex h-[34px] w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-[#f1f3f4] text-slate-800 transition-colors hover:bg-slate-200"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
        )}
        <div className="break-words text-xs font-medium leading-snug text-slate-800">{title}</div>
      </div>

      {isActive && (
        <audio
          ref={audioRef}
          controls
          preload="none"
          src={src}
          onEnded={onEnded}
          className="mt-1 h-[35px] w-full"
        />
      )}
    </div>
  );
}
