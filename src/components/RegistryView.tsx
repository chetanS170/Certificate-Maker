import { useMemo, useState } from 'react';
import { Download, Eye, Pencil, Search, Trash2 } from 'lucide-react';
import type { IssuedCertificate } from '../types/certificate';
import { buildCsvExport, formatDisplayDate } from '../utils/certificateLogic';
import { downloadTextFile } from '../utils/exportCertificate';

interface RegistryViewProps {
  certificates: IssuedCertificate[];
  onPreview: (cert: IssuedCertificate) => void;
  onEditInStudio: (cert: IssuedCertificate) => void;
  onDownloadPng: (cert: IssuedCertificate) => Promise<void>;
  onDelete: (id: string) => void;
  onGoToStudio: () => void;
}

export function RegistryView({
  certificates,
  onPreview,
  onEditInStudio,
  onDownloadPng,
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
    <main className="no-print max-w-[1440px] mx-auto px-5 md:px-10 py-6 md:py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 md:pb-8 border-b border-black/[0.06]">
        <div>
          <h1 className="font-serif text-[clamp(2.25rem,3.6vw,3.35rem)] font-medium leading-[0.98] tracking-[-0.035em] text-[#0D0D0D]">
            Issued registry.
          </h1>
          <p className="font-serif italic text-[18px] md:text-[20px] text-[#5C5C60] mt-2 leading-snug">
            Search by recipient name or credential ID to preview, revise, or re-export any certificate.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportAll}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium text-[#0D0D0D] bg-white border border-black/[0.08] rounded-full hover:bg-[#FAFAFA] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV ({filtered.length})
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-6">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="w-4 h-4 text-[#86868B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, course, or credential ID…"
            aria-label="Search issued certificates"
            className="w-full pl-10 pr-4 py-2.5 text-[14px] text-[#0D0D0D] bg-[#F5F5F7] border border-transparent rounded-full placeholder:text-[#6E6E73] focus:bg-white focus:border-[#0D0D0D] focus:outline-none transition-colors"
          />
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="course-filter" className="text-[12px] text-[#6E6E73] whitespace-nowrap">
            Course
          </label>
          <select
            id="course-filter"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="px-3.5 py-2 text-[13px] font-medium text-[#0D0D0D] bg-white border border-black/[0.08] rounded-xl focus:border-[#0D0D0D] focus:outline-none max-w-[260px]"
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

      {/* Ledger Table */}
      <div className="border border-black/[0.07] rounded-2xl bg-white overflow-hidden">
        {certificates.length === 0 ? (
          <div className="px-6 py-20 text-center">
            <h2 className="font-serif text-[28px] font-medium text-[#0D0D0D]">
              No certificates issued yet.
            </h2>
            <p className="text-[14px] text-[#6E6E73] mt-2 max-w-md mx-auto">
              Create your first certificate in the Studio or generate an entire cohort in Batch Issue.
            </p>
            <button
              type="button"
              onClick={onGoToStudio}
              className="mt-6 px-5 py-2.5 text-[13px] font-medium text-white bg-[#0D0D0D] rounded-full hover:bg-[#262626] transition-colors"
            >
              Open Studio
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-[15px] text-[#0D0D0D] font-medium">No matching certificates</p>
            <p className="text-[13px] text-[#6E6E73] mt-1">
              Try a different recipient name, course filter, or credential ID.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-black/[0.06] text-[12px] font-medium text-[#6E6E73]">
                  <th className="py-3.5 pl-6 pr-3">Recipient</th>
                  <th className="py-3.5 px-3">Course</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Completed</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Credential ID</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Format</th>
                  <th className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((cert) => (
                  <tr
                    key={cert.id}
                    className="border-b last:border-b-0 border-black/[0.05] text-[14px] hover:bg-[#FAFAFA] transition-colors"
                  >
                    <td className="py-4 pl-6 pr-3 font-medium text-[#0D0D0D] whitespace-nowrap">
                      {cert.fields.recipientName}
                    </td>
                    <td className="py-4 px-3 text-[#5C5C60] max-w-[280px] truncate">
                      {cert.fields.courseTitle}
                    </td>
                    <td className="py-4 px-3 text-[13px] text-[#5C5C60] tabular-nums whitespace-nowrap">
                      {formatDisplayDate(cert.fields.completionDate)}
                    </td>
                    <td className="py-4 px-3 font-mono text-[12px] text-[#0D0D0D] tabular-nums whitespace-nowrap">
                      {cert.fields.credentialId}
                    </td>
                    <td className="py-4 px-3 text-[13px] text-[#6E6E73] capitalize whitespace-nowrap">
                      {cert.templateId} · {cert.source === 'batch' ? 'Batch' : 'Single'}
                    </td>
                    <td className="py-4 pl-3 pr-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onPreview(cert)}
                          aria-label={`Preview certificate for ${cert.fields.recipientName}`}
                          title="Preview"
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#5C5C60] hover:text-[#0D0D0D] hover:bg-[#F0F0F2] transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditInStudio(cert)}
                          aria-label={`Edit certificate for ${cert.fields.recipientName} in Studio`}
                          title="Edit in Studio"
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#5C5C60] hover:text-[#0D0D0D] hover:bg-[#F0F0F2] transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDownloadPng(cert)}
                          aria-label={`Download PNG for ${cert.fields.recipientName}`}
                          title="Download PNG"
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#5C5C60] hover:text-[#0D0D0D] hover:bg-[#F0F0F2] transition-colors"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(cert.id)}
                          aria-label={`Delete certificate for ${cert.fields.recipientName}`}
                          title="Delete"
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#5C5C60] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors"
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
        )}
      </div>
    </main>
  );
}
