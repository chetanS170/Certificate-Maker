export type CertificateTemplateId = 'editorial' | 'minimal' | 'archival';

export type AccentInkId = 'obsidian' | 'lapis' | 'forest' | 'bronze';

export type StudioView = 'studio' | 'batch' | 'registry' | 'format';

export interface AccentInk {
  id: AccentInkId;
  label: string;
  primary: string;
  muted: string;
  rule: string;
  tint: string;
  paper: string;
}

export interface TemplatePreset {
  id: CertificateTemplateId;
  name: string;
  subtitle: string;
  description: string;
}

export interface CertificateFields {
  organizationName: string;
  organizationTagline: string;
  eyebrowLabel: string;
  certificateTitle: string;
  presentationLead: string;
  recipientName: string;
  recipientEmail: string;
  statement: string;
  courseTitle: string;
  completionDate: string; // YYYY-MM-DD
  duration: string;
  distinction: string;
  instructorName: string;
  instructorTitle: string;
  secondarySignatoryName: string;
  secondarySignatoryTitle: string;
  credentialId: string;
  verificationDomain: string;
  signatureImageUrl: string;
}

export interface CertificateVisibility {
  showDuration: boolean;
  showDistinction: boolean;
  showSecondarySignatory: boolean;
  showCredentialId: boolean;
  showSeal: boolean;
  showOrganizationTagline: boolean;
}

export interface CertificateDraft {
  templateId: CertificateTemplateId;
  accentId: AccentInkId;
  fields: CertificateFields;
  visibility: CertificateVisibility;
}

export interface IssuedCertificate extends CertificateDraft {
  id: string;
  issuedAt: string; // ISO string
  source: 'manual' | 'batch';
  emailSentAt?: string; // ISO string when sent via Gmail
}

export interface ValidationErrors {
  recipientName?: string;
  recipientEmail?: string;
  courseTitle?: string;
  organizationName?: string;
  completionDate?: string;
  instructorName?: string;
}

export type EmailDeliveryStatus = 'idle' | 'sending' | 'sent' | 'failed';

export interface BatchRow {
  rowIndex: number;
  recipientName: string;
  email: string;
  courseTitle: string;
  completionDate: string;
  duration: string;
  distinction: string;
  credentialId: string;
  valid: boolean;
  error?: string;
  emailValid: boolean;
  emailError?: string;
}

export interface EmailTemplateSettings {
  subject: string;
  body: string;
}
