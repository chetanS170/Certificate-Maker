import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Mail,
  Maximize2,
  Printer,
  RefreshCw,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AccentInkId,
  CertificateDraft,
  CertificateFields,
  CertificateTemplateId,
  CertificateVisibility,
  IssuedCertificate,
  ValidationErrors,
} from '../types/certificate';
import {
  ACCENT_INKS,
  findKnownRecipientEmail,
  TEMPLATE_PRESETS,
} from '../utils/certificateLogic';
import { CertificateCanvas } from './CertificateCanvas';
import { GoogleSignInButton } from './GoogleSignInButton';

type InspectorTab = 'content' | 'format' | 'signatory';

interface StudioViewProps {
  draft: CertificateDraft;
  errors: ValidationErrors;
  issuedCertificates: IssuedCertificate[];
  onChangeField: <K extends keyof CertificateFields>(key: K, value: CertificateFields[K]) => void;
  onChangeVisibility: <K extends keyof CertificateVisibility>(key: K, value: CertificateVisibility[K]) => void;
  onChangeTemplate: (templateId: CertificateTemplateId) => void;
  onChangeAccent: (accentId: AccentInkId) => void;
  onRegenerateId: () => void;
  onResetDraft: () => void;
  onLoadCertificate: (cert: IssuedCertificate) => void;
  onIssueCertificate: () => void;
  onIssueAndEmail: () => void;
  onDownloadPng: () => Promise<void>;
  onPrint: () => void;
  onOpenFullscreen: () => void;
  gmailUser: User | null;
  gmailToken: string | null;
  isSigningInGmail: boolean;
  gmailNotice: string | null;
  onGmailSignIn: () => Promise<void>;
}

const INPUT_CLASS =
  'w-full min-h-[44px] md:min-h-[40px] px-3.5 py-2.5 md:py-2 text-[16px] md:text-[14px] text-[#0D0D0D] dark:text-[#F5F5F7] bg-[#FAFAFA] dark:bg-[#1D1D22] border border-black/[0.08] dark:border-white/[0.1] rounded-xl placeholder:text-[#86868B] dark:placeholder:text-[#636366] focus:bg-white dark:focus:bg-[#242429] focus:border-[#0D0D0D] dark:focus:border-[#F5F5F7] focus:outline-none transition-colors';

const LABEL_CLASS =
  'block text-[12px] font-medium text-[#5C5C60] dark:text-[#A1A1A6] mb-1.5';

export function StudioView({
  draft,
  errors,
  issuedCertificates,
  onChangeField,
  onChangeVisibility,
  onChangeTemplate,
  onChangeAccent,
  onRegenerateId,
  onResetDraft,
  onLoadCertificate,
  onIssueCertificate,
  onIssueAndEmail,
  onDownloadPng,
  onPrint,
  onOpenFullscreen,
  gmailUser,
  gmailToken,
  isSigningInGmail,
  gmailNotice,
  onGmailSignIn,
}: StudioViewProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>('content');
  const [downloading, setDownloading] = useState(false);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [emailAfterIssue, setEmailAfterIssue] = useState(false);
  const sigInputRef = useRef<HTMLInputElement | null>(null);

  const activeTemplate =
    TEMPLATE_PRESETS.find((t) => t.id === draft.templateId) ?? TEMPLATE_PRESETS[0];

  const matchedEmail = findKnownRecipientEmail(draft.fields.recipientName, issuedCertificates);
  const showSavedEmailHint =
    Boolean(matchedEmail) &&
    draft.fields.recipientEmail.trim().toLowerCase() !== matchedEmail!.toLowerCase();

  const handleDownloadClick = async () => {
    setDownloading(true);
    try {
      await onDownloadPng();
    } finally {
      setDownloading(false);
    }
  };

  const handleSignatureUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChangeField('signatureImageUrl', reader.result);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleCycleRecord = (direction: -1 | 1) => {
    if (issuedCertificates.length === 0) return;
    const nextIndex = (carouselIndex + direction + issuedCertificates.length) % issuedCertificates.length;
    setCarouselIndex(nextIndex);
    onLoadCertificate(issuedCertificates[nextIndex]);
  };

  return (
    <main className="no-print max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 py-5 md:py-9">
      {/* Compact editorial intro */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-5 md:pb-7 border-b border-black/[0.06] dark:border-white/[0.08]">
        <div>
          <h1 className="font-serif text-[clamp(2rem,3.6vw,3.35rem)] font-medium leading-[1.0] tracking-[-0.035em] text-[#0D0D0D] dark:text-[#F5F5F7]">
            Crafted. For every learner.
          </h1>
          <p className="font-serif italic text-[17px] md:text-[20px] text-[#5C5C60] dark:text-[#A1A1A6] mt-1.5 leading-snug">
            Customize the standard format and export print-ready credentials in seconds.
          </p>
        </div>

        <div className="flex items-center gap-2 text-[12px] text-[#6E6E73] dark:text-[#8E8E93] shrink-0">
          <span>{activeTemplate.name}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">297 × 210 mm</span>
          <span aria-hidden="true">·</span>
          <span>A4 Landscape</span>
        </div>
      </div>

      {/* Main 2-column Studio — preview comes first on mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-[404px_minmax(0,1fr)] gap-6 lg:gap-8 xl:gap-12 pt-5 md:pt-8 items-start">
        {/* Left Precision Inspector */}
        <section
          aria-label="Certificate inputs"
          className="order-2 lg:order-1 bg-white dark:bg-[#141417] border border-black/[0.07] dark:border-white/[0.09] rounded-2xl p-4 sm:p-5"
        >
          {/* Segmented control tabs */}
          <div
            role="tablist"
            aria-label="Editor sections"
            className="grid grid-cols-3 gap-1 p-1 bg-[#F5F5F7] dark:bg-[#1F1F24] rounded-xl mb-5"
          >
            {(
              [
                { id: 'content', label: 'Details' },
                { id: 'format', label: 'Format' },
                { id: 'signatory', label: 'Signatory' },
              ] as { id: InspectorTab; label: string }[]
            ).map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[38px] md:min-h-[34px] py-1.5 px-2 text-[13px] font-medium rounded-lg transition-all whitespace-nowrap ${
                    selected
                      ? 'bg-white dark:bg-[#2E2E35] text-[#0D0D0D] dark:text-[#F5F5F7] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                      : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#0D0D0D] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === 'content' && (
            <div className="space-y-3.5">
              <div>
                <label htmlFor="field-recipient" className={LABEL_CLASS}>
                  Recipient full name
                </label>
                <input
                  id="field-recipient"
                  type="text"
                  value={draft.fields.recipientName}
                  onChange={(e) => onChangeField('recipientName', e.target.value)}
                  placeholder="e.g. Elena Vance"
                  className={INPUT_CLASS}
                />
                {errors.recipientName && (
                  <p className="text-[12px] text-[#B91C1C] dark:text-[#FCA5A5] mt-1">
                    {errors.recipientName}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="field-recipient-email" className={LABEL_CLASS}>
                  Recipient email{emailAfterIssue ? '' : ' (optional)'}
                </label>
                <input
                  id="field-recipient-email"
                  type="email"
                  value={draft.fields.recipientEmail}
                  onChange={(e) => onChangeField('recipientEmail', e.target.value)}
                  placeholder="e.g. elena.vance@example.com"
                  className={INPUT_CLASS}
                />
                {showSavedEmailHint && matchedEmail && (
                  <button
                    type="button"
                    onClick={() => onChangeField('recipientEmail', matchedEmail)}
                    className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] text-[#5C5C60] dark:text-[#A1A1A6] hover:text-[#0D0D0D] dark:hover:text-[#F5F5F7] transition-colors"
                  >
                    <Mail className="w-3 h-3 shrink-0" />
                    <span className="truncate">Use saved email: {matchedEmail}</span>
                  </button>
                )}
                {errors.recipientEmail && (
                  <p className="text-[12px] text-[#B91C1C] dark:text-[#FCA5A5] mt-1">
                    {errors.recipientEmail}
                  </p>
                )}

                <div
                  className={`mt-2.5 pt-2.5 border-t border-black/[0.05] dark:border-white/[0.07] ${
                    emailAfterIssue ? 'pb-3 border-b' : ''
                  }`}
                >
                  <label className="flex items-center justify-between gap-3 cursor-pointer select-none">
                    <span className="text-[13px] font-medium text-[#1D1D1F] dark:text-[#E5E5EA]">
                      Email certificate on issue
                    </span>
                    <input
                      id="toggle-email-on-issue"
                      type="checkbox"
                      checked={emailAfterIssue}
                      onChange={(e) => setEmailAfterIssue(e.target.checked)}
                      className="w-4 h-4 accent-[#0D0D0D] dark:accent-[#F5F5F7] rounded cursor-pointer"
                    />
                  </label>

                  {emailAfterIssue && (
                    <div className="mt-2.5">
                      {gmailUser && gmailToken ? (
                        <p className="text-[12px] text-[#5C5C60] dark:text-[#A1A1A6] truncate">
                          Sending via Gmail as{' '}
                          <span className="font-medium text-[#0D0D0D] dark:text-[#F5F5F7]">
                            {gmailUser.email}
                          </span>
                        </p>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-[12px] text-[#5C5C60] dark:text-[#A1A1A6]">
                            Connect Gmail to deliver this certificate directly after issuing.
                          </p>
                          <GoogleSignInButton
                            onClick={onGmailSignIn}
                            isSigningIn={isSigningInGmail}
                          />
                        </div>
                      )}
                      {gmailNotice && (
                        <p className="mt-2 text-[12px] leading-snug text-[#B91C1C] dark:text-[#FCA5A5]">
                          {gmailNotice}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="field-course" className={LABEL_CLASS}>
                  Course title
                </label>
                <input
                  id="field-course"
                  type="text"
                  value={draft.fields.courseTitle}
                  onChange={(e) => onChangeField('courseTitle', e.target.value)}
                  placeholder="e.g. Design Systems & Interface Craft"
                  className={INPUT_CLASS}
                />
                {errors.courseTitle && (
                  <p className="text-[12px] text-[#B91C1C] dark:text-[#FCA5A5] mt-1">
                    {errors.courseTitle}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="field-date" className={LABEL_CLASS}>
                    Completion date
                  </label>
                  <input
                    id="field-date"
                    type="date"
                    value={draft.fields.completionDate}
                    onChange={(e) => onChangeField('completionDate', e.target.value)}
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                  {errors.completionDate && (
                    <p className="text-[12px] text-[#B91C1C] dark:text-[#FCA5A5] mt-1">
                      {errors.completionDate}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="field-duration" className={LABEL_CLASS}>
                    Duration / credits
                  </label>
                  <input
                    id="field-duration"
                    type="text"
                    value={draft.fields.duration}
                    onChange={(e) => onChangeField('duration', e.target.value)}
                    placeholder="24 Hours · 6 Modules"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="field-organization" className={LABEL_CLASS}>
                    Issuing academy
                  </label>
                  <input
                    id="field-organization"
                    type="text"
                    value={draft.fields.organizationName}
                    onChange={(e) => onChangeField('organizationName', e.target.value)}
                    placeholder="Northstar Academy"
                    className={INPUT_CLASS}
                  />
                  {errors.organizationName && (
                    <p className="text-[12px] text-[#B91C1C] dark:text-[#FCA5A5] mt-1">
                      {errors.organizationName}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="field-tagline" className={LABEL_CLASS}>
                    Department subtitle
                  </label>
                  <input
                    id="field-tagline"
                    type="text"
                    value={draft.fields.organizationTagline}
                    onChange={(e) => onChangeField('organizationTagline', e.target.value)}
                    placeholder="School of Design"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="field-statement" className={LABEL_CLASS}>
                  Citation statement
                </label>
                <textarea
                  id="field-statement"
                  rows={2}
                  value={draft.fields.statement}
                  onChange={(e) => onChangeField('statement', e.target.value)}
                  className={`${INPUT_CLASS} resize-none leading-snug text-[15px] md:text-[13px] min-h-[68px]`}
                />
              </div>

              <div>
                <label htmlFor="field-credential-id" className={LABEL_CLASS}>
                  Credential ID
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="field-credential-id"
                    type="text"
                    value={draft.fields.credentialId}
                    onChange={(e) => onChangeField('credentialId', e.target.value)}
                    className={`${INPUT_CLASS} font-mono text-[14px] md:text-[13px] tabular-nums`}
                  />
                  <button
                    type="button"
                    onClick={onRegenerateId}
                    aria-label="Generate new credential ID"
                    title="Generate new credential ID"
                    className="h-[44px] w-[44px] md:h-[40px] md:w-[40px] shrink-0 inline-flex items-center justify-center rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-[#FAFAFA] dark:bg-[#1D1D22] text-[#0D0D0D] dark:text-[#F5F5F7] hover:bg-[#F0F0F2] dark:hover:bg-[#2C2C32] transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'format' && (
            <div className="space-y-5">
              <div>
                <div className={LABEL_CLASS}>Standard layout</div>
                <div className="space-y-2">
                  {TEMPLATE_PRESETS.map((preset) => {
                    const selected = draft.templateId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onChangeTemplate(preset.id)}
                        className={`w-full min-h-[48px] text-left px-3.5 py-3 rounded-xl border transition-all ${
                          selected
                            ? 'border-[#0D0D0D] dark:border-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1F1F24]'
                            : 'border-black/[0.07] dark:border-white/[0.08] bg-white dark:bg-[#141417] hover:bg-[#FAFAFA] dark:hover:bg-[#1B1B20]'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-[14px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7]">
                            {preset.name}
                          </span>
                          <span className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93]">
                            {preset.subtitle}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className={LABEL_CLASS}>Ink tone</div>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(ACCENT_INKS) as AccentInkId[]).map((inkId) => {
                    const ink = ACCENT_INKS[inkId];
                    const selected = draft.accentId === inkId;
                    return (
                      <button
                        key={inkId}
                        type="button"
                        onClick={() => onChangeAccent(inkId)}
                        className={`min-h-[44px] flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-[13px] font-medium transition-all ${
                          selected
                            ? 'border-[#0D0D0D] dark:border-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1F1F24] text-[#0D0D0D] dark:text-[#F5F5F7]'
                            : 'border-black/[0.07] dark:border-white/[0.08] text-[#5C5C60] dark:text-[#A1A1A6] hover:bg-[#FAFAFA] dark:hover:bg-[#1B1B20]'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15 dark:border-white/25"
                          style={{ backgroundColor: ink.primary }}
                          aria-hidden="true"
                        />
                        {ink.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="field-eyebrow" className={LABEL_CLASS}>
                    Category label
                  </label>
                  <input
                    id="field-eyebrow"
                    type="text"
                    value={draft.fields.eyebrowLabel}
                    onChange={(e) => onChangeField('eyebrowLabel', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="field-title" className={LABEL_CLASS}>
                    Headline title
                  </label>
                  <input
                    id="field-title"
                    type="text"
                    value={draft.fields.certificateTitle}
                    onChange={(e) => onChangeField('certificateTitle', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="field-distinction" className={LABEL_CLASS}>
                  Distinction / standing (optional)
                </label>
                <input
                  id="field-distinction"
                  type="text"
                  value={draft.fields.distinction}
                  onChange={(e) => onChangeField('distinction', e.target.value)}
                  placeholder="e.g. With Honors"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2">
                <div className={LABEL_CLASS}>Optional elements</div>
                {(
                  [
                    { key: 'showDuration', label: 'Course duration' },
                    { key: 'showDistinction', label: 'Distinction / standing' },
                    { key: 'showSeal', label: 'Certified year seal' },
                    { key: 'showCredentialId', label: 'Credential ID & verification link' },
                    { key: 'showOrganizationTagline', label: 'Department subtitle' },
                    { key: 'showSecondarySignatory', label: 'Second signatory' },
                  ] as { key: keyof CertificateVisibility; label: string }[]
                ).map((item) => (
                  <label
                    key={item.key}
                    className="min-h-[40px] flex items-center justify-between gap-3 py-1 cursor-pointer select-none"
                  >
                    <span className="text-[14px] md:text-[13px] text-[#1D1D1F] dark:text-[#E5E5EA]">
                      {item.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={draft.visibility[item.key]}
                      onChange={(e) => onChangeVisibility(item.key, e.target.checked)}
                      className="w-4 h-4 accent-[#0D0D0D] dark:accent-[#F5F5F7] rounded cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'signatory' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="field-instructor" className={LABEL_CLASS}>
                  Primary signatory name
                </label>
                <input
                  id="field-instructor"
                  type="text"
                  value={draft.fields.instructorName}
                  onChange={(e) => onChangeField('instructorName', e.target.value)}
                  placeholder="Julian Mercer"
                  className={INPUT_CLASS}
                />
                {errors.instructorName && (
                  <p className="text-[12px] text-[#B91C1C] dark:text-[#FCA5A5] mt-1">
                    {errors.instructorName}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="field-instructor-title" className={LABEL_CLASS}>
                  Primary signatory title
                </label>
                <input
                  id="field-instructor-title"
                  type="text"
                  value={draft.fields.instructorTitle}
                  onChange={(e) => onChangeField('instructorTitle', e.target.value)}
                  placeholder="Program Director"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                <span className={LABEL_CLASS}>Custom signature image (optional)</span>
                <input
                  ref={sigInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  onChange={handleSignatureUpload}
                  className="hidden"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => sigInputRef.current?.click()}
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-[13px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7] bg-[#FAFAFA] dark:bg-[#1D1D22] border border-black/[0.08] dark:border-white/[0.1] rounded-xl hover:bg-[#F0F0F2] dark:hover:bg-[#2C2C32] transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {draft.fields.signatureImageUrl ? 'Replace signature' : 'Upload signature'}
                  </button>
                  {draft.fields.signatureImageUrl && (
                    <button
                      type="button"
                      onClick={() => onChangeField('signatureImageUrl', '')}
                      aria-label="Remove signature image"
                      className="h-[44px] w-[44px] inline-flex items-center justify-center rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#1D1D22] text-[#5C5C60] dark:text-[#A1A1A6] hover:text-[#0D0D0D] dark:hover:text-[#F5F5F7]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <p className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93] mt-1.5">
                  Transparent PNG or SVG works best. Leave blank to use the clean vector stroke.
                </p>
              </div>

              <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-4">
                <div>
                  <label htmlFor="field-sec-name" className={LABEL_CLASS}>
                    Second signatory name
                  </label>
                  <input
                    id="field-sec-name"
                    type="text"
                    value={draft.fields.secondarySignatoryName}
                    onChange={(e) => onChangeField('secondarySignatoryName', e.target.value)}
                    placeholder="Hannah Sato"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="field-sec-title" className={LABEL_CLASS}>
                    Second signatory title
                  </label>
                  <input
                    id="field-sec-title"
                    type="text"
                    value={draft.fields.secondarySignatoryTitle}
                    onChange={(e) => onChangeField('secondarySignatoryTitle', e.target.value)}
                    placeholder="Academic Registrar"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
                <label htmlFor="field-verify-domain" className={LABEL_CLASS}>
                  Verification domain
                </label>
                <input
                  id="field-verify-domain"
                  type="text"
                  value={draft.fields.verificationDomain}
                  onChange={(e) => onChangeField('verificationDomain', e.target.value)}
                  placeholder="verify.northstar.edu"
                  className={`${INPUT_CLASS} font-mono text-[14px] md:text-[13px]`}
                />
              </div>
            </div>
          )}

          {/* Inspector Footer Actions */}
          <div className="mt-5 pt-4 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onResetDraft}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-2 text-[13px] font-medium text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#0D0D0D] dark:hover:text-[#F5F5F7] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>

            {emailAfterIssue ? (
              <button
                type="button"
                onClick={onIssueAndEmail}
                disabled={isSigningInGmail}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-5 py-2 text-[13px] font-medium text-white bg-[#0D0D0D] dark:text-[#0D0D0D] dark:bg-[#F5F5F7] rounded-full hover:bg-[#262626] dark:hover:bg-white disabled:opacity-50 active:scale-[0.98] transition-all whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5" />
                Issue &amp; Email
              </button>
            ) : (
              <button
                type="button"
                onClick={onIssueCertificate}
                className="min-h-[42px] px-5 py-2 text-[13px] font-medium text-white bg-[#0D0D0D] dark:text-[#0D0D0D] dark:bg-[#F5F5F7] rounded-full hover:bg-[#262626] dark:hover:bg-white active:scale-[0.98] transition-all whitespace-nowrap"
              >
                Save &amp; Issue
              </button>
            )}
          </div>
        </section>

        {/* Right Gallery Preview Stage */}
        <section aria-label="Live certificate preview" className="order-1 lg:order-2 min-w-0">
          <div className="relative bg-[#F5F5F7] dark:bg-[#16161A] border border-transparent dark:border-white/[0.06] rounded-2xl sm:rounded-[28px] p-4 sm:p-8 xl:p-12 transition-colors">
            {/* Live paper sheet */}
            <div className="max-w-[880px] mx-auto certificate-paper-shadow transition-transform duration-200">
              <CertificateCanvas draft={draft} />
            </div>

            {/* Bottom action & browse controls */}
            <div className="mt-5 sm:mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div className="flex items-center justify-between sm:justify-start gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCycleRecord(-1)}
                    disabled={issuedCertificates.length === 0}
                    aria-label="Load previous issued certificate"
                    className="w-10 h-10 inline-flex items-center justify-center rounded-full bg-white dark:bg-[#242429] border border-black/[0.09] dark:border-white/[0.12] text-[#0D0D0D] dark:text-[#F5F5F7] hover:border-black/25 dark:hover:border-white/30 disabled:opacity-35 transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCycleRecord(1)}
                    disabled={issuedCertificates.length === 0}
                    aria-label="Load next issued certificate"
                    className="w-10 h-10 inline-flex items-center justify-center rounded-full bg-white dark:bg-[#242429] border border-black/[0.09] dark:border-white/[0.12] text-[#0D0D0D] dark:text-[#F5F5F7] hover:border-black/25 dark:hover:border-white/30 disabled:opacity-35 transition-colors"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                {issuedCertificates.length > 0 && (
                  <span className="ml-1 text-[12px] text-[#6E6E73] dark:text-[#8E8E93] tabular-nums">
                    Browse issued ({issuedCertificates.length})
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenFullscreen}
                  className="min-h-[42px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7] bg-white dark:bg-[#242429] border border-black/[0.08] dark:border-white/[0.12] rounded-full hover:border-black/20 dark:hover:border-white/30 transition-colors whitespace-nowrap"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  Preview
                </button>
                <button
                  type="button"
                  onClick={onPrint}
                  className="min-h-[42px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#0D0D0D] dark:text-[#F5F5F7] bg-white dark:bg-[#242429] border border-black/[0.08] dark:border-white/[0.12] rounded-full hover:border-black/20 dark:hover:border-white/30 transition-colors whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print / PDF
                </button>
                <button
                  type="button"
                  onClick={handleDownloadClick}
                  disabled={downloading}
                  className="col-span-2 min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-[13px] font-medium text-white bg-[#0D0D0D] dark:text-[#0D0D0D] dark:bg-[#F5F5F7] rounded-full hover:bg-[#262626] dark:hover:bg-white disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloading ? 'Exporting…' : 'Download PNG'}
                </button>
              </div>
            </div>
          </div>

          {/* Quiet specification strip below preview */}
          <div className="mt-4 px-1 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#6E6E73] dark:text-[#8E8E93]">
            <span>
              Exported PNG renders at{' '}
              <span className="font-mono tabular-nums text-[#0D0D0D] dark:text-[#F5F5F7]">
                2400 × 1697 px
              </span>
              .
            </span>
            <span className="font-mono tabular-nums">
              {draft.fields.credentialId || 'Auto ID pending'}
            </span>
          </div>
        </section>
      </div>
    </main>
  );
}
