'use client';

import Script from 'next/script';
import { Suspense, useCallback, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';

interface GoogleId {
  initialize(options: { client_id: string; callback: (response: { credential: string }) => void }): void;
  renderButton(element: HTMLElement, options: Record<string, unknown>): void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleId } };
  }
}

function safeReturnTo(value: string | null): string {
  // Only allow same-site relative paths.
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/login')) return '/';
  return value;
}

function LoginCard() {
  const params = useSearchParams();
  const returnTo = safeReturnTo(params.get('returnTo'));
  const buttonRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState('');

  const start = useCallback(async () => {
    const google = window.google?.accounts?.id;
    if (!google || !buttonRef.current) return;
    try {
      const configResponse = await fetch('/api/auth/config', { cache: 'no-store' });
      const config = await configResponse.json();
      if (!configResponse.ok || !config.clientId) throw new Error(config.error || 'Google sign-in is not configured yet.');

      google.initialize({
        client_id: config.clientId,
        callback: async ({ credential }) => {
          setStatus('Signing you in…');
          try {
            const response = await fetch('/api/auth/session', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ credential }),
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Sign-in failed. Please try again.');
            window.location.replace(returnTo);
          } catch (error) {
            setStatus((error as Error).message);
          }
        },
      });
      google.renderButton(buttonRef.current, {
        theme: 'filled_black', size: 'large', shape: 'rectangular', text: 'continue_with', width: 280,
      });
    } catch (error) {
      setStatus((error as Error).message);
    }
  }, [returnTo]);

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => { void start(); }}
        onError={() => setStatus('Google sign-in did not load. Check your connection and try again.')}
      />
      <section className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-8 shadow-xl">
        <p className="text-xs font-bold tracking-[0.14em] uppercase text-blue-400">Enterprise Foundation Model</p>
        <h1 className="text-2xl font-bold text-white mt-2">Sign in with Google</h1>
        <p className="text-sm text-slate-400 mt-2">
          Use a Google account with a verified email address. Access may be limited to approved accounts.
        </p>
        <div ref={buttonRef} className="min-h-11 mt-6 mb-2" />
        <p role="status" aria-live="polite" className="min-h-6 text-sm text-red-300">{status}</p>
      </section>
    </>
  );
}

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
      <Suspense fallback={null}>
        <LoginCard />
      </Suspense>
    </main>
  );
}
