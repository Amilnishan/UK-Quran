import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { AudioCard } from '../components/AudioCard';
import { VideoModal } from '../components/VideoModal';
import { useAuth } from '../contexts/AuthContext';

const AUDIO_FOLDER = '/audios/JUZ-30/';

const RAW_AUDIO_FILES = [
  '100 - Adiyat.mp3',
  "101 - Qari'ah.mp3",
  '102 - Takathur.mp3',
  '103 - Asr.mp3',
  '104 - Humazah.mp3',
  '105 - Fil.mp3',
  '106 - Quraysh.mp3',
  "107 - Ma'un.mp3",
  '108 - Kawthar.mp3',
  '109 - Kafirun.mp3',
  '110 - Nasr.mp3',
  '111 - Masad.mp3',
  '112 - Ikhlas.mp3',
  '113 - Falaq.mp3',
  '114 - Nas.mp3',
  '78 - Naba.mp3',
  "79 - Nazi'at.mp3",
  '80 - Abasa.mp3',
  '81 - Takwir.mp3',
  '82 - Infitar.mp3',
  '83 - Mutaffifin.mp3',
  '84 - Inshiqaq.mp3',
  '85 - Buruj.mp3',
  '86 - Tariq.mp3',
  "87 - A'la.mp3",
  '88 - Ghashiyah.mp3',
  '89 - Fajar.mp3',
  '90 - Balad.mp3',
  '91 - Shams.mp3',
  '92 - Layl.mp3',
  '93 - Duhaa.mp3',
  '94 - Sharh.mp3',
  '95 - Tin.mp3',
  '96 - Alaq.mp3',
  '97 - Qadar.mp3',
  '98 - Bayyinah.mp3',
  '99 - Zalzalah.mp3'
];

function extractAudioNumber(name: string): number {
  const match = name.match(/^(\d+)/);
  return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
}

const SORTED_AUDIO_FILES = [...RAW_AUDIO_FILES].sort(
  (a, b) =>
    extractAudioNumber(a) - extractAudioNumber(b) ||
    a.localeCompare(b, undefined, { sensitivity: 'base' })
);

interface SurahVideoItem {
  fileName: string;
  title: string;
  thumb: string;
}

const SURAH_VIDEO_FILES: SurahVideoItem[] = [
  {
    fileName: 'Surah al-fathiha.mp4',
    title: 'Surah al-Fatiha',
    thumb: '/images/quran/Surah al-fathiha.webp'
  }
];

const FALLBACK_THUMB = '/images/arabic-letters/PART- 2.webp';

function getSurahVideoUrl(fileName: string): string {
  return `/videos/Surah al-fathiha/${encodeURIComponent(fileName)}`;
}

export function QiraatPage() {
  const navigate = useNavigate();
  const { isGuest } = useAuth();

  const [surahOpen, setSurahOpen] = useState(false);
  const [juz30Open, setJuz30Open] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeAudioFile, setActiveAudioFile] = useState<string | null>(null);
  const [activeVideo, setActiveVideo] = useState<SurahVideoItem | null>(null);

  const filteredAudioFiles = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    if (!normalized) return SORTED_AUDIO_FILES;
    return SORTED_AUDIO_FILES.filter((fileName) => fileName.toLowerCase().includes(normalized));
  }, [searchQuery]);

  const handleBack = () => {
    navigate(isGuest ? '/guest' : '/student');
  };

  return (
    <AppShell title="QIRA'AT" activeMenuKey="qiraat" showBackButton onBack={handleBack}>
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-5 px-4 pt-5 sm:px-8">
        {/* JUZ 1 (Surah al-Fatiha video) */}
        <section className="w-full rounded-[20px] bg-white p-4 shadow-[0_4px_20px_rgba(0,0,0,0.05)] sm:p-6">
          <button
            type="button"
            onClick={() => setSurahOpen((prev) => !prev)}
            aria-expanded={surahOpen}
            className="flex h-[100px] w-full cursor-pointer flex-col justify-center rounded-2xl border-0 bg-cover bg-center p-4 text-left shadow-[0_4px_15px_rgba(0,0,0,0.05)]"
            style={{ backgroundImage: 'url("/images/Banner/banner-2-reverse.webp")' }}
          >
            <div className="flex items-center justify-between gap-2 text-[#5C4B37]">
              <h3 className="m-0 ml-2.5 flex items-center gap-2 text-base font-bold">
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
                Qur&apos;an
              </h3>
              <span
                className={`mr-2 text-base transition-transform duration-200 ${
                  surahOpen ? 'rotate-180' : ''
                }`}
              >
                ▾
              </span>
            </div>
            <p className="m-0 ml-3 mt-2 text-sm text-[#444]">JUZ 1</p>
          </button>

          {surahOpen && (
            <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
              {SURAH_VIDEO_FILES.map((item) => (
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
                  className="cursor-pointer rounded-[18px] border border-slate-900/5 bg-white p-3 shadow-[0_4px_15px_rgba(0,0,0,0.05)] transition-all hover:-translate-y-0.5 hover:shadow-[0_10px_20px_rgba(15,23,42,0.08)]"
                >
                  <div className="flex flex-col gap-3">
                    <div className="relative aspect-video w-full overflow-hidden rounded-[14px] bg-slate-200">
                      <img
                        src={item.thumb}
                        alt={item.title}
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (target.src !== `${window.location.origin}${FALLBACK_THUMB}`) {
                            target.src = FALLBACK_THUMB;
                          }
                        }}
                        className="block h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        aria-label={`Play ${item.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveVideo(item);
                        }}
                        className="absolute left-1/2 top-1/2 flex h-[38px] w-[38px] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-0 bg-black/72 shadow-[0_8px_18px_rgba(15,23,42,0.2)] transition-colors hover:bg-black"
                      >
                        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-white" aria-hidden="true">
                          <path d="M8 5.5v13l10.5-6.5L8 5.5z" />
                        </svg>
                      </button>
                    </div>
                    <div className="text-center text-[13px] font-bold text-slate-800">
                      {item.title}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* JUZ 30 (37 audio tracks with search) */}
        <section className="w-full rounded-[20px] bg-white p-4 shadow-[0_4px_20px_rgba(0,0,0,0.05)] sm:p-6">
          <button
            type="button"
            onClick={() => setJuz30Open((prev) => !prev)}
            aria-expanded={juz30Open}
            className="flex h-[100px] w-full cursor-pointer flex-col justify-center rounded-2xl border-0 bg-cover bg-center p-4 text-left shadow-[0_4px_15px_rgba(0,0,0,0.05)]"
            style={{ backgroundImage: 'url("/images/Banner/banner-3-reverse.webp")' }}
          >
            <div className="flex items-center justify-between gap-2 text-[#5C4B37]">
              <h3 className="m-0 ml-2.5 flex items-center gap-2 text-base font-bold">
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
                Qur&apos;an
              </h3>
              <span
                className={`mr-2 text-base transition-transform duration-200 ${
                  juz30Open ? 'rotate-180' : ''
                }`}
              >
                ▾
              </span>
            </div>
            <p className="m-0 ml-3 mt-2 text-sm text-[#444]">JUZ 30</p>
          </button>

          {juz30Open && (
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(280px,1fr))] sm:gap-4">
              <div className="col-span-full mb-1 w-full">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ......"
                  aria-label="Search JUZ 30 audio"
                  className="h-11 w-full rounded-full border border-slate-200 bg-white px-[18px] text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-[3px] focus:ring-indigo-500/15"
                />
              </div>

              {filteredAudioFiles.length === 0 ? (
                <div className="col-span-full px-2 py-3 text-sm text-slate-500">
                  No audio files match your search.
                </div>
              ) : (
                filteredAudioFiles.map((fileName) => {
                  const title = fileName.replace(/\.mp3$/i, '');
                  return (
                    <AudioCard
                      key={fileName}
                      title={title}
                      src={`${AUDIO_FOLDER}${encodeURIComponent(fileName)}`}
                      isActive={activeAudioFile === fileName}
                      onActivate={() => setActiveAudioFile(fileName)}
                      onEnded={() => {
                        setActiveAudioFile((prev) => (prev === fileName ? null : prev));
                      }}
                    />
                  );
                })
              )}
            </div>
          )}
        </section>
      </div>

      <VideoModal
        open={Boolean(activeVideo)}
        src={activeVideo ? getSurahVideoUrl(activeVideo.fileName) : null}
        fileName={activeVideo?.fileName}
        title={activeVideo?.title}
        onClose={() => setActiveVideo(null)}
      />
    </AppShell>
  );
}
