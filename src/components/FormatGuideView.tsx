import type { CertificateDraft, CertificateTemplateId } from '../types/certificate';
import { TEMPLATE_PRESETS } from '../utils/certificateLogic';
import { CertificateCanvas } from './CertificateCanvas';

interface FormatGuideViewProps {
  currentDraft: CertificateDraft;
  onUseTemplate: (templateId: CertificateTemplateId) => void;
}

const SCHEMA_FIELDS: { variable: string; role: string; example: string; required: string }[] = [
  { variable: 'recipientName', role: 'Learner full name displayed as focal line', example: 'Elena Vance', required: 'Required' },
  { variable: 'courseTitle', role: 'Official program or course completed', example: 'Design Systems & Interface Craft', required: 'Required' },
  { variable: 'organizationName', role: 'Issuing company, school, or academy', example: 'Northstar Academy', required: 'Required' },
  { variable: 'completionDate', role: 'ISO date auto-formatted on certificate', example: '2026-12-18', required: 'Required' },
  { variable: 'duration', role: 'Learning hours, modules, or credit value', example: '24 Hours · 6 Modules', required: 'Optional' },
  { variable: 'distinction', role: 'Honors standing, grade, or cohort rank', example: 'With Honors', required: 'Optional' },
  { variable: 'instructorName', role: 'Primary signatory and calligraphic mark', example: 'Julian Mercer', required: 'Required' },
  { variable: 'credentialId', role: 'Deterministic unique verification code', example: 'LRL-2026-DSIC-4821', required: 'Auto-generated' },
];

export function FormatGuideView({ currentDraft, onUseTemplate }: FormatGuideViewProps) {
  return (
    <main className="no-print max-w-[1440px] mx-auto px-5 md:px-10 py-8 md:py-12 space-y-16">
      {/* Editorial statement echoing the reference screenshot's centered serif rhythm */}
      <section className="max-w-3xl mx-auto text-center pt-2">
        <h1 className="font-serif text-[clamp(2.5rem,4.4vw,4rem)] font-medium leading-[1.02] tracking-[-0.035em] text-[#0D0D0D]">
          One standard format. Ready for every learner you graduate.
        </h1>
        <p className="font-serif italic text-[20px] md:text-[22px] text-[#5C5C60] mt-4 leading-relaxed">
          Three minimalist layouts designed on ISO A4 landscape proportions so every name, course title, and credential ID sits with calm balance.
        </p>
      </section>

      {/* Template Trio Showcase */}
      <section aria-label="Standard certificate templates" className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {TEMPLATE_PRESETS.map((preset) => {
          const isCurrent = currentDraft.templateId === preset.id;
          return (
            <article key={preset.id} className="flex flex-col">
              <div className="bg-[#F5F5F7] rounded-[24px] p-5 sm:p-6">
                <div className="certificate-paper-shadow">
                  <CertificateCanvas
                    draft={{
                      ...currentDraft,
                      templateId: preset.id,
                    }}
                  />
                </div>
              </div>

              <div className="pt-5 flex items-baseline justify-between gap-4">
                <div>
                  <h2 className="font-serif text-[26px] font-medium tracking-[-0.02em] text-[#0D0D0D] leading-tight">
                    {preset.name}
                  </h2>
                  <p className="text-[13px] text-[#6E6E73] mt-0.5">{preset.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onUseTemplate(preset.id)}
                  className={`px-4 py-1.5 text-[12px] font-medium rounded-full transition-colors whitespace-nowrap shrink-0 ${
                    isCurrent
                      ? 'bg-[#F5F5F7] text-[#0D0D0D]'
                      : 'bg-[#0D0D0D] text-white hover:bg-[#262626]'
                  }`}
                >
                  {isCurrent ? 'Active' : 'Use Format'}
                </button>
              </div>
              <p className="text-[14px] text-[#5C5C60] mt-2 leading-relaxed">
                {preset.description}
              </p>
            </article>
          );
        })}
      </section>

      {/* Dynamic Field Schema */}
      <section className="border-t border-black/[0.08] pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-8 items-start">
          <div>
            <h2 className="font-serif text-[32px] font-medium tracking-[-0.025em] text-[#0D0D0D] leading-tight">
              Dynamic field schema.
            </h2>
            <p className="text-[14px] text-[#5C5C60] mt-2 leading-relaxed">
              Every field maps directly to both the live browser preview and the 2400 × 1697 px PNG exporter, keeping single and batch certificates visually identical.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-black/[0.08] text-[12px] font-medium text-[#6E6E73]">
                  <th className="py-3 pr-4">Field</th>
                  <th className="py-3 px-4">Purpose</th>
                  <th className="py-3 px-4">Example</th>
                  <th className="py-3 pl-4 text-right">Rule</th>
                </tr>
              </thead>
              <tbody>
                {SCHEMA_FIELDS.map((field) => (
                  <tr
                    key={field.variable}
                    className="border-b last:border-b-0 border-black/[0.05] text-[14px]"
                  >
                    <td className="py-3.5 pr-4 font-mono text-[12px] text-[#0D0D0D] whitespace-nowrap">
                      {field.variable}
                    </td>
                    <td className="py-3.5 px-4 text-[#5C5C60]">{field.role}</td>
                    <td className="py-3.5 px-4 text-[#0D0D0D] whitespace-nowrap">{field.example}</td>
                    <td className="py-3.5 pl-4 text-right text-[12px] text-[#6E6E73] whitespace-nowrap">
                      {field.required}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
