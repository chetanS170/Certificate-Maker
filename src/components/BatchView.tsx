import React, { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Download, FileSpreadsheet, Upload } from 'lucide-react';
import type { BatchRow, CertificateDraft, IssuedCertificate } from '../types/certificate';
import {
  buildCsvExport,
  parseBatchCsv,
  SAMPLE_BATCH_CSV,
} from '../utils/certificateLogic';
import { downloadTextFile } from '../utils/exportCertificate';
import { CertificateCanvas } from './CertificateCanvas';

interface BatchViewProps {
  baseDraft: CertificateDraft;
  existingIds: Set<string>;
  onIssueBatch: (records: IssuedCertificate[]) => void;
}

export function BatchView({ baseDraft, existingIds, onIssueBatch }: BatchViewProps) {
  const [rawCsv, setRawCsv] = useState(SAMPLE_BATCH_CSV);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [issuedBanner, setIssuedBanner] = useState<string | null>(null);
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

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawCsv(reader.result);
        setPreviewIndex(0);
        setIssuedBanner(null);
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleIssueAll = () => {
    if (validRows.length === 0) return;
    const now = new Date().toISOString();
    const records: IssuedCertificate[] = validRows.map((row, idx) => ({
      id: `batch-${Date.now()}-${idx}-${row.credentialId}`,
      issuedAt: now,
      source: 'batch',
      templateId: baseDraft.templateId,
      accentId: baseDraft.accentId,
      fields: {
        ...baseDraft.fields,
        recipientName: row.recipientName,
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

    onIssueBatch(records);
    setIssuedBanner(`Issued ${records.length} certificate${records.length === 1 ? '' : 's'} to the Registry.`);
  };

  const handleExportManifest = () => {
    if (validRows.length === 0) return;
    const now = new Date().toISOString();
    const tempRecords: IssuedCertificate[] = validRows.map((row, idx) => ({
      id: `preview-${idx}`,
      issuedAt: now,
      source: 'batch',
      templateId: baseDraft.templateId,
      accentId: baseDraft.accentId,
      fields: {
        ...baseDraft.fields,
        recipientName: row.recipientName,
        courseTitle: row.courseTitle,
        completionDate: row.completionDate,
        duration: row.duration,
        distinction: row.distinction,
        credentialId: row.credentialId,
      },
      visibility: { ...baseDraft.visibility },
    }));
    downloadTextFile(buildCsvExport(tempRecords), 'laurel-batch-manifest.csv');
  };

  return (
    <main className="no-print max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 py-5 md:py-9">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 md:pb-7 border-b border-black/[0.06] dark:border-white/[0.08]">
        <div>
          <h1 className="font-serif text-[clamp(2rem,3.6vw,3.35rem)] font-medium leading-[1.0] tracking-[-0.035em] text-[#0D0D0D] dark:text-[#F5F5F7]">
            Issue an entire cohort.
          </h1>
          <p className="font-serif italic text-[17px] md:text-[20px] text-[#5C5C60] dark:text-[#A1A1A6] mt-1.5 leading-snug">
            Paste learner rows or upload a CSV. Each recipient receives a unique credential ID.
          </p>
        </div>

        <div className="grid grid-cols-2 md:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportManifest}
            disabled={validRows.length === 0}
            className="min-h-[42px] md:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-[13px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7] bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] rounded-full hover:bg-[#FAFAFA] dark:hover:bg-[#2C2C2E] disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleIssueAll}
            disabled={validRows.length === 0}
            className="min-h-[42px] md:min-h-[38px] px-5 py-2 text-[13px] font-medium text-white bg-[#0D0D0D] dark:text-[#0D0D0D] dark:bg-[#F5F5F7] rounded-full hover:bg-[#262626] dark:hover:bg-white disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            Issue All ({validRows.length})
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

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.05fr] gap-6 lg:gap-8 xl:gap-12 pt-6 md:pt-8 items-start">
        {/* Left: CSV Input + Roster */}
        <section className="space-y-5 min-w-0 order-2 lg:order-1">
          <div className="border border-black/[0.07] dark:border-white/[0.09] rounded-2xl p-4 sm:p-5 bg-white dark:bg-[#141417]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <label htmlFor="batch-csv-input" className="text-[13px] font-semibold text-[#0D0D0D] dark:text-[#F5F5F7]">
                Learner roster (CSV)
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#242429] rounded-lg hover:bg-[#EBEBED] dark:hover:bg-[#2E2E35] transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload CSV
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRawCsv(SAMPLE_BATCH_CSV);
                    setPreviewIndex(0);
                    setIssuedBanner(null);
                  }}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-[#5C5C60] dark:text-[#A1A1A6] hover:text-[#0D0D0D] dark:hover:text-[#F5F5F7] transition-colors whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Sample
                </button>
              </div>
            </div>

            <textarea
              id="batch-csv-input"
              rows={7}
              value={rawCsv}
              onChange={(e) => {
                setRawCsv(e.target.value);
                setPreviewIndex(0);
                setIssuedBanner(null);
              }}
              spellCheck={false}
              placeholder="Recipient Name,Course Title,Completion Date,Duration,Distinction"
              className="w-full px-3.5 py-3 font-mono text-[13px] md:text-[12px] leading-relaxed text-[#0D0D0D] dark:text-[#F5F5F7] bg-[#FAFAFA] dark:bg-[#1D1D22] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:bg-white dark:focus:bg-[#242429] focus:border-[#0D0D0D] dark:focus:border-[#F5F5F7] focus:outline-none resize-y"
            />
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#6E6E73] dark:text-[#8E8E93]">
              <span>Blank course or date cells inherit Studio defaults.</span>
              <span className="tabular-nums">
                {validRows.length} ready
                {invalidCount > 0 ? ` · ${invalidCount} need attention` : ''}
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
                Paste learner rows above or load the sample cohort to preview certificates.
              </div>
            ) : (
              <>
                {/* Mobile Native List */}
                <ul className="md:hidden divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                  {parsedRows.map((row, idx) => {
                    const isSelected = idx === safeIndex;
                    return (
                      <li key={`${row.rowIndex}-${row.credentialId}`}>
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
                                row.valid
                                  ? 'text-[#166534] dark:text-[#86EFAC]'
                                  : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                              }`}
                            >
                              {row.valid ? 'Ready' : row.error}
                            </span>
                          </div>
                          <div className="text-[13px] text-[#5C5C60] dark:text-[#A1A1A6] truncate mt-0.5">
                            {row.courseTitle}
                          </div>
                          <div className="font-mono text-[11px] text-[#6E6E73] dark:text-[#8E8E93] tabular-nums mt-1">
                            {row.credentialId}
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
                        <th className="py-2.5 px-3">Course</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Credential ID</th>
                        <th className="py-2.5 pl-3 pr-5 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsedRows.map((row, idx) => {
                        const isSelected = idx === safeIndex;
                        return (
                          <tr
                            key={`${row.rowIndex}-${row.credentialId}`}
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
                            <td className="py-3 px-3 text-[#5C5C60] dark:text-[#A1A1A6] max-w-[230px] truncate">
                              {row.courseTitle}
                            </td>
                            <td className="py-3 px-3 font-mono text-[12px] text-[#5C5C60] dark:text-[#A1A1A6] tabular-nums whitespace-nowrap">
                              {row.credentialId}
                            </td>
                            <td
                              className={`py-3 pl-3 pr-5 text-right text-[12px] whitespace-nowrap ${
                                row.valid
                                  ? 'text-[#166534] dark:text-[#86EFAC]'
                                  : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                              }`}
                            >
                              {row.valid ? 'Ready' : row.error}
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
                <div className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93] mt-0.5 tabular-nums">
                  {parsedRows.length > 0
                    ? `Certificate ${safeIndex + 1} of ${parsedRows.length} · ${baseDraft.templateId}`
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
                    setPreviewIndex((i) => (parsedRows.length ? (i - 1 + parsedRows.length) % parsedRows.length : 0))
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
    </main>
  );
}
