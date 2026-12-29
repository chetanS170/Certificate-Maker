import type { CertificateDraft, IssuedCertificate } from '../types/certificate';
import {
  DEFAULT_DRAFT,
  isValidAccentId,
  isValidTemplateId,
  SEED_CERTIFICATES,
} from './certificateLogic';

const DRAFT_STORAGE_KEY = 'laurel.certificate.draft.v1';
const REGISTRY_STORAGE_KEY = 'laurel.certificate.registry.v1';

export function loadDraft(): CertificateDraft {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return DEFAULT_DRAFT;
    const parsed = JSON.parse(raw) as Partial<CertificateDraft>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_DRAFT;

    return {
      templateId: parsed.templateId && isValidTemplateId(parsed.templateId) ? parsed.templateId : DEFAULT_DRAFT.templateId,
      accentId: parsed.accentId && isValidAccentId(parsed.accentId) ? parsed.accentId : DEFAULT_DRAFT.accentId,
      fields: {
        ...DEFAULT_DRAFT.fields,
        ...(parsed.fields && typeof parsed.fields === 'object' ? parsed.fields : {}),
      },
      visibility: {
        ...DEFAULT_DRAFT.visibility,
        ...(parsed.visibility && typeof parsed.visibility === 'object' ? parsed.visibility : {}),
      },
    };
  } catch {
    return DEFAULT_DRAFT;
  }
}

export function saveDraft(draft: CertificateDraft): void {
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Storage quota or restricted context
  }
}

export function loadIssuedCertificates(): IssuedCertificate[] {
  try {
    const raw = window.localStorage.getItem(REGISTRY_STORAGE_KEY);
    if (!raw) return SEED_CERTIFICATES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return SEED_CERTIFICATES;

    return parsed
      .filter((item): item is IssuedCertificate => Boolean(item && typeof item === 'object' && item.id && item.fields))
      .map((item) => ({
        ...item,
        templateId: isValidTemplateId(item.templateId) ? item.templateId : 'editorial',
        accentId: isValidAccentId(item.accentId) ? item.accentId : 'obsidian',
        fields: { ...DEFAULT_DRAFT.fields, ...item.fields },
        visibility: { ...DEFAULT_DRAFT.visibility, ...item.visibility },
      }));
  } catch {
    return SEED_CERTIFICATES;
  }
}

export function saveIssuedCertificates(records: IssuedCertificate[]): void {
  try {
    window.localStorage.setItem(REGISTRY_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Storage quota or restricted context
  }
}
