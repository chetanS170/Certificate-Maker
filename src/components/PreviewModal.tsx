import { useEffect, useState } from 'react';
import { Check, Copy, Download, Printer, X } from 'lucide-react';
import type { CertificateDraft } from '../types/certificate';
import { CertificateCanvas } from './CertificateCanvas';

interface PreviewModalProps {
  draft: CertificateDraft | null;
  onClose: () => void;
  onDownloadPng: (draft: CertificateDraft) => Promise<void>;
  onPrint: (draft: CertificateDraft) => void;
}

export function PreviewModal({ draft, onClose, onDownloadPng, onPrint }: PreviewModalProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!draft) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [draft, onClose]);

  if (!draft) return null;

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(draft.fields.credentialId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await onDownloadPng(draft);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Preview certificate for ${draft.fields.recipientName}`}
      className="no-print fixed inset-0 z-50 flex flex-col bg-[#F5F5F7]/95 backdrop-blur-md p-4 md:p-8"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-w-[1280px] w-full mx-auto flex items-center justify-between gap-4 pb-4">
        <div className="min-w-0">
          <div className="font-serif text-[22px] font-medium tracking-[-0.02em] text-[#0D0D0D] truncate">
            {draft.fields.recipientName || 'Untitled Recipient'}
          </div>
          <div className="flex items-center gap-2 text-[12px] text-[#6E6E73]">
            <span className="truncate">{draft.fields.courseTitle}</span>
            {draft.fields.credentialId && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums shrink-0">{draft.fields.credentialId}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {draft.fields.credentialId && (
            <button
              type="button"
              onClick={handleCopyId}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#0D0D0D] bg-white border border-black/[0.08] rounded-full hover:bg-[#FAFAFA] transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied ID' : 'Copy ID'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onPrint(draft)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#0D0D0D] bg-white border border-black/[0.08] rounded-full hover:bg-[#FAFAFA] transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Print / PDF</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium text-white bg-[#0D0D0D] rounded-full hover:bg-[#262626] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            {downloading ? 'Preparing…' : 'Download PNG'}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="w-9 h-9 inline-flex items-center justify-center rounded-full bg-white border border-black/[0.08] text-[#0D0D0D] hover:bg-[#FAFAFA] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        className="flex-1 min-h-0 flex items-center justify-center overflow-auto"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div className="w-full max-w-[1060px] certificate-paper-shadow">
          <CertificateCanvas draft={draft} />
        </div>
      </div>
    </div>
  );
}
