import type {
  AccentInk,
  AccentInkId,
  BatchRow,
  CertificateDraft,
  CertificateFields,
  CertificateTemplateId,
  EmailTemplateSettings,
  IssuedCertificate,
  TemplatePreset,
  ValidationErrors,
} from '../types/certificate';

export const ACCENT_INKS: Record<AccentInkId, AccentInk> = {
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian',
    primary: '#0D0D0D',
    muted: '#5C5C60',
    rule: 'rgba(13, 13, 13, 0.16)',
    tint: 'rgba(13, 13, 13, 0.04)',
    paper: '#FFFFFF',
  },
  lapis: {
    id: 'lapis',
    label: 'Deep Lapis',
    primary: '#162F5E',
    muted: '#4B5B75',
    rule: 'rgba(22, 47, 94, 0.22)',
    tint: 'rgba(22, 47, 94, 0.04)',
    paper: '#FFFFFF',
  },
  forest: {
    id: 'forest',
    label: 'Forest Ink',
    primary: '#1A3B2E',
    muted: '#4A5F56',
    rule: 'rgba(26, 59, 46, 0.22)',
    tint: 'rgba(26, 59, 46, 0.04)',
    paper: '#FFFFFF',
  },
  bronze: {
    id: 'bronze',
    label: 'Warm Bronze',
    primary: '#5C4026',
    muted: '#6E5E4F',
    rule: 'rgba(92, 64, 38, 0.22)',
    tint: 'rgba(92, 64, 38, 0.04)',
    paper: '#FCFAF6',
  },
};

export const TEMPLATE_PRESETS: TemplatePreset[] = [
  {
    id: 'editorial',
    name: 'Classic Editorial',
    subtitle: 'Centered serif composition',
    description:
      'High-contrast condensed serif typography framed by a single hairline rule and balanced signatory lines.',
  },
  {
    id: 'minimal',
    name: 'Modern Minimal',
    subtitle: 'Asymmetric Swiss grid',
    description:
      'Left-aligned gallery hierarchy inspired by modernist print editions with generous open margin.',
  },
  {
    id: 'archival',
    name: 'Archival Seal',
    subtitle: 'Double-framed formal edition',
    description:
      'Double mitered hairline border with a subtle botanical crest and formal registrar footer.',
  },
];

export const DEFAULT_EMAIL_TEMPLATE: EmailTemplateSettings = {
  subject: 'Your Certificate of Completion — {course}',
  body: [
    'Hi {name},',
    '',
    'Congratulations on completing {course} with {organization}!',
    '',
    'Your official certificate of completion is attached as a high-resolution PNG.',
    'Credential ID: {id}',
    'Completion Date: {date}',
    '',
    'Warm regards,',
    '{organization}',
  ].join('\n'),
};

export const DEFAULT_DRAFT: CertificateDraft = {
  templateId: 'editorial',
  accentId: 'obsidian',
  fields: {
    organizationName: 'Northstar Academy',
    organizationTagline: 'School of Product & Systems Design',
    eyebrowLabel: 'Certificate of Completion',
    certificateTitle: 'Awarded with Distinction',
    presentationLead: 'This certifies that',
    recipientName: 'Elena Vance',
    recipientEmail: '',
    statement: 'has successfully completed all coursework, studio critiques, and the capstone assessment for',
    courseTitle: 'Design Systems & Interface Craft',
    completionDate: '2026-12-18',
    duration: '24 Hours · 6 Modules',
    distinction: 'With Honors',
    instructorName: 'Julian Mercer',
    instructorTitle: 'Program Director',
    secondarySignatoryName: 'Hannah Sato',
    secondarySignatoryTitle: 'Academic Registrar',
    credentialId: 'LRL-2026-DSIC-4821',
    verificationDomain: 'verify.northstar.edu',
    signatureImageUrl: '',
  },
  visibility: {
    showDuration: true,
    showDistinction: false,
    showSecondarySignatory: true,
    showCredentialId: true,
    showSeal: true,
    showOrganizationTagline: true,
  },
};

export function createCourseAbbreviation(courseTitle: string): string {
  const words = courseTitle
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 0 && !['of', 'and', 'the', 'for', 'in', 'to', 'a', 'an'].includes(word.toLowerCase()));

  if (words.length === 0) return 'CERT';
  if (words.length === 1) return words[0].slice(0, 4).toUpperCase();
  return words
    .slice(0, 4)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

function deterministicHash4(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const positive = Math.abs(hash) % 9000;
  return String(1000 + positive);
}

export function generateCredentialId(
  courseTitle: string,
  recipientName: string,
  completionDate: string,
  existingIds: Set<string> = new Set(),
  salt = '',
): string {
  const year = /^\d{4}-\d{2}-\d{2}$/.test(completionDate) ? completionDate.slice(0, 4) : String(new Date().getFullYear());
  const code = createCourseAbbreviation(courseTitle);
  let attempt = 0;

  while (attempt < 50) {
    const suffix = deterministicHash4(`${recipientName.trim().toLowerCase()}|${courseTitle.trim().toLowerCase()}|${completionDate}|${salt}|${attempt}`);
    const candidate = `LRL-${year}-${code}-${suffix}`;
    if (!existingIds.has(candidate)) {
      return candidate;
    }
    attempt += 1;
  }

  return `LRL-${year}-${code}-${Math.floor(1000 + Math.random() * 8999)}`;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatDisplayDate(isoDate: string): string {
  const trimmed = isoDate.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return trimmed || 'Date not set';

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);

  if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) {
    return trimmed;
  }

  return `${MONTH_NAMES[monthIndex]} ${day}, ${year}`;
}

export function normalizeDateInput(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value) && value > 20000 && value < 100000) {
    // Excel serial date (days since 1899-12-30 UTC)
    const utcMs = Math.round((value - 25569) * 86400 * 1000);
    const dt = new Date(utcMs);
    if (!Number.isNaN(dt.getTime())) {
      const y = dt.getUTCFullYear();
      const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
      const d = String(dt.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  const str = String(value ?? '').trim();
  if (!str) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;

  // Handle DD/MM/YYYY or MM/DD/YYYY gracefully when unambiguous, default to MM/DD/YYYY
  const slashMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(str);
  if (slashMatch) {
    const a = Number(slashMatch[1]);
    const b = Number(slashMatch[2]);
    const y = Number(slashMatch[3]);
    let month = a;
    let day = b;
    if (a > 12 && b <= 12) {
      day = a;
      month = b;
    }
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  return str;
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function findKnownRecipientEmail(
  recipientName: string,
  records: IssuedCertificate[],
): string | null {
  const target = recipientName.trim().toLowerCase();
  if (target.length < 2) return null;

  for (const record of records) {
    const nameMatch = record.fields.recipientName.trim().toLowerCase() === target;
    const candidateEmail = record.fields.recipientEmail?.trim() ?? '';
    if (nameMatch && isValidEmail(candidateEmail)) {
      return candidateEmail;
    }
  }

  return null;
}

export function interpolateEmailTemplate(
  template: string,
  fields: Pick<
    CertificateFields,
    'recipientName' | 'courseTitle' | 'organizationName' | 'completionDate' | 'credentialId' | 'duration'
  >,
): string {
  const formattedDate = formatDisplayDate(fields.completionDate);
  return template
    .replace(/\{name\}/gi, fields.recipientName.trim() || 'Learner')
    .replace(/\{course\}/gi, fields.courseTitle.trim() || 'Course')
    .replace(/\{organization\}/gi, fields.organizationName.trim() || 'Academy')
    .replace(/\{date\}/gi, formattedDate)
    .replace(/\{id\}/gi, fields.credentialId.trim() || 'Pending')
    .replace(/\{duration\}/gi, fields.duration.trim() || '');
}

export function validateCertificateDraft(fields: CertificateFields): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!fields.recipientName.trim()) {
    errors.recipientName = 'Enter the recipient’s full name.';
  }
  if (fields.recipientEmail.trim() && !isValidEmail(fields.recipientEmail)) {
    errors.recipientEmail = 'Enter a valid email address.';
  }
  if (!fields.courseTitle.trim()) {
    errors.courseTitle = 'Enter the course title.';
  }
  if (!fields.organizationName.trim()) {
    errors.organizationName = 'Enter the issuing organization.';
  }
  if (!fields.completionDate.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(fields.completionDate.trim())) {
    errors.completionDate = 'Select a valid completion date (YYYY-MM-DD).';
  }
  if (!fields.instructorName.trim()) {
    errors.instructorName = 'Enter a signatory name.';
  }

  return errors;
}

export function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseBatchCsv(
  rawCsv: string,
  defaults: Pick<CertificateFields, 'courseTitle' | 'completionDate' | 'duration' | 'distinction'>,
  existingIds: Set<string> = new Set(),
): BatchRow[] {
  const lines = rawCsv
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) return [];

  const firstCells = splitCsvLine(lines[0]).map((c) => c.toLowerCase());
  const looksLikeHeader = firstCells.some(
    (cell) =>
      cell.includes('name') ||
      cell.includes('recipient') ||
      cell.includes('learner') ||
      cell.includes('student') ||
      cell.includes('email') ||
      cell.includes('mail') ||
      cell.includes('course'),
  );

  let nameIdx = 0;
  let emailIdx = -1;
  let courseIdx = 1;
  let dateIdx = 2;
  let durationIdx = 3;
  let distinctionIdx = 4;

  let dataLines = lines;

  if (looksLikeHeader) {
    dataLines = lines.slice(1);
    const findCol = (keywords: string[]) =>
      firstCells.findIndex((header) => keywords.some((kw) => header.includes(kw)));

    const foundName = findCol(['recipient', 'learner', 'student', 'full name', 'name']);
    const foundEmail = findCol(['email', 'e-mail', 'mail']);
    const foundCourse = findCol(['course', 'program', 'title']);
    const foundDate = findCol(['date', 'completed']);
    const foundDuration = findCol(['duration', 'hours', 'credit']);
    const foundDistinction = findCol(['distinction', 'grade', 'honor', 'honour', 'award']);

    nameIdx = foundName >= 0 ? foundName : 0;
    emailIdx = foundEmail;
    courseIdx = foundCourse;
    dateIdx = foundDate;
    durationIdx = foundDuration;
    distinctionIdx = foundDistinction;
  } else {
    // Support headerless rows with Email in column 2 when it contains '@'
    const sampleCols = splitCsvLine(lines[0]);
    if (sampleCols[1] && sampleCols[1].includes('@')) {
      emailIdx = 1;
      courseIdx = 2;
      dateIdx = 3;
      durationIdx = 4;
      distinctionIdx = 5;
    }
  }

  const seenIds = new Set(existingIds);

  return dataLines.map((line, idx) => {
    const cols = splitCsvLine(line);
    const recipientName = (cols[nameIdx] ?? '').trim();
    const email = (emailIdx >= 0 ? cols[emailIdx] : '')?.trim() ?? '';
    const courseTitle = (courseIdx >= 0 ? cols[courseIdx] : '')?.trim() || defaults.courseTitle.trim();
    const rawDateCell = (dateIdx >= 0 ? cols[dateIdx] : '')?.trim();
    const normalizedDate = rawDateCell ? normalizeDateInput(rawDateCell) : defaults.completionDate.trim();
    const duration = (durationIdx >= 0 ? cols[durationIdx] : '')?.trim() || defaults.duration.trim();
    const distinction = (distinctionIdx >= 0 ? cols[distinctionIdx] : '')?.trim() || defaults.distinction.trim();

    let error: string | undefined;
    if (!recipientName) {
      error = 'Missing recipient name';
    } else if (!courseTitle) {
      error = 'Missing course title';
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizedDate)) {
      error = 'Invalid date (use YYYY-MM-DD)';
    }

    const emailValid = Boolean(email) && isValidEmail(email);
    const emailError = email && !emailValid ? 'Invalid email' : undefined;

    const credentialId = error
      ? '—'
      : generateCredentialId(courseTitle, recipientName, normalizedDate, seenIds, `row-${idx}`);

    if (!error) {
      seenIds.add(credentialId);
    }

    return {
      rowIndex: idx + 1,
      recipientName,
      email,
      courseTitle,
      completionDate: normalizedDate,
      duration,
      distinction,
      credentialId,
      valid: !error,
      error,
      emailValid,
      emailError,
    };
  });
}

export function escapeCsvCell(value: string): string {
  const safe = value ?? '';
  if (safe.includes(',') || safe.includes('"') || safe.includes('\n')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildCsvExport(records: IssuedCertificate[]): string {
  const headers = [
    'Credential ID',
    'Recipient Name',
    'Email',
    'Course Title',
    'Organization',
    'Completion Date',
    'Duration',
    'Distinction',
    'Instructor',
    'Template',
    'Issued At',
    'Email Sent At',
  ];

  const rows = records.map((record) => [
    record.fields.credentialId,
    record.fields.recipientName,
    record.fields.recipientEmail ?? '',
    record.fields.courseTitle,
    record.fields.organizationName,
    record.fields.completionDate,
    record.fields.duration,
    record.fields.distinction,
    record.fields.instructorName,
    record.templateId,
    record.issuedAt,
    record.emailSentAt ?? '',
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

export const SAMPLE_BATCH_CSV = `Recipient Name,Email,Course Title,Completion Date,Duration,Distinction
Clara Lindholm,clara.lindholm@example.com,Design Systems & Interface Craft,2026-12-20,24 Hours · 6 Modules,With Honors
David Okafor,david.okafor@example.com,Design Systems & Interface Craft,2026-12-20,24 Hours · 6 Modules,
Maya Patel,maya.patel@example.com,Applied Typography & Editorial Layout,2026-12-21,18 Hours · 5 Modules,Distinction
Soren Lindqvist,soren.lindqvist@example.com,Applied Typography & Editorial Layout,2026-12-21,18 Hours · 5 Modules,
Amara Chen,amara.chen@example.com,Design Systems & Interface Craft,2026-12-22,24 Hours · 6 Modules,Top Cohort`;

export const SEED_CERTIFICATES: IssuedCertificate[] = [
  {
    id: 'seed-1',
    issuedAt: '2026-12-18T14:20:00.000Z',
    source: 'manual',
    templateId: 'editorial',
    accentId: 'obsidian',
    fields: {
      ...DEFAULT_DRAFT.fields,
      recipientName: 'Elena Vance',
      recipientEmail: '',
      courseTitle: 'Design Systems & Interface Craft',
      completionDate: '2026-12-18',
      duration: '24 Hours · 6 Modules',
      distinction: 'With Honors',
      credentialId: 'LRL-2026-DSIC-4821',
    },
    visibility: { ...DEFAULT_DRAFT.visibility },
  },
  {
    id: 'seed-2',
    issuedAt: '2026-12-14T09:10:00.000Z',
    source: 'batch',
    templateId: 'minimal',
    accentId: 'lapis',
    fields: {
      ...DEFAULT_DRAFT.fields,
      organizationName: 'Northstar Academy',
      organizationTagline: 'Executive Engineering Track',
      recipientName: 'Marcus Takahashi',
      recipientEmail: '',
      courseTitle: 'Distributed Systems Architecture',
      completionDate: '2026-12-14',
      duration: '36 Hours · 8 Modules',
      distinction: 'Distinction',
      instructorName: 'Dr. Miriam Al-Mansoor',
      instructorTitle: 'Faculty Chair',
      credentialId: 'LRL-2026-DSA-7319',
    },
    visibility: { ...DEFAULT_DRAFT.visibility, showDistinction: true },
  },
  {
    id: 'seed-3',
    issuedAt: '2026-12-09T16:45:00.000Z',
    source: 'manual',
    templateId: 'archival',
    accentId: 'forest',
    fields: {
      ...DEFAULT_DRAFT.fields,
      organizationName: 'Northstar Academy',
      organizationTagline: 'Design & Research Fellowship',
      recipientName: 'Nadia Kowalski',
      recipientEmail: '',
      courseTitle: 'Qualitative User Research',
      completionDate: '2026-12-09',
      duration: '16 Hours · 4 Modules',
      distinction: '',
      instructorName: 'Julian Mercer',
      instructorTitle: 'Program Director',
      credentialId: 'LRL-2026-QUR-2904',
    },
    visibility: { ...DEFAULT_DRAFT.visibility, showDistinction: false },
  },
  {
    id: 'seed-4',
    issuedAt: '2026-12-02T11:30:00.000Z',
    source: 'batch',
    templateId: 'editorial',
    accentId: 'bronze',
    fields: {
      ...DEFAULT_DRAFT.fields,
      organizationName: 'Northstar Academy',
      organizationTagline: 'Editorial & Brand Practice',
      recipientName: 'Liam Gallagher-Hayes',
      recipientEmail: '',
      courseTitle: 'Editorial Typography & Grid Systems',
      completionDate: '2026-12-02',
      duration: '20 Hours · 5 Modules',
      distinction: 'First Class',
      instructorName: 'Hannah Sato',
      instructorTitle: 'Lead Instructor',
      credentialId: 'LRL-2026-ETGS-6158',
    },
    visibility: { ...DEFAULT_DRAFT.visibility, showDistinction: true },
  },
];

export function formatShortIssuedDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return `${MONTH_NAMES[date.getMonth()].slice(0, 3)} ${date.getDate()}, ${date.getFullYear()}`;
}

export function sanitizeFilename(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'certificate';
}

export function isValidTemplateId(value: string): value is CertificateTemplateId {
  return value === 'editorial' || value === 'minimal' || value === 'archival';
}

export function isValidAccentId(value: string): value is AccentInkId {
  return value === 'obsidian' || value === 'lapis' || value === 'forest' || value === 'bronze';
}
