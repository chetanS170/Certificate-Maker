import React from 'react';
import type { CertificateDraft } from '../types/certificate';
import { ACCENT_INKS, formatDisplayDate } from '../utils/certificateLogic';

interface CertificateCanvasProps {
  draft: CertificateDraft;
  className?: string;
}

function SealMark({
  color,
  ruleColor,
  year,
  sizeClass = 'w-[7.2cqi] h-[7.2cqi]',
}: {
  color: string;
  ruleColor: string;
  year: string;
  sizeClass?: string;
}) {
  const ticks = Array.from({ length: 24 }, (_, idx) => {
    const angle = (idx / 24) * Math.PI * 2;
    const x1 = 50 + Math.cos(angle) * 44;
    const y1 = 50 + Math.sin(angle) * 44;
    const x2 = 50 + Math.cos(angle) * 48;
    const y2 = 50 + Math.sin(angle) * 48;
    return { x1, y1, x2, y2, idx };
  });

  return (
    <svg
      viewBox="0 0 100 100"
      className={`${sizeClass} shrink-0`}
      aria-label={`Certified ${year} seal`}
      role="img"
    >
      <circle cx="50" cy="50" r="48" fill="none" stroke={ruleColor} strokeWidth="1.2" />
      <circle cx="50" cy="50" r="40" fill="none" stroke={color} strokeWidth="1" />
      {ticks.map((tick) => (
        <line
          key={tick.idx}
          x1={tick.x1}
          y1={tick.y1}
          x2={tick.x2}
          y2={tick.y2}
          stroke={ruleColor}
          strokeWidth="0.9"
        />
      ))}
      <text
        x="50"
        y="46"
        textAnchor="middle"
        fill={color}
        fontSize="8.5"
        fontWeight="600"
        letterSpacing="1.6"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        CERTIFIED
      </text>
      <text
        x="50"
        y="59"
        textAnchor="middle"
        fill={color}
        fontSize="11.5"
        fontWeight="500"
        fontFamily="JetBrains Mono, monospace"
      >
        {year}
      </text>
    </svg>
  );
}

function CalligraphicSignature({
  seed,
  color,
}: {
  seed: string;
  color: string;
}) {
  const variant = seed.length % 3;
  const path =
    variant === 0
      ? 'M6 26 C 24 2, 38 14, 34 30 C 50 12, 64 34, 84 18 C 102 8, 118 30, 148 20'
      : variant === 1
        ? 'M6 18 C 28 38, 42 4, 58 24 C 72 34, 92 10, 112 24 C 128 30, 138 16, 152 18'
        : 'M10 30 C 30 4, 46 20, 52 28 C 70 12, 86 6, 102 28 C 118 18, 134 26, 150 18';

  return (
    <svg viewBox="0 0 156 40" className="w-[10.5cqi] h-[2.7cqi]" aria-hidden="true">
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CertificateCanvas({ draft, className = '' }: CertificateCanvasProps) {
  const { fields, visibility, templateId, accentId } = draft;
  const ink = ACCENT_INKS[accentId];
  const displayDate = formatDisplayDate(fields.completionDate);
  const year = /^\d{4}/.test(fields.completionDate) ? fields.completionDate.slice(0, 4) : '2026';

  const recipientText = fields.recipientName.trim() || 'Recipient Name';
  const recipientSizeClass =
    recipientText.length > 28
      ? 'text-[4.1cqi]'
      : recipientText.length > 20
        ? 'text-[5cqi]'
        : 'text-[5.9cqi]';

  const metaItems = [displayDate];
  if (visibility.showDuration && fields.duration.trim()) {
    metaItems.push(fields.duration.trim());
  }
  if (visibility.showDistinction && fields.distinction.trim()) {
    metaItems.push(fields.distinction.trim());
  }

  const footerVerification = [
    visibility.showCredentialId ? fields.credentialId.trim() : '',
    visibility.showCredentialId ? fields.verificationDomain.trim() : '',
  ]
    .filter(Boolean)
    .join('  ·  ');

  if (templateId === 'minimal') {
    return (
      <div
        className={`cert-container relative w-full aspect-[1.414/1] overflow-hidden select-none ${className}`}
        style={{ backgroundColor: ink.paper, color: ink.primary }}
        data-testid="certificate-canvas"
        data-template={templateId}
        data-accent={accentId}
      >
        {/* Subtle left architectural margin strip */}
        <div
          className="absolute inset-y-0 left-0 w-[5.2%] border-r"
          style={{ backgroundColor: ink.tint, borderColor: ink.rule }}
          aria-hidden="true"
        />

        <div className="relative h-full w-full flex flex-col justify-between pl-[10.8%] pr-[9%] py-[8.2%]">
          {/* Header Row */}
          <div className="flex items-start justify-between border-b pb-[3cqi]" style={{ borderColor: ink.rule }}>
            <div className="min-w-0">
              <div className="font-serif font-semibold text-[2.15cqi] leading-none tracking-[-0.015em]">
                {fields.organizationName.trim() || 'Academy Name'}
              </div>
              {visibility.showOrganizationTagline && fields.organizationTagline.trim() && (
                <div
                  className="font-sans text-[1.02cqi] mt-[0.65cqi] leading-snug"
                  style={{ color: ink.muted }}
                >
                  {fields.organizationTagline}
                </div>
              )}
            </div>
            {visibility.showCredentialId && fields.credentialId.trim() && (
              <div
                className="font-mono text-[0.9cqi] tracking-[0.02em] tabular-nums shrink-0 pt-[0.25cqi]"
                style={{ color: ink.muted }}
              >
                {fields.credentialId}
              </div>
            )}
          </div>

          {/* Center Main Statement */}
          <div className="flex-1 flex flex-col justify-center py-[2cqi]">
            <div
              className="font-sans font-medium text-[0.88cqi] uppercase tracking-[0.24em]"
              style={{ color: ink.muted }}
            >
              {fields.eyebrowLabel.trim() || 'Certificate of Completion'}
            </div>
            <div
              className="font-serif italic text-[1.65cqi] mt-[2.2cqi]"
              style={{ color: ink.muted }}
            >
              {fields.presentationLead.trim() || 'Presented to'}
            </div>
            <h2
              className={`font-serif font-medium leading-[1.02] tracking-[-0.03em] mt-[0.6cqi] ${recipientSizeClass}`}
              style={{ color: ink.primary }}
            >
              {recipientText}
            </h2>
            <p
              className="font-sans text-[1.28cqi] leading-[1.5] max-w-[66ch] mt-[2.4cqi] text-balance"
              style={{ color: ink.muted }}
            >
              {fields.statement.trim() || 'for completing all requirements of'}
            </p>
            <div
              className="font-serif font-semibold text-[3.1cqi] leading-[1.1] tracking-[-0.02em] mt-[1.1cqi]"
              style={{ color: ink.primary }}
            >
              {fields.courseTitle.trim() || 'Course Title'}
            </div>
          </div>

          {/* Structured Metadata Strip + Signatories */}
          <div>
            <div
              className="grid grid-cols-3 gap-[3cqi] border-t pt-[2.4cqi] mb-[4.4cqi]"
              style={{ borderColor: ink.rule }}
            >
              <div>
                <div
                  className="font-sans text-[0.74cqi] uppercase tracking-[0.2em] font-medium"
                  style={{ color: ink.muted }}
                >
                  Completed
                </div>
                <div className="font-sans text-[1.18cqi] font-medium mt-[0.45cqi] tabular-nums">
                  {displayDate}
                </div>
              </div>
              {visibility.showDuration && fields.duration.trim() ? (
                <div>
                  <div
                    className="font-sans text-[0.74cqi] uppercase tracking-[0.2em] font-medium"
                    style={{ color: ink.muted }}
                  >
                    Duration
                  </div>
                  <div className="font-sans text-[1.18cqi] font-medium mt-[0.45cqi]">
                    {fields.duration}
                  </div>
                </div>
              ) : (
                <div />
              )}
              {visibility.showDistinction && fields.distinction.trim() ? (
                <div>
                  <div
                    className="font-sans text-[0.74cqi] uppercase tracking-[0.2em] font-medium"
                    style={{ color: ink.muted }}
                  >
                    Standing
                  </div>
                  <div className="font-sans text-[1.18cqi] font-medium mt-[0.45cqi]">
                    {fields.distinction}
                  </div>
                </div>
              ) : (
                <div />
              )}
            </div>

            <div className="flex items-end justify-between gap-[4cqi]">
              <div className="flex items-end gap-[5cqi]">
                <div className="min-w-[16cqi]">
                  <div className="h-[3cqi] flex items-end mb-[0.35cqi]">
                    {fields.signatureImageUrl ? (
                      <img
                        src={fields.signatureImageUrl}
                        alt="Instructor signature"
                        className="h-[2.8cqi] max-w-[11cqi] object-contain object-left"
                      />
                    ) : (
                      <CalligraphicSignature seed={fields.instructorName} color={ink.primary} />
                    )}
                  </div>
                  <div className="border-t pt-[0.65cqi]" style={{ borderColor: ink.rule }}>
                    <div className="font-sans font-semibold text-[1.05cqi] leading-tight">
                      {fields.instructorName.trim() || 'Instructor Name'}
                    </div>
                    <div className="font-sans text-[0.84cqi] mt-[0.2cqi]" style={{ color: ink.muted }}>
                      {fields.instructorTitle.trim() || 'Program Director'}
                    </div>
                  </div>
                </div>

                {visibility.showSecondarySignatory && fields.secondarySignatoryName.trim() && (
                  <div className="min-w-[16cqi]">
                    <div className="h-[3cqi] flex items-end mb-[0.35cqi]">
                      <CalligraphicSignature seed={fields.secondarySignatoryName} color={ink.primary} />
                    </div>
                    <div className="border-t pt-[0.65cqi]" style={{ borderColor: ink.rule }}>
                      <div className="font-sans font-semibold text-[1.05cqi] leading-tight">
                        {fields.secondarySignatoryName}
                      </div>
                      <div className="font-sans text-[0.84cqi] mt-[0.2cqi]" style={{ color: ink.muted }}>
                        {fields.secondarySignatoryTitle.trim() || 'Academic Registrar'}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col items-end gap-[0.8cqi]">
                {visibility.showSeal && (
                  <SealMark color={ink.primary} ruleColor={ink.rule} year={year} />
                )}
                {visibility.showCredentialId && fields.verificationDomain.trim() && (
                  <div
                    className="font-mono text-[0.76cqi] tracking-[0.02em]"
                    style={{ color: ink.muted }}
                  >
                    {fields.verificationDomain}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (templateId === 'archival') {
    return (
      <div
        className={`cert-container relative w-full aspect-[1.414/1] overflow-hidden select-none p-[3%] ${className}`}
        style={{ backgroundColor: ink.paper, color: ink.primary }}
        data-testid="certificate-canvas"
        data-template={templateId}
        data-accent={accentId}
      >
        <div
          className="relative w-full h-full border-[1.6px] p-[1.2%]"
          style={{ borderColor: ink.primary }}
        >
          <div
            className="relative w-full h-full border flex flex-col items-center justify-between text-center px-[9%] py-[5.2%]"
            style={{ borderColor: ink.rule }}
          >
            {/* Corner notch hairlines */}
            <span
              className="absolute top-0 left-0 w-[2cqi] h-[2cqi] border-t-[1.6px] border-l-[1.6px]"
              style={{ borderColor: ink.primary }}
              aria-hidden="true"
            />
            <span
              className="absolute top-0 right-0 w-[2cqi] h-[2cqi] border-t-[1.6px] border-r-[1.6px]"
              style={{ borderColor: ink.primary }}
              aria-hidden="true"
            />
            <span
              className="absolute bottom-0 left-0 w-[2cqi] h-[2cqi] border-b-[1.6px] border-l-[1.6px]"
              style={{ borderColor: ink.primary }}
              aria-hidden="true"
            />
            <span
              className="absolute bottom-0 right-0 w-[2cqi] h-[2cqi] border-b-[1.6px] border-r-[1.6px]"
              style={{ borderColor: ink.primary }}
              aria-hidden="true"
            />

            {/* Top Seal + Organization */}
            <div className="flex flex-col items-center">
              {visibility.showSeal && (
                <SealMark
                  color={ink.primary}
                  ruleColor={ink.rule}
                  year={year}
                  sizeClass="w-[6.2cqi] h-[6.2cqi] mb-[1.6cqi]"
                />
              )}
              <div className="font-serif font-semibold text-[2.2cqi] uppercase tracking-[0.12em] leading-none">
                {fields.organizationName.trim() || 'Academy Name'}
              </div>
              {visibility.showOrganizationTagline && fields.organizationTagline.trim() && (
                <div
                  className="font-serif italic text-[1.3cqi] mt-[0.6cqi]"
                  style={{ color: ink.muted }}
                >
                  {fields.organizationTagline}
                </div>
              )}
            </div>

            {/* Middle Achievement Content */}
            <div className="flex flex-col items-center w-full max-w-[82%] my-auto">
              <div
                className="font-sans text-[0.86cqi] font-medium uppercase tracking-[0.28em]"
                style={{ color: ink.muted }}
              >
                {fields.eyebrowLabel.trim() || 'Certificate of Completion'}
              </div>
              <div
                className="font-serif font-medium text-[3.2cqi] leading-[1.05] tracking-[-0.02em] mt-[0.55cqi]"
                style={{ color: ink.primary }}
              >
                {fields.certificateTitle.trim() || 'Diploma of Completion'}
              </div>
              <div
                className="font-serif italic text-[1.45cqi] mt-[1.9cqi]"
                style={{ color: ink.muted }}
              >
                {fields.presentationLead.trim() || 'Be it known that'}
              </div>
              <h2
                className={`font-serif font-semibold leading-[1.04] tracking-[-0.025em] mt-[0.5cqi] ${recipientSizeClass}`}
                style={{ color: ink.primary }}
              >
                {recipientText}
              </h2>
              <p
                className="font-sans text-[1.15cqi] leading-[1.55] max-w-[60ch] mt-[1.7cqi] text-balance"
                style={{ color: ink.muted }}
              >
                {fields.statement.trim() || 'has successfully completed all coursework for'}
              </p>
              <div
                className="font-serif italic font-semibold text-[2.85cqi] leading-[1.12] mt-[0.9cqi]"
                style={{ color: ink.primary }}
              >
                {fields.courseTitle.trim() || 'Course Title'}
              </div>
              <div
                className="font-sans text-[1.02cqi] font-medium mt-[1.4cqi] tabular-nums tracking-[0.01em]"
                style={{ color: ink.muted }}
              >
                {metaItems.join('   ·   ')}
              </div>
            </div>

            {/* Bottom Signatories */}
            <div className="w-full flex flex-col items-center">
              <div
                className={`w-full flex items-end ${
                  visibility.showSecondarySignatory && fields.secondarySignatoryName.trim()
                    ? 'justify-around'
                    : 'justify-center'
                } gap-[6cqi]`}
              >
                <div className="flex flex-col items-center min-w-[18cqi]">
                  <div className="h-[2.8cqi] flex items-end mb-[0.3cqi]">
                    {fields.signatureImageUrl ? (
                      <img
                        src={fields.signatureImageUrl}
                        alt="Instructor signature"
                        className="h-[2.7cqi] max-w-[11cqi] object-contain"
                      />
                    ) : (
                      <CalligraphicSignature seed={fields.instructorName} color={ink.primary} />
                    )}
                  </div>
                  <div className="w-full border-t pt-[0.6cqi]" style={{ borderColor: ink.rule }}>
                    <div className="font-sans font-semibold text-[1.08cqi] leading-tight">
                      {fields.instructorName.trim() || 'Instructor Name'}
                    </div>
                    <div className="font-sans text-[0.84cqi] mt-[0.2cqi]" style={{ color: ink.muted }}>
                      {fields.instructorTitle.trim() || 'Program Director'}
                    </div>
                  </div>
                </div>

                {visibility.showSecondarySignatory && fields.secondarySignatoryName.trim() && (
                  <div className="flex flex-col items-center min-w-[18cqi]">
                    <div className="h-[2.8cqi] flex items-end mb-[0.3cqi]">
                      <CalligraphicSignature seed={fields.secondarySignatoryName} color={ink.primary} />
                    </div>
                    <div className="w-full border-t pt-[0.6cqi]" style={{ borderColor: ink.rule }}>
                      <div className="font-sans font-semibold text-[1.08cqi] leading-tight">
                        {fields.secondarySignatoryName}
                      </div>
                      <div className="font-sans text-[0.84cqi] mt-[0.2cqi]" style={{ color: ink.muted }}>
                        {fields.secondarySignatoryTitle.trim() || 'Academic Registrar'}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {footerVerification && (
                <div
                  className="font-mono text-[0.78cqi] mt-[2.2cqi] tracking-[0.03em] tabular-nums"
                  style={{ color: ink.muted }}
                >
                  {footerVerification}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Default: Classic Editorial
  return (
    <div
      className={`cert-container relative w-full aspect-[1.414/1] overflow-hidden select-none p-[3.6%] ${className}`}
      style={{ backgroundColor: ink.paper, color: ink.primary }}
      data-testid="certificate-canvas"
      data-template={templateId}
      data-accent={accentId}
    >
      <div
        className="relative w-full h-full border flex flex-col items-center justify-between text-center px-[9%] py-[6.2%]"
        style={{ borderColor: ink.rule }}
      >
        {/* Minimal top centered accent bar */}
        <span
          className="absolute top-[-1px] left-1/2 -translate-x-1/2 w-[5.5cqi] h-[0.32cqi]"
          style={{ backgroundColor: ink.primary }}
          aria-hidden="true"
        />

        {/* Organization Wordmark */}
        <div className="flex flex-col items-center">
          <div className="font-serif font-semibold text-[2.35cqi] leading-none tracking-[-0.015em]">
            {fields.organizationName.trim() || 'Academy Name'}
          </div>
          {visibility.showOrganizationTagline && fields.organizationTagline.trim() && (
            <div
              className="font-serif italic text-[1.28cqi] mt-[0.45cqi]"
              style={{ color: ink.muted }}
            >
              {fields.organizationTagline}
            </div>
          )}
        </div>

        {/* Center Typography Block */}
        <div className="flex flex-col items-center w-full max-w-[84%] my-auto">
          <div
            className="font-sans text-[0.86cqi] font-medium uppercase tracking-[0.28em]"
            style={{ color: ink.muted }}
          >
            {fields.eyebrowLabel.trim() || 'Certificate of Completion'}
          </div>
          <div
            className="font-serif font-medium text-[3.55cqi] leading-[1.04] tracking-[-0.025em] mt-[0.55cqi]"
            style={{ color: ink.primary }}
          >
            {fields.certificateTitle.trim() || 'Certificate of Achievement'}
          </div>

          <div
            className="w-[10cqi] border-t my-[2cqi]"
            style={{ borderColor: ink.rule }}
            aria-hidden="true"
          />

          <div
            className="font-serif italic text-[1.52cqi]"
            style={{ color: ink.muted }}
          >
            {fields.presentationLead.trim() || 'This certifies that'}
          </div>

          <h2
            className={`font-serif font-medium leading-[1.04] tracking-[-0.03em] mt-[0.7cqi] pb-[1.2cqi] px-[4cqi] border-b ${recipientSizeClass}`}
            style={{ color: ink.primary, borderColor: ink.rule }}
          >
            {recipientText}
          </h2>

          <p
            className="font-sans text-[1.18cqi] leading-[1.55] max-w-[60ch] mt-[1.9cqi] text-balance"
            style={{ color: ink.muted }}
          >
            {fields.statement.trim() ||
              'has successfully completed all coursework and assessments for'}
          </p>

          <div
            className="font-serif italic font-semibold text-[3cqi] leading-[1.12] tracking-[-0.015em] mt-[0.95cqi]"
            style={{ color: ink.primary }}
          >
            {fields.courseTitle.trim() || 'Course Title'}
          </div>

          <div
            className="font-sans text-[1.04cqi] font-medium mt-[1.6cqi] tabular-nums tracking-[0.01em]"
            style={{ color: ink.muted }}
          >
            {metaItems.join('   ·   ')}
          </div>
        </div>

        {/* Footer Signatories + Seal */}
        <div className="w-full flex flex-col items-center">
          <div className="w-full grid grid-cols-[1fr_auto_1fr] items-end gap-[3cqi]">
            {/* Left Signatory */}
            <div className="flex flex-col items-center justify-self-center w-full max-w-[18cqi]">
              <div className="h-[2.9cqi] flex items-end mb-[0.3cqi]">
                {fields.signatureImageUrl ? (
                  <img
                    src={fields.signatureImageUrl}
                    alt="Instructor signature"
                    className="h-[2.8cqi] max-w-[11cqi] object-contain"
                  />
                ) : (
                  <CalligraphicSignature seed={fields.instructorName} color={ink.primary} />
                )}
              </div>
              <div className="w-full border-t pt-[0.65cqi]" style={{ borderColor: ink.rule }}>
                <div className="font-sans font-semibold text-[1.08cqi] leading-tight">
                  {fields.instructorName.trim() || 'Instructor Name'}
                </div>
                <div className="font-sans text-[0.84cqi] mt-[0.2cqi]" style={{ color: ink.muted }}>
                  {fields.instructorTitle.trim() || 'Program Director'}
                </div>
              </div>
            </div>

            {/* Center Seal */}
            <div className="flex items-center justify-center px-[1cqi]">
              {visibility.showSeal && (
                <SealMark color={ink.primary} ruleColor={ink.rule} year={year} />
              )}
            </div>

            {/* Right Signatory */}
            <div className="flex flex-col items-center justify-self-center w-full max-w-[18cqi]">
              {visibility.showSecondarySignatory && fields.secondarySignatoryName.trim() ? (
                <>
                  <div className="h-[2.9cqi] flex items-end mb-[0.3cqi]">
                    <CalligraphicSignature seed={fields.secondarySignatoryName} color={ink.primary} />
                  </div>
                  <div className="w-full border-t pt-[0.65cqi]" style={{ borderColor: ink.rule }}>
                    <div className="font-sans font-semibold text-[1.08cqi] leading-tight">
                      {fields.secondarySignatoryName}
                    </div>
                    <div className="font-sans text-[0.84cqi] mt-[0.2cqi]" style={{ color: ink.muted }}>
                      {fields.secondarySignatoryTitle.trim() || 'Academic Registrar'}
                    </div>
                  </div>
                </>
              ) : (
                <div className="w-full border-t pt-[0.65cqi]" style={{ borderColor: ink.rule }}>
                  <div className="font-sans font-semibold text-[1.08cqi] leading-tight tabular-nums">
                    {displayDate}
                  </div>
                  <div className="font-sans text-[0.84cqi] mt-[0.2cqi]" style={{ color: ink.muted }}>
                    Date Issued
                  </div>
                </div>
              )}
            </div>
          </div>

          {footerVerification && (
            <div
              className="font-mono text-[0.78cqi] mt-[2.2cqi] tracking-[0.03em] tabular-nums"
              style={{ color: ink.muted }}
            >
              {footerVerification}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
