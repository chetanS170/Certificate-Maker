import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AccentInkId,
  CertificateDraft,
  CertificateFields,
  CertificateTemplateId,
  CertificateVisibility,
  IssuedCertificate,
  StudioView as ActiveView,
  ValidationErrors,
} from './types/certificate';
import {
  DEFAULT_DRAFT,
  DEFAULT_EMAIL_TEMPLATE,
  generateCredentialId,
  interpolateEmailTemplate,
  isValidEmail,
  validateCertificateDraft,
} from './utils/certificateLogic';
import {
  downloadCertificatePng,
  renderCertificateToPngBase64,
} from './utils/exportCertificate';
import {
  clearGmailAccessToken,
  formatGmailSignInError,
  initGmailAuth,
  signInWithGmail,
  signOutGmail,
} from './utils/gmailAuth';
import { GmailAuthError, sendCertificateViaGmail } from './utils/gmailService';
import {
  loadDraft,
  loadIssuedCertificates,
  saveDraft,
  saveIssuedCertificates,
} from './utils/storage';
import {
  applyTheme,
  resolveInitialTheme,
  toggleThemeMode,
  type ThemeMode,
} from './utils/theme';
import { BatchView } from './components/BatchView';
import { CertificateCanvas } from './components/CertificateCanvas';
import { FormatGuideView } from './components/FormatGuideView';
import { PreviewModal } from './components/PreviewModal';
import { RegistryView } from './components/RegistryView';
import { SendConfirmModal } from './components/SendConfirmModal';
import { StudioView } from './components/StudioView';
import { TopBar } from './components/TopBar';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('studio');
  const [theme, setTheme] = useState<ThemeMode>(() => resolveInitialTheme());
  const [draft, setDraft] = useState<CertificateDraft>(() => loadDraft());
  const [issued, setIssued] = useState<IssuedCertificate[]>(() => loadIssuedCertificates());
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [modalDraft, setModalDraft] = useState<CertificateDraft | null>(null);
  const [printDraft, setPrintDraft] = useState<CertificateDraft | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Gmail OAuth state (token held strictly in memory)
  const [gmailUser, setGmailUser] = useState<User | null>(null);
  const [gmailToken, setGmailToken] = useState<string | null>(null);
  const [isSigningInGmail, setIsSigningInGmail] = useState(false);
  const [gmailNotice, setGmailNotice] = useState<string | null>(null);

  // Single-certificate send confirmation state from Registry
  const [pendingEmailCert, setPendingEmailCert] = useState<IssuedCertificate | null>(null);
  const [isSendingSingle, setIsSendingSingle] = useState(false);
  const [singleEmailError, setSingleEmailError] = useState<string | null>(null);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveDraft(draft);
  }, [draft]);

  useEffect(() => {
    saveIssuedCertificates(issued);
  }, [issued]);

  useEffect(() => {
    return initGmailAuth(
      (user, token) => {
        setGmailUser(user);
        setGmailToken(token);
      },
      () => {
        setGmailUser(null);
        setGmailToken(null);
      },
    );
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => toggleThemeMode(prev));
  }, []);

  const handleSelectView = useCallback((view: ActiveView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleGmailSignIn = useCallback(async () => {
    setIsSigningInGmail(true);
    setGmailNotice(null);
    try {
      const result = await signInWithGmail();
      setGmailUser(result.user);
      setGmailToken(result.accessToken);
      showToast(`Connected Gmail (${result.user.email})`);
    } catch (err) {
      const message = formatGmailSignInError(err);
      setGmailNotice(message);
      showToast(message);
    } finally {
      setIsSigningInGmail(false);
    }
  }, [showToast]);

  const handleGmailSignOut = useCallback(async () => {
    await signOutGmail();
    setGmailUser(null);
    setGmailToken(null);
    setGmailNotice(null);
    showToast('Disconnected Gmail account');
  }, [showToast]);

  const handleGmailAuthExpired = useCallback((reason?: string) => {
    clearGmailAccessToken();
    setGmailUser(null);
    setGmailToken(null);
    setGmailNotice(
      reason || 'Your Gmail session expired. Please sign in again to continue sending.',
    );
  }, []);

  const existingIds = useMemo(
    () => new Set(issued.map((item) => item.fields.credentialId)),
    [issued],
  );

  const handleChangeField = useCallback(
    <K extends keyof CertificateFields>(key: K, value: CertificateFields[K]) => {
      setDraft((prev) => ({
        ...prev,
        fields: {
          ...prev.fields,
          [key]: value,
        },
      }));
      setErrors((prev) => {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key as keyof ValidationErrors];
        return next;
      });
    },
    [],
  );

  const handleChangeVisibility = useCallback(
    <K extends keyof CertificateVisibility>(key: K, value: CertificateVisibility[K]) => {
      setDraft((prev) => ({
        ...prev,
        visibility: {
          ...prev.visibility,
          [key]: value,
        },
      }));
    },
    [],
  );

  const handleChangeTemplate = useCallback((templateId: CertificateTemplateId) => {
    setDraft((prev) => ({ ...prev, templateId }));
  }, []);

  const handleChangeAccent = useCallback((accentId: AccentInkId) => {
    setDraft((prev) => ({ ...prev, accentId }));
  }, []);

  const handleRegenerateId = useCallback(() => {
    const newId = generateCredentialId(
      draft.fields.courseTitle,
      draft.fields.recipientName,
      draft.fields.completionDate,
      existingIds,
      String(Date.now()),
    );
    handleChangeField('credentialId', newId);
    showToast(`Generated new ID ${newId}`);
  }, [draft.fields, existingIds, handleChangeField, showToast]);

  const handleResetDraft = useCallback(() => {
    setDraft(DEFAULT_DRAFT);
    setErrors({});
    showToast('Restored standard certificate format');
  }, [showToast]);

  const saveDraftToRegistry = useCallback(
    (requireEmail: boolean): IssuedCertificate | null => {
      const validation = validateCertificateDraft(draft.fields);
      if (requireEmail && !draft.fields.recipientEmail.trim()) {
        validation.recipientEmail = 'Enter the recipient’s email address to deliver the certificate.';
      } else if (requireEmail && !isValidEmail(draft.fields.recipientEmail)) {
        validation.recipientEmail = 'Enter a valid email address.';
      }

      if (Object.keys(validation).length > 0) {
        setErrors(validation);
        setActiveView('studio');
        showToast(
          requireEmail && validation.recipientEmail
            ? validation.recipientEmail
            : 'Complete the highlighted required fields first.',
        );
        return null;
      }

      const credentialId =
        draft.fields.credentialId.trim() && !existingIds.has(draft.fields.credentialId.trim())
          ? draft.fields.credentialId.trim()
          : generateCredentialId(
              draft.fields.courseTitle,
              draft.fields.recipientName,
              draft.fields.completionDate,
              existingIds,
              String(Date.now()),
            );

      const record: IssuedCertificate = {
        id: `cert-${Date.now()}`,
        issuedAt: new Date().toISOString(),
        source: 'manual',
        templateId: draft.templateId,
        accentId: draft.accentId,
        fields: {
          ...draft.fields,
          recipientName: draft.fields.recipientName.trim(),
          recipientEmail: draft.fields.recipientEmail.trim(),
          courseTitle: draft.fields.courseTitle.trim(),
          organizationName: draft.fields.organizationName.trim(),
          credentialId,
        },
        visibility: { ...draft.visibility },
      };

      setIssued((prev) => [record, ...prev]);
      setDraft((prev) => ({
        ...prev,
        fields: { ...prev.fields, credentialId },
      }));
      setErrors({});
      return record;
    },
    [draft, existingIds, showToast],
  );

  const handleIssueCertificate = useCallback(() => {
    const record = saveDraftToRegistry(false);
    if (record) {
      showToast(`Issued certificate for ${record.fields.recipientName}`);
    }
  }, [saveDraftToRegistry, showToast]);

  const handleIssueAndEmail = useCallback(() => {
    const email = draft.fields.recipientEmail.trim();
    if (!email || !isValidEmail(email)) {
      setErrors((prev) => ({
        ...prev,
        recipientEmail: !email
          ? 'Enter the recipient’s email address to deliver the certificate.'
          : 'Enter a valid email address.',
      }));
      showToast('Enter a valid recipient email address first.');
      return;
    }

    if (!gmailToken || !gmailUser) {
      showToast('Sign in with Google above to send this certificate via Gmail.');
      return;
    }

    const record = saveDraftToRegistry(true);
    if (record) {
      setSingleEmailError(null);
      setPendingEmailCert(record);
    }
  }, [draft.fields.recipientEmail, gmailToken, gmailUser, saveDraftToRegistry, showToast]);

  const handleIssueBatch = useCallback(
    (records: IssuedCertificate[]) => {
      setIssued((prev) => [...records, ...prev]);
    },
    [],
  );

  const handleLoadCertificate = useCallback((cert: IssuedCertificate) => {
    setDraft({
      templateId: cert.templateId,
      accentId: cert.accentId,
      fields: { ...cert.fields },
      visibility: { ...cert.visibility },
    });
    setErrors({});
  }, []);

  const handleEditInStudio = useCallback(
    (cert: IssuedCertificate) => {
      handleLoadCertificate(cert);
      setActiveView('studio');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [handleLoadCertificate],
  );

  const handleDeleteCertificate = useCallback(
    (id: string) => {
      setIssued((prev) => prev.filter((item) => item.id !== id));
      showToast('Removed certificate from Registry');
    },
    [showToast],
  );

  const handleRequestSingleEmail = useCallback(
    (cert: IssuedCertificate) => {
      if (!cert.fields.recipientEmail?.trim()) {
        showToast('Add a recipient email address first.');
        return;
      }
      if (!gmailToken || !gmailUser) {
        setActiveView('batch');
        showToast('Connect your Gmail account first to send emails.');
        return;
      }
      setSingleEmailError(null);
      setPendingEmailCert(cert);
    },
    [gmailToken, gmailUser, showToast],
  );

  const handleConfirmSingleEmail = useCallback(async () => {
    if (!pendingEmailCert || !gmailToken) {
      setPendingEmailCert(null);
      return;
    }

    setIsSendingSingle(true);
    setSingleEmailError(null);
    try {
      const { base64, filename } = await renderCertificateToPngBase64(pendingEmailCert);
      const subject = interpolateEmailTemplate(DEFAULT_EMAIL_TEMPLATE.subject, pendingEmailCert.fields);
      const body = interpolateEmailTemplate(DEFAULT_EMAIL_TEMPLATE.body, pendingEmailCert.fields);

      await sendCertificateViaGmail(gmailToken, {
        to: pendingEmailCert.fields.recipientEmail,
        subject,
        body,
        pngBase64: base64,
        filename,
      });

      const sentAt = new Date().toISOString();
      setIssued((prev) =>
        prev.map((item) =>
          item.id === pendingEmailCert.id ? { ...item, emailSentAt: sentAt } : item,
        ),
      );
      showToast(`Sent certificate to ${pendingEmailCert.fields.recipientEmail}`);
      setPendingEmailCert(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to send email.';
      if (err instanceof GmailAuthError) {
        handleGmailAuthExpired(message);
        setPendingEmailCert(null);
        showToast(message);
      } else {
        setSingleEmailError(message);
      }
    } finally {
      setIsSendingSingle(false);
    }
  }, [pendingEmailCert, gmailToken, handleGmailAuthExpired, showToast]);

  const handleDownloadPng = useCallback(
    async (target: CertificateDraft) => {
      try {
        await downloadCertificatePng(target);
        showToast('Downloaded print-ready PNG');
      } catch {
        showToast('Unable to export PNG in this browser.');
      }
    },
    [showToast],
  );

  const handlePrint = useCallback((target: CertificateDraft) => {
    setPrintDraft(target);
    window.setTimeout(() => {
      window.print();
    }, 120);
  }, []);

  const handleUseTemplateFromGuide = useCallback(
    (templateId: CertificateTemplateId) => {
      setDraft((prev) => ({ ...prev, templateId }));
      setActiveView('studio');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`Applied ${templateId} format in Studio`);
    },
    [showToast],
  );

  return (
    <div className="min-h-screen bg-white text-[#0D0D0D] dark:bg-[#0B0B0D] dark:text-[#F5F5F7] flex flex-col transition-colors duration-200">
      <TopBar
        activeView={activeView}
        onSelectView={handleSelectView}
        onPrimaryIssue={handleIssueCertificate}
        issuedCount={issued.length}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <div className="flex-1 mobile-tab-offset">
        {activeView === 'studio' && (
          <StudioView
            draft={draft}
            errors={errors}
            issuedCertificates={issued}
            onChangeField={handleChangeField}
            onChangeVisibility={handleChangeVisibility}
            onChangeTemplate={handleChangeTemplate}
            onChangeAccent={handleChangeAccent}
            onRegenerateId={handleRegenerateId}
            onResetDraft={handleResetDraft}
            onLoadCertificate={handleLoadCertificate}
            onIssueCertificate={handleIssueCertificate}
            onIssueAndEmail={handleIssueAndEmail}
            onDownloadPng={() => handleDownloadPng(draft)}
            onPrint={() => handlePrint(draft)}
            onOpenFullscreen={() => setModalDraft(draft)}
            gmailUser={gmailUser}
            gmailToken={gmailToken}
            isSigningInGmail={isSigningInGmail}
            gmailNotice={gmailNotice}
            onGmailSignIn={handleGmailSignIn}
          />
        )}

        {activeView === 'batch' && (
          <BatchView
            baseDraft={draft}
            existingIds={existingIds}
            onIssueBatch={handleIssueBatch}
            gmailUser={gmailUser}
            gmailToken={gmailToken}
            isSigningInGmail={isSigningInGmail}
            onGmailSignIn={handleGmailSignIn}
            onGmailSignOut={handleGmailSignOut}
            onGmailAuthExpired={handleGmailAuthExpired}
            gmailNotice={gmailNotice}
          />
        )}

        {activeView === 'registry' && (
          <RegistryView
            certificates={issued}
            onPreview={(cert) => setModalDraft(cert)}
            onEditInStudio={handleEditInStudio}
            onDownloadPng={handleDownloadPng}
            onSendEmail={handleRequestSingleEmail}
            onDelete={handleDeleteCertificate}
            onGoToStudio={() => handleSelectView('studio')}
          />
        )}

        {activeView === 'format' && (
          <FormatGuideView
            currentDraft={draft}
            onUseTemplate={handleUseTemplateFromGuide}
          />
        )}
      </div>

      {/* Quiet editorial footer */}
      <footer className="no-print hidden md:block border-t border-black/[0.06] dark:border-white/[0.08] mt-16">
        <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#6E6E73] dark:text-[#8E8E93]">
          <span className="font-serif text-[16px] text-[#0D0D0D] dark:text-[#F5F5F7] tracking-[-0.02em]">
            Laurel
          </span>
          <span>Standard A4 landscape certificate studio · Saved locally in your browser</span>
        </div>
      </footer>

      {/* Fullscreen Preview Modal */}
      <PreviewModal
        draft={modalDraft}
        onClose={() => setModalDraft(null)}
        onDownloadPng={handleDownloadPng}
        onPrint={handlePrint}
      />

      {/* Single Certificate Email Confirmation Modal */}
      {pendingEmailCert && (
        <SendConfirmModal
          open
          senderEmail={gmailUser?.email ?? 'your Google account'}
          recipients={[
            {
              name: pendingEmailCert.fields.recipientName,
              email: pendingEmailCert.fields.recipientEmail,
              courseTitle: pendingEmailCert.fields.courseTitle,
            },
          ]}
          subjectPreview={interpolateEmailTemplate(
            DEFAULT_EMAIL_TEMPLATE.subject,
            pendingEmailCert.fields,
          )}
          bodyPreview={interpolateEmailTemplate(
            DEFAULT_EMAIL_TEMPLATE.body,
            pendingEmailCert.fields,
          )}
          isSending={isSendingSingle}
          error={singleEmailError}
          onCancel={() => {
            setSingleEmailError(null);
            setPendingEmailCert(null);
          }}
          onConfirm={handleConfirmSingleEmail}
        />
      )}

      {/* Dedicated Full-Bleed Landscape Print Sheet */}
      <div className="print-only-sheet hidden" aria-hidden="true">
        <CertificateCanvas draft={printDraft ?? draft} />
      </div>

      {/* Subtle inline toast feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0D0D0D] text-white dark:bg-[#F5F5F7] dark:text-[#0D0D0D] text-[13px] font-medium shadow-lg max-w-[calc(100vw-2rem)]"
        >
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
