/**
 * Datenschutzfreundliche Statistik ueber Plausible (cookielos, keine personenbezogenen Daten).
 * Ohne VITE_PLAUSIBLE_DOMAIN passiert nichts. Eigenschaften enthalten nie Freitext oder IDs von Personen.
 */
type PlausibleFn = (name: string, opts?: { props?: Record<string, string | number> }) => void;

declare global {
  interface Window {
    plausible?: PlausibleFn;
  }
}

const domain = import.meta.env.VITE_PLAUSIBLE_DOMAIN as string | undefined;

export function initAnalytics(): void {
  if (!domain || document.querySelector('script[data-plausible]')) return;
  const s = document.createElement('script');
  s.defer = true;
  s.src = 'https://plausible.io/js/script.manual.js';
  s.dataset['domain'] = domain;
  s.dataset['plausible'] = '1';
  document.head.appendChild(s);
}

export function track(name: string, props?: Record<string, string | number>): void {
  window.plausible?.(name, props ? { props } : undefined);
}
