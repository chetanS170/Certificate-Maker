import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  FileSpreadsheet,
  Mail,
  Upload,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  BatchRow,
  CertificateDraft,
  EmailDeliveryStatus,
  EmailTemplateSettings,
  IssuedCertificate,
} from '../types/certificate';
import {
  buildCsvExport,
  DEFAULT_EMAIL_TEMPLATE,
  interpolateEmailTemplate,
  parseBatchCsv,
  SAMPLE_BATCH_CSV,
} from '../utils/certificateLogic';
import {
  downloadTextFile,
  renderCertificateToPngBase64,
} from '../utils/exportCertificate';
import { GmailAuthError, GmailConfigError, sendCertificateViaGmail } from '../utils/gmailService';
import {
  downloadExcelTemplate,
  readSpreadsheetToCsvText,
} from '../utils/spreadsheet';
import { CertificateCanvas } from './CertificateCanvas';
import { GoogleSignInButton } from './GoogleSignInButton';
import { SendConfirmModal } from './SendConfirmModal';

interface BatchViewProps {
  baseDraft: CertificateDraft;
  existingIds: Set<string>;
  onIssueBatch: (records: IssuedCertificate[]) => void;
  gmailUser: User | null;
  gmailToken: string | null;
  isSigningInGmail: boolean;
  onGmailSignIn: () => Promise<void>;
  onGmailSignOut: () => Promise<void>;
  onGmailAuthExpired: (reason?: string) => void;
  gmailNotice: string | null;
}

export function BatchView({
  baseDraft,
  existingIds,
  onIssueBatch,
  gmailUser,
  gmailToken,
  isSigningInGmail,
  onGmailSignIn,
  onGmailSignOut,
  onGmailAuthExpired,
  gmailNotice,
}: BatchViewProps) {
  const [rawCsv, setRawCsv] = useState(SAMPLE_BATCH_CSV);
  const [sourceLabel, setSourceLabel] = useState<string | null>(null);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [issuedBanner, setIssuedBanner] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showMessageEditor, setShowMessageEditor] = useState(false);
  const [emailTemplate, setEmailTemplate] = useState<EmailTemplateSettings>(DEFAULT_EMAIL_TEMPLATE);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [deliveryMap, setDeliveryMap] = useState<
    Record<string, { status: EmailDeliveryStatus; error?: string }>
  >({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const parsedRows: BatchRow[] = useMemo(
    () =>
      parseBatchCsv(
        rawCsv,
        {
          courseTitle: baseDraft.fields.courseTitle,
          completionDate: baseDraft.fields.completionDate,
          duration: baseDraft.fields.duration,
          distinction: baseDraft.fields.distinction,
        },
        existingIds,
      ),
    [rawCsv, baseDraft.fields, existingIds],
  );

  const validRows = parsedRows.filter((row) => row.valid);
  const emailableRows = parsedRows.filter((row) => row.valid && row.emailValid);
  const invalidCount = parsedRows.length - validRows.length;

  const safeIndex =
    parsedRows.length === 0 ? 0 : Math.min(previewIndex, parsedRows.length - 1);
  const activeRow = parsedRows[safeIndex];

  const previewDraft: CertificateDraft = activeRow
    ? {
        ...baseDraft,
        fields: {
          ...baseDraft.fields,
          recipientName: activeRow.recipientName || 'Recipient Name',
          recipientEmail: activeRow.email,
          courseTitle: activeRow.courseTitle || baseDraft.fields.courseTitle,
          completionDate: activeRow.completionDate || baseDraft.fields.completionDate,
          duration: activeRow.duration || baseDraft.fields.duration,
          distinction: activeRow.distinction || baseDraft.fields.distinction,
          credentialId: activeRow.valid ? activeRow.credentialId : 'PENDING-ID',
        },
        visibility: {
          ...baseDraft.visibility,
          showDistinction: Boolean(activeRow.distinction || baseDraft.visibility.showDistinction),
        },
      }
    : baseDraft;

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setIssuedBanner(null);
    setDeliveryMap({});
    try {
      const { csvText, sheetName } = await readSpreadsheetToCsvText(file);
      if (!csvText.trim()) {
        setUploadError('The uploaded file appears to be empty.');
      } else {
        setRawCsv(csvText);
        setSourceLabel(`${file.name}${sheetName && sheetName !== file.name ? ` · ${sheetName}` : ''}`);
        setPreviewIndex(0);
      }
    } catch {
      setUploadError('Could not read that file. Please upload a valid .xlsx, .xls, or .csv spreadsheet.');
    } finally {
      event.target.value = '';
    }
  };

  const buildRecordsFromRows = (rows: BatchRow[], sentIds?: Set<string>): IssuedCertificate[] => {
    const now = new Date().toISOString();
    return rows.map((row, idx) => ({
      id: `batch-${Date.now()}-${idx}-${row.credentialId}`,
      issuedAt: now,
      source: 'batch',
      templateId: baseDraft.templateId,
      accentId: baseDraft.accentId,
      emailSentAt: sentIds?.has(row.credentialId) ? now : undefined,
      fields: {
        ...baseDraft.fields,
        recipientName: row.recipientName,
        recipientEmail: row.email,
        courseTitle: row.courseTitle,
        completionDate: row.completionDate,
        duration: row.duration,
        distinction: row.distinction,
        credentialId: row.credentialId,
      },
      visibility: {
        ...baseDraft.visibility,
        showDistinction: Boolean(row.distinction),
      },
    }));
  };

  const handleIssueAll = () => {
    if (validRows.length === 0) return;
    const records = buildRecordsFromRows(validRows);
    onIssueBatch(records);
    setIssuedBanner(
      `Issued ${records.length} certificate${records.length === 1 ? '' : 's'} to the Registry.`,
    );
  };

  const handleExportManifest = () => {
    if (validRows.length === 0) return;
    const tempRecords = buildRecordsFromRows(validRows);
    downloadTextFile(buildCsvExport(tempRecords), 'laurel-batch-manifest.csv');
  };

  const handleRequestSend = () => {
    if (!gmailToken || !gmailUser) {
      setIssuedBanner('Connect your Gmail account first to email certificates.');
      return;
    }
    if (emailableRows.length === 0) {
      setIssuedBanner('Add at least one valid email address in your spreadsheet to send emails.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmSendAll = async () => {
    if (!gmailToken) {
      setConfirmOpen(false);
      onGmailAuthExpired();
      return;
    }

    setIsSending(true);
    setUploadError(null);
    setIssuedBanner(null);
    const sentIds = new Set<string>();
    let failedCount = 0;
    let firstErrorMessage: string | null = null;

    for (const row of emailableRows) {
      const key = `${row.rowIndex}-${row.credentialId}`;
      setDeliveryMap((prev) => ({ ...prev, [key]: { status: 'sending' } }));

      const certDraft: CertificateDraft = {
        ...baseDraft,
        fields: {
          ...baseDraft.fields,
          recipientName: row.recipientName,
          recipientEmail: row.email,
          courseTitle: row.courseTitle,
          completionDate: row.completionDate,
          duration: row.duration,
          distinction: row.distinction,
          credentialId: row.credentialId,
        },
        visibility: {
          ...baseDraft.visibility,
          showDistinction: Boolean(row.distinction),
        },
      };

      try {
        const { base64, filename } = await renderCertificateToPngBase64(certDraft);
        const subject = interpolateEmailTemplate(emailTemplate.subject, certDraft.fields);
        const body = interpolateEmailTemplate(emailTemplate.body, certDraft.fields);

        await sendCertificateViaGmail(gmailToken, {
          to: row.email,
          subject,
          body,
          pngBase64: base64,
          filename,
        });

        sentIds.add(row.credentialId);
        setDeliveryMap((prev) => ({ ...prev, [key]: { status: 'sent' } }));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Send failed';
        if (!firstErrorMessage) firstErrorMessage = message;
        failedCount += 1;

        if (err instanceof GmailAuthError) {
          setDeliveryMap((prev) => ({
            ...prev,
            [key]: { status: 'failed', error: 'Reconnect Gmail' },
          }));
          onGmailAuthExpired(err.message);
          break;
        }

        if (err instanceof GmailConfigError) {
          setDeliveryMap((prev) => ({
            ...prev,
            [key]: { status: 'failed', error: 'Gmail API setup needed' },
          }));
          break;
        }

        setDeliveryMap((prev) => ({
          ...prev,
          [key]: {
            status: 'failed',
            error: message,
          },
        }));
      }
    }

    if (sentIds.size > 0) {
      const sentRows = emailableRows.filter((row) => sentIds.has(row.credentialId));
      onIssueBatch(buildRecordsFromRows(sentRows, sentIds));
    }

    setIsSending(false);
    setConfirmOpen(false);
    if (firstErrorMessage) {
      setUploadError(firstErrorMessage);
    }
    if (sentIds.size > 0 || !firstErrorMessage) {
      setIssuedBanner(
        failedCount > 0
          ? `Sent ${sentIds.size} email${sentIds.size === 1 ? '' : 's'}. ${failedCount} failed—see error details above.`
          : `Successfully emailed ${sentIds.size} certificate${sentIds.size === 1 ? '' : 's'} and saved them to the Registry.`,
      );
    }
  };

  const samplePreviewRow = emailableRows[0];
  const samplePreviewFields = {
    ...baseDraft.fields,
    recipientName: samplePreviewRow?.recipientName ?? baseDraft.fields.recipientName,
    courseTitle: samplePreviewRow?.courseTitle ?? baseDraft.fields.courseTitle,
    completionDate: samplePreviewRow?.completionDate ?? baseDraft.fields.completionDate,
    credentialId: samplePreviewRow?.credentialId ?? baseDraft.fields.credentialId,
    duration: samplePreviewRow?.duration ?? baseDraft.fields.duration,
  };

  return (
    <main className="no-print max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 py-5 md:py-9">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 md:pb-7 border-b border-black/[0.06] dark:border-white/[0.08]">
        <div>
          <h1 className="font-serif text-[clamp(2rem,3.6vw,3.35rem)] font-medium leading-[1.0] tracking-[-0.035em] text-[#0D0D0D] dark:text-[#F5F5F7]">
            Issue &amp; email an entire cohort.
          </h1>
          <p className="font-serif italic text-[17px] md:text-[20px] text-[#5C5C60] dark:text-[#A1A1A6] mt-1.5 leading-snug">
            Upload an Excel (.xlsx) or CSV roster with emails to generate and send certificates directly via Gmail.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportManifest}
            disabled={validRows.length === 0}
            className="min-h-[44px] md:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-[13px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7] bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] rounded-full hover:bg-[#FAFAFA] dark:hover:bg-[#2C2C2E] disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleIssueAll}
            disabled={validRows.length === 0}
            className="min-h-[44px] md:min-h-[38px] inline-flex items-center justify-center px-4 py-2 text-[13px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#242429] rounded-full hover:bg-[#EBEBED] dark:hover:bg-[#2E2E35] disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            Save All ({validRows.length})
          </button>
          <button
            type="button"
            onClick={handleRequestSend}
            disabled={isSending || !gmailToken || emailableRows.length === 0}
            className="col-span-2 sm:col-span-1 min-h-[44px] md:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-5 py-2 text-[13px] font-medium text-white bg-[#0D0D0D] dark:text-[#0D0D0D] dark:bg-[#F5F5F7] rounded-full hover:bg-[#262626] dark:hover:bg-white disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Mail className="w-3.5 h-3.5" />
            {isSending ? 'Sending…' : `Send Emails (${emailableRows.length})`}
          </button>
        </div>
      </div>

      {issuedBanner && (
        <div
          role="status"
          className="mt-5 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E] text-[14px] text-[#0D0D0D] dark:text-[#F5F5F7]"
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{issuedBanner}</span>
        </div>
      )}

      {uploadError && (
        <div
          role="alert"
          className="mt-5 px-4 py-3 rounded-xl bg-[#FEF2F2] dark:bg-[#3B1818] text-[13px] text-[#991B1B] dark:text-[#FCA5A5]"
        >
          {uploadError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-6 lg:gap-8 xl:gap-12 pt-6 md:pt-8 items-start">
        {/* Left: Gmail Connection + Spreadsheet Input + Parsed Roster */}
        <section className="space-y-5 min-w-0 order-2 lg:order-1">
          {/* Gmail Sender Connection Panel */}
          <div className="border border-black/[0.07] dark:border-white/[0.09] rounded-2xl p-4 sm:p-5 bg-white dark:bg-[#141417]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-[#0D0D0D] dark:text-[#F5F5F7]">
                  Gmail delivery
                </div>
                {gmailUser && gmailToken ? (
                  <p className="text-[13px] text-[#5C5C60] dark:text-[#A1A1A6] mt-0.5 truncate">
                    Connected as{' '}
                    <span className="font-medium text-[#0D0D0D] dark:text-[#F5F5F7]">
                      {gmailUser.email}
                    </span>
                  </p>
                ) : (
                  <p className="text-[13px] text-[#5C5C60] dark:text-[#A1A1A6] mt-0.5">
                    Sign in with Google to send each certificate PNG from your Gmail account.
                  </p>
                )}
              </div>

              {gmailUser && gmailToken ? (
                <button
                  type="button"
                  onClick={onGmailSignOut}
                  className="min-h-[38px] px-4 py-1.5 text-[12px] font-medium text-[#5C5C60] dark:text-[#A1A1A6] border border-black/[0.09] dark:border-white/[0.12] rounded-full hover:text-[#0D0D0D] dark:hover:text-[#F5F5F7] hover:bg-[#FAFAFA] dark:hover:bg-[#1F1F24] transition-colors whitespace-nowrap self-start sm:self-auto"
                >
                  Disconnect
                </button>
              ) : (
                <div className="self-start sm:self-auto">
                  <GoogleSignInButton
                    onClick={onGmailSignIn}
                    isSigningIn={isSigningInGmail}
                  />
                </div>
              )}
            </div>

            {gmailNotice && (
              <p className="mt-3 text-[12px] text-[#B91C1C] dark:text-[#FCA5A5]">{gmailNotice}</p>
            )}

            {/* Collapsible Email Message Composer */}
            <div className="mt-4 pt-3.5 border-t border-black/[0.06] dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => setShowMessageEditor((open) => !open)}
                aria-expanded={showMessageEditor}
                className="w-full flex items-center justify-between text-[13px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7]"
              >
                <span>Customize email subject &amp; message</span>
                {showMessageEditor ? (
                  <ChevronUp className="w-4 h-4 text-[#6E6E73]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#6E6E73]" />
                )}
              </button>

              {showMessageEditor && (
                <div className="mt-3.5 space-y-3">
                  <div>
                    <label
                      htmlFor="email-subject"
                      className="block text-[12px] font-medium text-[#5C5C60] dark:text-[#A1A1A6] mb-1"
                    >
                      Subject line
                    </label>
                    <input
                      id="email-subject"
                      type="text"
                      value={emailTemplate.subject}
                      onChange={(e) =>
                        setEmailTemplate((prev) => ({ ...prev, subject: e.target.value }))
                      }
                      className="w-full min-h-[42px] px-3.5 py-2 text-[15px] md:text-[13px] text-[#0D0D0D] dark:text-[#F5F5F7] bg-[#FAFAFA] dark:bg-[#1D1D22] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:bg-white dark:focus:bg-[#242429] focus:border-[#0D0D0D] dark:focus:border-[#F5F5F7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="email-body"
                      className="block text-[12px] font-medium text-[#5C5C60] dark:text-[#A1A1A6] mb-1"
                    >
                      Message body
                    </label>
                    <textarea
                      id="email-body"
                      rows={5}
                      value={emailTemplate.body}
                      onChange={(e) =>
                        setEmailTemplate((prev) => ({ ...prev, body: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 text-[14px] md:text-[13px] leading-relaxed text-[#0D0D0D] dark:text-[#F5F5F7] bg-[#FAFAFA] dark:bg-[#1D1D22] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:bg-white dark:focus:bg-[#242429] focus:border-[#0D0D0D] dark:focus:border-[#F5F5F7] focus:outline-none resize-y"
                    />
                    <p className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] mt-1">
                      Placeholders: <span className="font-mono">{'{name}'}</span>,{' '}
                      <span className="font-mono">{'{course}'}</span>,{' '}
                      <span className="font-mono">{'{organization}'}</span>,{' '}
                      <span className="font-mono">{'{date}'}</span>,{' '}
                      <span className="font-mono">{'{id}'}</span>
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Excel / CSV Roster Input */}
          <div className="border border-black/[0.07] dark:border-white/[0.09] rounded-2xl p-4 sm:p-5 bg-white dark:bg-[#141417]">
            <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
              <div className="min-w-0">
                <label
                  htmlFor="batch-csv-input"
                  className="text-[13px] font-semibold text-[#0D0D0D] dark:text-[#F5F5F7]"
                >
                  Learner roster (Excel / CSV)
                </label>
                {sourceLabel && (
                  <p className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] truncate">
                    Loaded: {sourceLabel}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#242429] rounded-lg hover:bg-[#EBEBED] dark:hover:bg-[#2E2E35] transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload .xlsx / .csv
                </button>
                <button
                  type="button"
                  onClick={() => downloadExcelTemplate(baseDraft.fields)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-[#5C5C60] dark:text-[#A1A1A6] hover:text-[#0D0D0D] dark:hover:text-[#F5F5F7] transition-colors whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Excel template
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRawCsv(SAMPLE_BATCH_CSV);
                    setSourceLabel(null);
                    setPreviewIndex(0);
                    setIssuedBanner(null);
                    setDeliveryMap({});
                    setUploadError(null);
                  }}
                  className="min-h-[38px] px-2 py-1.5 text-[12px] font-medium text-[#5C5C60] dark:text-[#A1A1A6] hover:text-[#0D0D0D] dark:hover:text-[#F5F5F7] transition-colors whitespace-nowrap"
                >
                  Sample
                </button>
              </div>
            </div>

            <textarea
              id="batch-csv-input"
              rows={6}
              value={rawCsv}
              onChange={(e) => {
                setRawCsv(e.target.value);
                setSourceLabel(null);
                setPreviewIndex(0);
                setIssuedBanner(null);
                setDeliveryMap({});
              }}
              spellCheck={false}
              placeholder="Recipient Name,Email,Course Title,Completion Date,Duration,Distinction"
              className="w-full px-3.5 py-3 font-mono text-[13px] md:text-[12px] leading-relaxed text-[#0D0D0D] dark:text-[#F5F5F7] bg-[#FAFAFA] dark:bg-[#1D1D22] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:bg-white dark:focus:bg-[#242429] focus:border-[#0D0D0D] dark:focus:border-[#F5F5F7] focus:outline-none resize-y"
            />
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#6E6E73] dark:text-[#8E8E93]">
              <span>Supports .xlsx, .xls, and .csv files with an Email column.</span>
              <span className="tabular-nums">
                {emailableRows.length} email-ready · {validRows.length} valid
                {invalidCount > 0 ? ` · ${invalidCount} issue${invalidCount === 1 ? '' : 's'}` : ''}
              </span>
            </div>
          </div>

          {/* Parsed Roster — native mobile cards + desktop table */}
          <div className="border border-black/[0.07] dark:border-white/[0.09] rounded-2xl bg-white dark:bg-[#141417] overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
              <h2 className="text-[13px] font-semibold text-[#0D0D0D] dark:text-[#F5F5F7]">
                Parsed preview ({parsedRows.length})
              </h2>
              <span className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93]">Tap row to inspect</span>
            </div>

            {parsedRows.length === 0 ? (
              <div className="px-5 py-12 text-center text-[14px] text-[#6E6E73] dark:text-[#8E8E93]">
                Upload an Excel/CSV file or paste rows above to preview certificates.
              </div>
            ) : (
              <>
                {/* Mobile Native List */}
                <ul className="md:hidden divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                  {parsedRows.map((row, idx) => {
                    const isSelected = idx === safeIndex;
                    const key = `${row.rowIndex}-${row.credentialId}`;
                    const delivery = deliveryMap[key];
                    const statusLabel = delivery
                      ? delivery.status === 'sent'
                        ? 'Sent'
                        : delivery.status === 'sending'
                          ? 'Sending…'
                          : delivery.status === 'failed'
                            ? delivery.error || 'Failed'
                            : row.valid
                              ? 'Ready'
                              : row.error
                      : !row.valid
                        ? row.error
                        : row.emailError
                          ? row.emailError
                          : row.emailValid
                            ? 'Email ready'
                            : 'No email';
                    const isErr = !row.valid || Boolean(row.emailError) || delivery?.status === 'failed';
                    const isOk = delivery?.status === 'sent' || (!delivery && row.valid && row.emailValid);
                    return (
                      <li key={key}>
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewIndex(idx);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`w-full text-left px-4 py-3.5 transition-colors ${
                            isSelected
                              ? 'bg-[#F5F5F7] dark:bg-[#1F1F24]'
                              : 'hover:bg-[#FAFAFA] dark:hover:bg-[#1A1A1F]'
                          }`}
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-[15px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7] truncate">
                              {row.recipientName || 'Missing name'}
                            </span>
                            <span
                              className={`text-[12px] shrink-0 ${
                                isErr
                                  ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                                  : isOk
                                    ? 'text-[#166534] dark:text-[#86EFAC]'
                                    : 'text-[#6E6E73] dark:text-[#8E8E93]'
                              }`}
                            >
                              {statusLabel}
                            </span>
                          </div>
                          {row.email && (
                            <div className="font-mono text-[11px] text-[#5C5C60] dark:text-[#A1A1A6] truncate mt-0.5">
                              {row.email}
                            </div>
                          )}
                          <div className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93] truncate mt-0.5">
                            {row.courseTitle} · {row.credentialId}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-[12px] font-medium text-[#6E6E73] dark:text-[#8E8E93]">
                        <th className="py-2.5 pl-5 pr-3">Recipient</th>
                        <th className="py-2.5 px-3">Email</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Credential ID</th>
                        <th className="py-2.5 pl-3 pr-5 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsedRows.map((row, idx) => {
                        const isSelected = idx === safeIndex;
                        const key = `${row.rowIndex}-${row.credentialId}`;
                        const delivery = deliveryMap[key];
                        const statusLabel = delivery
                          ? delivery.status === 'sent'
                            ? 'Sent'
                            : delivery.status === 'sending'
                              ? 'Sending…'
                              : delivery.status === 'failed'
                                ? delivery.error || 'Failed'
                                : row.valid
                                  ? 'Ready'
                                  : row.error
                          : !row.valid
                            ? row.error
                            : row.emailError
                              ? row.emailError
                              : row.emailValid
                                ? 'Email ready'
                                : 'No email';
                        const isErr = !row.valid || Boolean(row.emailError) || delivery?.status === 'failed';
                        const isOk = delivery?.status === 'sent' || (!delivery && row.valid && row.emailValid);
                        return (
                          <tr
                            key={key}
                            onClick={() => setPreviewIndex(idx)}
                            className={`border-b last:border-b-0 border-black/[0.05] dark:border-white/[0.06] text-[13px] cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[#F5F5F7] dark:bg-[#1F1F24]'
                                : 'hover:bg-[#FAFAFA] dark:hover:bg-[#1A1A1F]'
                            }`}
                          >
                            <td className="py-3 pl-5 pr-3 font-medium text-[#0D0D0D] dark:text-[#F5F5F7] whitespace-nowrap">
                              {row.recipientName || 'Missing name'}
                            </td>
                            <td className="py-3 px-3 text-[12px] text-[#5C5C60] dark:text-[#A1A1A6] max-w-[200px] truncate">
                              {row.email || '—'}
                            </td>
                            <td className="py-3 px-3 font-mono text-[12px] text-[#5C5C60] dark:text-[#A1A1A6] tabular-nums whitespace-nowrap">
                              {row.credentialId}
                            </td>
                            <td
                              title={delivery?.error || statusLabel}
                              className={`py-3 pl-3 pr-5 text-right text-[12px] max-w-[160px] truncate whitespace-nowrap ${
                                isErr
                                  ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                                  : isOk
                                    ? 'text-[#166534] dark:text-[#86EFAC]'
                                    : 'text-[#6E6E73] dark:text-[#8E8E93]'
                              }`}
                            >
                              {statusLabel}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Right: Live Cohort Certificate Preview Deck (first on mobile) */}
        <section
          aria-label="Selected batch certificate preview"
          className="order-1 lg:order-2 lg:sticky lg:top-24 min-w-0"
        >
          <div className="bg-[#F5F5F7] dark:bg-[#16161A] border border-transparent dark:border-white/[0.06] rounded-2xl sm:rounded-[28px] p-4 sm:p-8 transition-colors">
            <div className="flex items-baseline justify-between gap-4 mb-3.5 sm:mb-4">
              <div className="min-w-0">
                <div className="font-serif text-[22px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7] leading-tight truncate">
                  {activeRow ? activeRow.recipientName || 'Recipient Name' : 'No row selected'}
                </div>
                <div className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93] mt-0.5 tabular-nums truncate">
                  {parsedRows.length > 0
                    ? `${activeRow?.email ? `${activeRow.email} · ` : ''}${safeIndex + 1} of ${parsedRows.length}`
                    : 'Using active Studio layout'}
                </div>
              </div>
              {activeRow && activeRow.valid && (
                <span className="hidden sm:inline font-mono text-[12px] text-[#5C5C60] dark:text-[#A1A1A6] tabular-nums shrink-0">
                  {activeRow.credentialId}
                </span>
              )}
            </div>

            <div className="certificate-paper-shadow">
              <CertificateCanvas draft={previewDraft} />
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPreviewIndex((i) =>
                      parsedRows.length ? (i - 1 + parsedRows.length) % parsedRows.length : 0,
                    )
                  }
                  disabled={parsedRows.length <= 1}
                  aria-label="Previous recipient in batch"
                  className="w-10 h-10 inline-flex items-center justify-center rounded-full bg-white dark:bg-[#242429] border border-black/[0.09] dark:border-white/[0.12] text-[#0D0D0D] dark:text-[#F5F5F7] hover:border-black/25 dark:hover:border-white/30 disabled:opacity-35 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewIndex((i) => (parsedRows.length ? (i + 1) % parsedRows.length : 0))
                  }
                  disabled={parsedRows.length <= 1}
                  aria-label="Next recipient in batch"
                  className="w-10 h-10 inline-flex items-center justify-center rounded-full bg-white dark:bg-[#242429] border border-black/[0.09] dark:border-white/[0.12] text-[#0D0D0D] dark:text-[#F5F5F7] hover:border-black/25 dark:hover:border-white/30 disabled:opacity-35 transition-colors"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <span className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93] text-right">
                Uses active Studio format &amp; ink.
              </span>
            </div>
          </div>
        </section>
      </div>

      <SendConfirmModal
        open={confirmOpen}
        senderEmail={gmailUser?.email ?? 'your Google account'}
        recipients={emailableRows.map((row) => ({
          name: row.recipientName,
          email: row.email,
          courseTitle: row.courseTitle,
        }))}
        subjectPreview={interpolateEmailTemplate(emailTemplate.subject, samplePreviewFields)}
        bodyPreview={interpolateEmailTemplate(emailTemplate.body, samplePreviewFields)}
        isSending={isSending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirmSendAll}
      />
    </main>
  );
}
