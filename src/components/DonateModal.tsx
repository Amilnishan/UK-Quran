import { useEffect } from 'react';
import { useToast } from '../contexts/ToastContext';

const DEFAULT_DONATION_UPI = 'abutaubha123-3@okhdfcbank';
const QR_IMAGE_SRC = '/images/Qr-code/Qr-code.jpeg';

export interface DonateModalProps {
  open: boolean;
  onClose: () => void;
  upiId?: string;
}

export function DonateModal({ open, onClose, upiId = DEFAULT_DONATION_UPI }: DonateModalProps) {
  const { showToast } = useToast();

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

  if (!open) return null;

  const openUpiApp = () => {
    const upiLink = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent('UK Quran')}&tn=${encodeURIComponent('Donation for UK Quran')}&cu=INR`;
    window.location.href = upiLink;
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      showToast('UPI ID copied');
    } catch {
      showToast('Copy failed. Please copy manually.', 'error');
    }
  };

  const handleShareQr = async () => {
    try {
      const res = await fetch(QR_IMAGE_SRC);
      const blob = await res.blob();
      const file = new File([blob], 'qr-code.png', { type: blob.type || 'image/jpeg' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'UK Quran Donation',
          text: `Donate to UK Quran Program\nUPI: ${upiId}`
        });
        showToast('Sharing dialog opened');
      } else if (navigator.share) {
        await navigator.share({
          title: 'UK Quran Donation',
          text: `Donate to UK Quran Program\nUPI: ${upiId}`
        });
        showToast('Sharing dialog opened');
      } else {
        await navigator.clipboard.writeText(upiId);
        showToast('UPI copied instead');
      }
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        showToast('Share failed', 'error');
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="donate-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
    >
      <div className="max-h-[90vh] w-full max-w-[420px] overflow-y-auto rounded-[22px] bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 id="donate-modal-title" className="m-0 text-lg font-bold text-slate-900">
            Support Our Quran Program
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close donation dialog"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-2xl leading-none text-[#8E785C] hover:bg-[#8E785C]/10"
          >
            ×
          </button>
        </div>

        <div className="mb-4 flex w-full justify-center text-center">
          <img
            src={QR_IMAGE_SRC}
            alt="Donation QR code"
            onClick={openUpiApp}
            className="h-[220px] w-[180px] max-w-[180px] cursor-pointer rounded-2xl object-cover shadow-[0_14px_35px_rgba(0,0,0,0.12)] transition-transform hover:scale-[1.02]"
          />
        </div>

        <div className="mb-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => void handleShareQr()}
            className="flex-1 cursor-pointer rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-200"
          >
            Share QR
          </button>
          <button
            type="button"
            onClick={openUpiApp}
            title="Open UPI App"
            className="flex-1 cursor-pointer rounded-xl border-0 bg-[#111827] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
          >
            Pay now
          </button>
        </div>

        <div className="mb-4 rounded-2xl bg-slate-50 p-4 text-sm">
          <p
            dir="rtl"
            className="m-0 mb-3 text-right leading-relaxed text-[#2568aa]"
            style={{ fontFamily: 'var(--font-arabic)' }}
          >
            السلام عليكم ورحمه الله وبركاته
          </p>
          <p className="m-0 mb-3 leading-relaxed text-[#4b4b4b]">
            Your donation helps keep Quran classes running and supports students. Scan the QR code or
            copy the UPI ID to donate securely with any UPI app.
          </p>
          <p
            dir="rtl"
            className="m-0 text-right leading-relaxed text-[#2568aa]"
            style={{ fontFamily: 'var(--font-arabic)' }}
          >
            بارك الله فيك
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <span className="truncate text-xs font-semibold text-slate-700 sm:text-sm">{upiId}</span>
          <button
            type="button"
            onClick={() => void handleCopyUpi()}
            className="shrink-0 cursor-pointer rounded-lg border-0 bg-[#2568aa] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1e558d]"
          >
            Copy
          </button>
        </div>
      </div>
    </div>
  );
}
