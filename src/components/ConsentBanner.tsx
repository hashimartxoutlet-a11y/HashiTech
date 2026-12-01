import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, X } from 'lucide-react';

export interface ConsentPreferences {
  responded: boolean;
  nonEssentialAllowed: boolean;
  doNotSellOrShare: boolean;
  updatedAt: string;
}

const CONSENT_STORAGE_KEY = 'hashitech_consent_v1';
const CONSENT_EVENT_NAME = 'hashitech-consent-updated';

const DEFAULT_CONSENT: ConsentPreferences = {
  responded: false,
  nonEssentialAllowed: false,
  doNotSellOrShare: false,
  updatedAt: '',
};

export function readConsentPreferences(): ConsentPreferences {
  if (typeof window === 'undefined') return DEFAULT_CONSENT;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return DEFAULT_CONSENT;
    const parsed = JSON.parse(raw) as Partial<ConsentPreferences>;
    return {
      responded: Boolean(parsed.responded),
      nonEssentialAllowed: Boolean(parsed.nonEssentialAllowed),
      doNotSellOrShare: Boolean(parsed.doNotSellOrShare),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return DEFAULT_CONSENT;
  }
}

export function writeConsentPreferences(next: ConsentPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(CONSENT_EVENT_NAME, { detail: next }));
  } catch {
    // Ignore storage quota issues in restricted environments
  }
}

export function useConsentPreferences() {
  const [consent, setConsent] = useState<ConsentPreferences>(() => readConsentPreferences());

  useEffect(() => {
    const sync = () => setConsent(readConsentPreferences());
    window.addEventListener(CONSENT_EVENT_NAME, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CONSENT_EVENT_NAME, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const updateConsent = useCallback(
    (patch: Partial<ConsentPreferences>) => {
      const updated: ConsentPreferences = {
        ...consent,
        ...patch,
        responded: true,
        updatedAt: new Date().toISOString(),
      };
      setConsent(updated);
      writeConsentPreferences(updated);
    },
    [consent]
  );

  const reopenBanner = useCallback(() => {
    const updated: ConsentPreferences = {
      ...consent,
      responded: false,
    };
    setConsent(updated);
    writeConsentPreferences(updated);
  }, [consent]);

  return { consent, updateConsent, reopenBanner };
}

export const ConsentBanner: React.FC = () => {
  const { consent, updateConsent } = useConsentPreferences();

  if (consent.responded) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-label="Cookie and privacy preferences"
      className="fixed bottom-16 md:bottom-4 right-4 left-4 md:left-auto md:max-w-md z-40 rounded-2xl border border-zinc-300 bg-white p-4 shadow-lg"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-xs font-semibold text-zinc-900">Your Privacy Choices</p>
            <p className="text-xs text-zinc-600 leading-relaxed">
              We use essential browser storage for your shopping bag and checkout preferences.
              Optional analytics or ad measurement remain disabled unless you opt in.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            updateConsent({ nonEssentialAllowed: false, doNotSellOrShare: true })
          }
          aria-label="Dismiss privacy banner with essential storage only"
          className="text-zinc-400 hover:text-zinc-700 p-1"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() =>
            updateConsent({ nonEssentialAllowed: false, doNotSellOrShare: true })
          }
          className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
        >
          Essential only
        </button>
        <button
          type="button"
          onClick={() =>
            updateConsent({ nonEssentialAllowed: true, doNotSellOrShare: false })
          }
          className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
        >
          Accept optional
        </button>
        <Link
          to="/privacy-policy#your-privacy-choices"
          className="ml-auto text-xs font-medium text-teal-800 hover:underline"
        >
          Do Not Sell or Share
        </Link>
      </div>
    </div>
  );
};
