import { useEffect } from 'react';
import { Mail, X } from 'lucide-react';

export interface SendConfirmRecipient {
  name: string;
  email: string;
  courseTitle: string;
}

interface SendConfirmModalProps {
  open: boolean;
  senderEmail: string;
  recipients: SendConfirmRecipient[];
  subjectPreview: string;
  bodyPreview: string;
  isSending?: boolean;
  error?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function SendConfirmModal({
  open,
  senderEmail,
  recipients,
  subjectPreview,
  bodyPreview,
  isSending = false,
  error = null,
  onCancel,
  onConfirm,
}: SendConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSending) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, isSending, onCancel]);

  if (!open) return null;

  const count = recipients.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-confirm-title"
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-sm p-0 sm:p-6"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSending) onCancel();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col bg-white dark:bg-[#141417] border border-black/[0.08] dark:border-white/[0.1] rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-start justify-between gap-4">
          <div>
            <h2
              id="send-confirm-title"
              className="font-serif text-[26px] font-medium tracking-[-0.02em] text-[#0D0D0D] dark:text-[#F5F5F7] leading-tight"
            >
              Send {count} certificate {count === 1 ? 'email' : 'emails'}?
            </h2>
            <p className="text-[13px] text-[#5C5C60] dark:text-[#A1A1A6] mt-1">
              From <span className="font-medium text-[#0D0D0D] dark:text-[#F5F5F7]">{senderEmail}</span> with each recipient’s PNG attached.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSending}
            aria-label="Cancel sending emails"
            className="w-9 h-9 inline-flex items-center justify-center rounded-full text-[#6E6E73] hover:text-[#0D0D0D] dark:hover:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#242429] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
          <div>
            <div className="text-[12px] font-medium text-[#6E6E73] dark:text-[#8E8E93] mb-2">
              Recipients ({count})
            </div>
            <ul className="max-h-40 overflow-y-auto divide-y divide-black/[0.05] dark:divide-white/[0.06] border border-black/[0.07] dark:border-white/[0.09] rounded-xl bg-[#FAFAFA] dark:bg-[#1D1D22]">
              {recipients.map((person, idx) => (
                <li key={`${person.email}-${idx}`} className="px-3.5 py-2.5 text-[13px]">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-medium text-[#0D0D0D] dark:text-[#F5F5F7] truncate">
                      {person.name}
                    </span>
                    <span className="font-mono text-[11px] text-[#5C5C60] dark:text-[#A1A1A6] truncate">
                      {person.email}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="text-[12px] font-medium text-[#6E6E73] dark:text-[#8E8E93] mb-1.5">
              Subject preview
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1F1F24] text-[13px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7]">
              {subjectPreview}
            </div>
          </div>

          <div>
            <div className="text-[12px] font-medium text-[#6E6E73] dark:text-[#8E8E93] mb-1.5">
              Message preview
            </div>
            <pre className="whitespace-pre-wrap font-sans text-[12px] leading-relaxed text-[#5C5C60] dark:text-[#A1A1A6] px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1F1F24] max-h-36 overflow-y-auto">
              {bodyPreview}
            </pre>
          </div>
          {error && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] dark:bg-[#3B1818] text-[12px] leading-relaxed text-[#991B1B] dark:text-[#FCA5A5]"
            >
              {error}
            </div>
          )}
        </div>

        <div className="px-5 sm:px-6 py-4 pb-safe border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSending}
            className="min-h-[42px] px-4 py-2 text-[13px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7] bg-white dark:bg-[#1D1D22] border border-black/[0.08] dark:border-white/[0.12] rounded-full hover:bg-[#FAFAFA] dark:hover:bg-[#2A2A32] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSending}
            className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 text-[13px] font-medium text-white bg-[#0D0D0D] dark:text-[#0D0D0D] dark:bg-[#F5F5F7] rounded-full hover:bg-[#262626] dark:hover:bg-white disabled:opacity-60"
          >
            <Mail className="w-3.5 h-3.5" />
            {isSending
              ? 'Sending…'
              : `Confirm & Send ${count}`}
          </button>
        </div>
      </div>
    </div>
  );
}
