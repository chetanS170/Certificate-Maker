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
    <main className="no-print max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 py-6 md:py-12 space-y-12 md:space-y-16">
      {/* Editorial statement */}
      <section className="max-w-3xl mx-auto text-center pt-1 md:pt-2">
        <h1 className="font-serif text-[clamp(2.15rem,4.4vw,4rem)] font-medium leading-[1.03] tracking-[-0.035em] text-[#0D0D0D] dark:text-[#F5F5F7]">
          One standard format. Ready for every learner you graduate.
        </h1>
        <p className="font-serif italic text-[18px] md:text-[22px] text-[#5C5C60] dark:text-[#A1A1A6] mt-3.5 leading-relaxed">
          Three minimalist layouts designed on ISO A4 landscape proportions so every name, course title, and credential ID sits with calm balance.
        </p>
      </section>

      {/* Template Trio Showcase */}
      <section
        aria-label="Standard certificate templates"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 md:gap-8"
      >
        {TEMPLATE_PRESETS.map((preset) => {
          const isCurrent = currentDraft.templateId === preset.id;
          return (
            <article key={preset.id} className="flex flex-col">
              <div className="bg-[#F5F5F7] dark:bg-[#16161A] border border-transparent dark:border-white/[0.06] rounded-[22px] sm:rounded-[24px] p-4 sm:p-6 transition-colors">
                <div className="certificate-paper-shadow">
                  <CertificateCanvas
                    draft={{
                      ...currentDraft,
                      templateId: preset.id,
                    }}
                  />
                </div>
              </div>

              <div className="pt-4 sm:pt-5 flex items-baseline justify-between gap-4">
                <div>
                  <h2 className="font-serif text-[25px] sm:text-[26px] font-medium tracking-[-0.02em] text-[#0D0D0D] dark:text-[#F5F5F7] leading-tight">
                    {preset.name}
                  </h2>
                  <p className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93] mt-0.5">
                    {preset.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onUseTemplate(preset.id)}
                  className={`min-h-[38px] md:min-h-0 px-4 py-1.5 text-[12px] font-medium rounded-full transition-colors whitespace-nowrap shrink-0 ${
                    isCurrent
                      ? 'bg-[#F5F5F7] dark:bg-[#242429] text-[#0D0D0D] dark:text-[#F5F5F7]'
                      : 'bg-[#0D0D0D] dark:bg-[#F5F5F7] text-white dark:text-[#0D0D0D] hover:bg-[#262626] dark:hover:bg-white'
                  }`}
                >
                  {isCurrent ? 'Active' : 'Use Format'}
                </button>
              </div>
              <p className="text-[14px] text-[#5C5C60] dark:text-[#A1A1A6] mt-2 leading-relaxed">
                {preset.description}
              </p>
            </article>
          );
        })}
      </section>

      {/* Dynamic Field Schema */}
      <section className="border-t border-black/[0.08] dark:border-white/[0.09] pt-10 md:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-7 lg:gap-8 items-start">
          <div>
            <h2 className="font-serif text-[30px] md:text-[32px] font-medium tracking-[-0.025em] text-[#0D0D0D] dark:text-[#F5F5F7] leading-tight">
              Dynamic field schema.
            </h2>
            <p className="text-[14px] text-[#5C5C60] dark:text-[#A1A1A6] mt-2 leading-relaxed">
              Every field maps directly to both the live browser preview and the 2400 × 1697 px PNG exporter, keeping single and batch certificates visually identical.
            </p>
          </div>

          {/* Mobile Stacked List */}
          <ul className="md:hidden divide-y divide-black/[0.06] dark:divide-white/[0.08] border border-black/[0.07] dark:border-white/[0.09] rounded-2xl bg-white dark:bg-[#141417]">
            {SCHEMA_FIELDS.map((field) => (
              <li key={field.variable} className="px-4 py-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-[12px] text-[#0D0D0D] dark:text-[#F5F5F7]">
                    {field.variable}
                  </span>
                  <span className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93]">
                    {field.required}
                  </span>
                </div>
                <p className="text-[13px] text-[#5C5C60] dark:text-[#A1A1A6] mt-1">{field.role}</p>
                <p className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93] mt-0.5">
                  Example: {field.example}
                </p>
              </li>
            ))}
          </ul>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-black/[0.08] dark:border-white/[0.09] text-[12px] font-medium text-[#6E6E73] dark:text-[#8E8E93]">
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
                    className="border-b last:border-b-0 border-black/[0.05] dark:border-white/[0.06] text-[14px]"
                  >
                    <td className="py-3.5 pr-4 font-mono text-[12px] text-[#0D0D0D] dark:text-[#F5F5F7] whitespace-nowrap">
                      {field.variable}
                    </td>
                    <td className="py-3.5 px-4 text-[#5C5C60] dark:text-[#A1A1A6]">{field.role}</td>
                    <td className="py-3.5 px-4 text-[#0D0D0D] dark:text-[#E5E5EA] whitespace-nowrap">
                      {field.example}
                    </td>
                    <td className="py-3.5 pl-4 text-right text-[12px] text-[#6E6E73] dark:text-[#8E8E93] whitespace-nowrap">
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
