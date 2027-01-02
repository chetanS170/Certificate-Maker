import { useMemo, useState } from 'react';
import { Download, Eye, Mail, Pencil, Search, Trash2 } from 'lucide-react';
import type { IssuedCertificate } from '../types/certificate';
import { buildCsvExport, formatDisplayDate } from '../utils/certificateLogic';
import { downloadTextFile } from '../utils/exportCertificate';

interface RegistryViewProps {
  certificates: IssuedCertificate[];
  onPreview: (cert: IssuedCertificate) => void;
  onEditInStudio: (cert: IssuedCertificate) => void;
  onDownloadPng: (cert: IssuedCertificate) => Promise<void>;
  onSendEmail: (cert: IssuedCertificate) => void;
  onDelete: (id: string) => void;
  onGoToStudio: () => void;
}

export function RegistryView({
  certificates,
  onPreview,
  onEditInStudio,
  onDownloadPng,
  onSendEmail,
  onDelete,
  onGoToStudio,
}: RegistryViewProps) {
  const [query, setQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');

  const courses = useMemo(() => {
    const unique = new Set(certificates.map((c) => c.fields.courseTitle).filter(Boolean));
    return Array.from(unique).sort();
  }, [certificates]);

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return certificates.filter((cert) => {
      if (courseFilter !== 'all' && cert.fields.courseTitle !== courseFilter) return false;
      if (!trimmed) return true;
      return (
        cert.fields.recipientName.toLowerCase().includes(trimmed) ||
        (cert.fields.recipientEmail ?? '').toLowerCase().includes(trimmed) ||
        cert.fields.credentialId.toLowerCase().includes(trimmed) ||
        cert.fields.courseTitle.toLowerCase().includes(trimmed)
      );
    });
  }, [certificates, query, courseFilter]);

  const handleExportAll = () => {
    if (filtered.length === 0) return;
    downloadTextFile(buildCsvExport(filtered), 'laurel-issued-registry.csv');
  };

  return (
    <main className="no-print max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 py-5 md:py-9">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 md:pb-7 border-b border-black/[0.06] dark:border-white/[0.08]">
        <div>
          <h1 className="font-serif text-[clamp(2rem,3.6vw,3.35rem)] font-medium leading-[1.0] tracking-[-0.035em] text-[#0D0D0D] dark:text-[#F5F5F7]">
            Issued registry.
          </h1>
          <p className="font-serif italic text-[17px] md:text-[20px] text-[#5C5C60] dark:text-[#A1A1A6] mt-1.5 leading-snug">
            Search by recipient name, email, or credential ID to preview, revise, email, or re-export.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportAll}
          disabled={filtered.length === 0}
          className="min-h-[42px] md:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-[13px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7] bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] rounded-full hover:bg-[#FAFAFA] dark:hover:bg-[#2C2C2E] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV ({filtered.length})
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-5 md:py-6">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="w-4 h-4 text-[#86868B] dark:text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, course, or ID…"
            aria-label="Search issued certificates"
            className="w-full min-h-[44px] md:min-h-[40px] pl-10 pr-4 py-2 text-[16px] md:text-[14px] text-[#0D0D0D] dark:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-transparent dark:border-white/[0.06] rounded-full placeholder:text-[#6E6E73] dark:placeholder:text-[#8E8E93] focus:bg-white dark:focus:bg-[#242429] focus:border-[#0D0D0D] dark:focus:border-[#F5F5F7] focus:outline-none transition-colors"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <label htmlFor="course-filter" className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93] whitespace-nowrap">
            Course
          </label>
          <select
            id="course-filter"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="flex-1 sm:flex-none min-h-[42px] md:min-h-[38px] px-3.5 py-2 text-[15px] md:text-[13px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7] bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] rounded-xl focus:border-[#0D0D0D] dark:focus:border-[#F5F5F7] focus:outline-none sm:max-w-[260px]"
          >
            <option value="all">All courses ({certificates.length})</option>
            {courses.map((course) => (
              <option key={course} value={course}>
                {course}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Ledger — native mobile cards + desktop table */}
      <div className="border border-black/[0.07] dark:border-white/[0.09] rounded-2xl bg-white dark:bg-[#141417] overflow-hidden">
        {certificates.length === 0 ? (
          <div className="px-6 py-20 text-center">
            <h2 className="font-serif text-[28px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7]">
              No certificates issued yet.
            </h2>
            <p className="text-[14px] text-[#6E6E73] dark:text-[#8E8E93] mt-2 max-w-md mx-auto">
              Create your first certificate in the Studio or generate an entire cohort in Batch Issue.
            </p>
            <button
              type="button"
              onClick={onGoToStudio}
              className="mt-6 min-h-[44px] px-5 py-2.5 text-[13px] font-medium text-white bg-[#0D0D0D] dark:text-[#0D0D0D] dark:bg-[#F5F5F7] rounded-full hover:bg-[#262626] dark:hover:bg-white transition-colors"
            >
              Open Studio
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-[15px] text-[#0D0D0D] dark:text-[#F5F5F7] font-medium">
              No matching certificates
            </p>
            <p className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93] mt-1">
              Try a different recipient name, email, course filter, or credential ID.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Native Card Rows */}
            <ul className="md:hidden divide-y divide-black/[0.06] dark:divide-white/[0.07]">
              {filtered.map((cert) => (
                <li key={cert.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[16px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7] truncate">
                        {cert.fields.recipientName}
                      </div>
                      <div className="text-[13px] text-[#5C5C60] dark:text-[#A1A1A6] mt-0.5 leading-snug">
                        {cert.fields.courseTitle}
                      </div>
                      {cert.fields.recipientEmail && (
                        <div className="font-mono text-[11px] text-[#6E6E73] dark:text-[#8E8E93] mt-0.5 truncate">
                          {cert.fields.recipientEmail}
                          {cert.emailSentAt ? ' · Emailed' : ''}
                        </div>
                      )}
                    </div>
                    <span className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] capitalize shrink-0 pt-0.5">
                      {cert.templateId}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2 text-[12px] text-[#6E6E73] dark:text-[#8E8E93]">
                    <span className="font-mono text-[#0D0D0D] dark:text-[#E5E5EA] tabular-nums">
                      {cert.fields.credentialId}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {formatDisplayDate(cert.fields.completionDate)}
                    </span>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-black/[0.05] dark:border-white/[0.06] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onPreview(cert)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-[#F5F5F7] dark:bg-[#242429] text-[12px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview
                    </button>
                    <div className="flex items-center gap-0.5">
                      {cert.fields.recipientEmail && (
                        <button
                          type="button"
                          onClick={() => onSendEmail(cert)}
                          aria-label={`Email certificate to ${cert.fields.recipientName}`}
                          className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-[#5C5C60] dark:text-[#A1A1A6] hover:bg-[#F5F5F7] dark:hover:bg-[#242429]"
                        >
                          <Mail className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEditInStudio(cert)}
                        aria-label={`Edit certificate for ${cert.fields.recipientName} in Studio`}
                        className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-[#5C5C60] dark:text-[#A1A1A6] hover:bg-[#F5F5F7] dark:hover:bg-[#242429]"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDownloadPng(cert)}
                        aria-label={`Download PNG for ${cert.fields.recipientName}`}
                        className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-[#5C5C60] dark:text-[#A1A1A6] hover:bg-[#F5F5F7] dark:hover:bg-[#242429]"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(cert.id)}
                        aria-label={`Delete certificate for ${cert.fields.recipientName}`}
                        className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-[#5C5C60] dark:text-[#A1A1A6] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3B1818]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-[12px] font-medium text-[#6E6E73] dark:text-[#8E8E93]">
                    <th className="py-3.5 pl-6 pr-3">Recipient</th>
                    <th className="py-3.5 px-3">Course</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Completed</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Credential ID</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Delivery</th>
                    <th className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((cert) => (
                    <tr
                      key={cert.id}
                      className="border-b last:border-b-0 border-black/[0.05] dark:border-white/[0.06] text-[14px] hover:bg-[#FAFAFA] dark:hover:bg-[#1A1A1F] transition-colors"
                    >
                      <td className="py-4 pl-6 pr-3 whitespace-nowrap">
                        <div className="font-medium text-[#0D0D0D] dark:text-[#F5F5F7]">
                          {cert.fields.recipientName}
                        </div>
                        {cert.fields.recipientEmail && (
                          <div className="font-mono text-[11px] text-[#6E6E73] dark:text-[#8E8E93]">
                            {cert.fields.recipientEmail}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-3 text-[#5C5C60] dark:text-[#A1A1A6] max-w-[260px] truncate">
                        {cert.fields.courseTitle}
                      </td>
                      <td className="py-4 px-3 text-[13px] text-[#5C5C60] dark:text-[#A1A1A6] tabular-nums whitespace-nowrap">
                        {formatDisplayDate(cert.fields.completionDate)}
                      </td>
                      <td className="py-4 px-3 font-mono text-[12px] text-[#0D0D0D] dark:text-[#E5E5EA] tabular-nums whitespace-nowrap">
                        {cert.fields.credentialId}
                      </td>
                      <td className="py-4 px-3 text-[12px] whitespace-nowrap">
                        {cert.emailSentAt ? (
                          <span className="text-[#166534] dark:text-[#86EFAC]">Emailed</span>
                        ) : cert.fields.recipientEmail ? (
                          <span className="text-[#6E6E73] dark:text-[#8E8E93]">Not sent</span>
                        ) : (
                          <span className="text-[#6E6E73] dark:text-[#8E8E93] capitalize">
                            {cert.templateId} · {cert.source === 'batch' ? 'Batch' : 'Single'}
                          </span>
                        )}
                      </td>
                      <td className="py-4 pl-3 pr-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onPreview(cert)}
                            aria-label={`Preview certificate for ${cert.fields.recipientName}`}
                            title="Preview"
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#5C5C60] dark:text-[#A1A1A6] hover:text-[#0D0D0D] dark:hover:text-[#F5F5F7] hover:bg-[#F0F0F2] dark:hover:bg-[#2C2C32] transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {cert.fields.recipientEmail && (
                            <button
                              type="button"
                              onClick={() => onSendEmail(cert)}
                              aria-label={`Email certificate to ${cert.fields.recipientName}`}
                              title="Send via Gmail"
                              className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#5C5C60] dark:text-[#A1A1A6] hover:text-[#0D0D0D] dark:hover:text-[#F5F5F7] hover:bg-[#F0F0F2] dark:hover:bg-[#2C2C32] transition-colors"
                            >
                              <Mail className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditInStudio(cert)}
                            aria-label={`Edit certificate for ${cert.fields.recipientName} in Studio`}
                            title="Edit in Studio"
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#5C5C60] dark:text-[#A1A1A6] hover:text-[#0D0D0D] dark:hover:text-[#F5F5F7] hover:bg-[#F0F0F2] dark:hover:bg-[#2C2C32] transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDownloadPng(cert)}
                            aria-label={`Download PNG for ${cert.fields.recipientName}`}
                            title="Download PNG"
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#5C5C60] dark:text-[#A1A1A6] hover:text-[#0D0D0D] dark:hover:text-[#F5F5F7] hover:bg-[#F0F0F2] dark:hover:bg-[#2C2C32] transition-colors"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(cert.id)}
                            aria-label={`Delete certificate for ${cert.fields.recipientName}`}
                            title="Delete"
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#5C5C60] dark:text-[#A1A1A6] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3B1818] transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
