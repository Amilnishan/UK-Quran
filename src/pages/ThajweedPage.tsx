import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { VideoModal } from '../components/VideoModal';
import { useAuth } from '../contexts/AuthContext';

interface LessonVideo {
  partNum: number;
  fileName: string;
  title: string;
  thumb: string;
  src: string;
}

const DEFAULT_THUMB = '/images/arabic-letters/PART- 2.webp';

const LESSON_VIDEOS: LessonVideo[] = Array.from({ length: 28 }, (_, i) => {
  const partNum = i + 1;
  const fileName = `PART- ${partNum}.mp4`;
  return {
    partNum,
    fileName,
    title: `Class - ${partNum}`,
    thumb: `/images/arabic-letters/PART- ${partNum}.webp`,
    src: `/videos/arabic-letters/${encodeURIComponent(fileName)}`
  };
});

export function ThajweedPage() {
  const navigate = useNavigate();
  const { isGuest } = useAuth();
  const [lessonOpen, setLessonOpen] = useState(true);
  const [activeVideo, setActiveVideo] = useState<LessonVideo | null>(null);

  const handleBack = () => {
    navigate(isGuest ? '/guest' : '/student');
  };

  return (
    <AppShell title="THAJWEED" activeMenuKey="thajweed" showBackButton onBack={handleBack}>
      <div className="mx-auto w-full max-w-[1200px] px-3 pt-4 sm:px-5 sm:pt-5">
        <section className="rounded-[20px] bg-white p-4 shadow-[0_4px_20px_rgba(0,0,0,0.05)] sm:p-6">
          <button
            type="button"
            onClick={() => setLessonOpen((prev) => !prev)}
            aria-expanded={lessonOpen}
            className="w-full cursor-pointer rounded-2xl border-0 bg-cover bg-center px-5 py-4 text-left shadow-[0_4px_15px_rgba(0,0,0,0.05)]"
            style={{ backgroundImage: 'url("/images/Banner/lesson-1-banner.webp")' }}
          >
            <div className="flex items-center justify-between gap-2 text-[#5C4B37]">
              <h3 className="m-0 ml-1 flex items-center gap-2 text-lg font-bold">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
                Lesson 1
              </h3>
              <span
                className={`mr-1 text-lg transition-transform duration-200 ${
                  lessonOpen ? 'rotate-180' : ''
                }`}
              >
                ▾
              </span>
            </div>
            <p className="m-0 ml-1 mt-1.5 text-sm text-[#444]">Arabic letters</p>
          </button>

          {lessonOpen && (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] sm:gap-[18px]">
              {LESSON_VIDEOS.map((item) => (
                <div
                  key={item.fileName}
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveVideo(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveVideo(item);
                    }
                  }}
                  className="flex cursor-pointer flex-col items-center gap-2.5 rounded-2xl bg-white p-3 shadow-[0_4px_15px_rgba(0,0,0,0.05)] transition-transform hover:-translate-y-0.5"
                >
                  <div className="relative w-full">
                    <img
                      src={item.thumb}
                      alt={`Thumbnail part ${item.partNum}`}
                      loading="lazy"
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (target.src !== `${window.location.origin}${DEFAULT_THUMB}`) {
                          target.src = DEFAULT_THUMB;
                        }
                      }}
                      className="block h-[120px] w-full rounded-xl object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Play Class ${item.partNum}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveVideo(item);
                      }}
                      className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-0 bg-black/60 transition-colors hover:bg-black/80"
                    >
                      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-white" aria-hidden="true">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </button>
                  </div>
                  <div className="text-center text-[13px] font-bold text-slate-800">
                    {item.title}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <VideoModal
        open={Boolean(activeVideo)}
        src={activeVideo?.src ?? null}
        fileName={activeVideo?.fileName}
        title={activeVideo?.title}
        onClose={() => setActiveVideo(null)}
      />
    </AppShell>
  );
}
