import { t } from '../services';

const QUEUE_KEY = 'gezeitenreise.feedbackQueue';

interface FeedbackPayload {
  episode: string;
  rating: number;
  text: string;
  version: string;
}

/** Ist ein Repo gesetzt (VITE_FEEDBACK_REPO=owner/name), wird statt der API ein GitHub-Issue geoeffnet. */
const FEEDBACK_REPO = import.meta.env.VITE_FEEDBACK_REPO as string | undefined;

function openIssue(p: FeedbackPayload): void {
  const stars = p.rating > 0 ? `${'★'.repeat(p.rating)}${'☆'.repeat(5 - p.rating)}` : '–';
  const body = `**Episode:** ${p.episode}\n**Bewertung:** ${stars}\n**Version:** ${p.version}\n**Gerät/Browser:** ${navigator.userAgent}\n\n${p.text}`;
  const title = `Feedback ${p.episode}${p.rating ? ` (${p.rating}/5)` : ''}`;
  const url = `https://github.com/${FEEDBACK_REPO}/issues/new?labels=feedback&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
  window.open(url, '_blank', 'noopener');
}

async function send(p: FeedbackPayload): Promise<boolean> {
  if (FEEDBACK_REPO) {
    openIssue(p);
    return true;
  }
  try {
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(p),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function queue(p: FeedbackPayload): void {
  try {
    const q = JSON.parse(localStorage.getItem(QUEUE_KEY) ?? '[]') as FeedbackPayload[];
    q.push(p);
    localStorage.setItem(QUEUE_KEY, JSON.stringify(q.slice(-20)));
  } catch {
    /* ignorieren */
  }
}

/** DOM-Overlay fuer Freitext und Bewertung (Tastatureingabe geht in HTML am besten). */
export function openFeedback(episodeId: string): void {
  if (document.getElementById('gz-feedback')) return;
  const wrap = document.createElement('div');
  wrap.id = 'gz-feedback';
  wrap.style.cssText =
    'position:fixed;inset:0;background:rgba(2,20,32,.8);display:flex;align-items:center;justify-content:center;z-index:50;font-family:system-ui,sans-serif';
  const box = document.createElement('div');
  box.style.cssText =
    'background:#0b3a58;color:#fff;border-radius:16px;padding:16px 20px;width:min(440px,92vw);max-height:90dvh;overflow:auto;box-sizing:border-box;box-shadow:0 8px 40px #0008';
  let rating = 0;

  const h = document.createElement('h2');
  h.textContent = t('feedback.title');
  h.style.margin = '0 0 4px';
  const sub = document.createElement('p');
  sub.textContent = t('feedback.hint');
  sub.style.cssText = 'margin:0 0 12px;opacity:.8;font-size:14px';

  const stars = document.createElement('div');
  stars.style.cssText = 'font-size:40px;margin-bottom:8px;cursor:pointer;letter-spacing:6px';
  const starEls: HTMLSpanElement[] = [];
  for (let i = 1; i <= 5; i++) {
    const s = document.createElement('span');
    s.textContent = '☆';
    s.setAttribute('role', 'button');
    s.setAttribute('aria-label', `${i}`);
    s.onclick = () => {
      rating = i;
      starEls.forEach((el, idx) => (el.textContent = idx < rating ? '★' : '☆'));
    };
    starEls.push(s);
    stars.appendChild(s);
  }

  const ta = document.createElement('textarea');
  ta.maxLength = 1500;
  ta.rows = window.innerHeight < 500 ? 3 : 5;
  ta.placeholder = t('feedback.placeholder');
  ta.style.cssText =
    'width:100%;box-sizing:border-box;border-radius:8px;border:0;padding:8px;font:inherit;font-size:16px';

  const privacy = document.createElement('p');
  privacy.textContent = t(FEEDBACK_REPO ? 'feedback.privacyGithub' : 'feedback.privacy');
  privacy.style.cssText = 'font-size:12px;opacity:.7;margin:8px 0';

  const status = document.createElement('p');
  status.style.cssText = 'min-height:18px;margin:0 0 8px;font-size:14px';

  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end';
  const mk = (label: string, primary: boolean) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = `border:0;border-radius:10px;padding:14px 20px;min-height:48px;font-size:17px;cursor:pointer;background:${primary ? '#ff9f43' : '#ffffff22'};color:${primary ? '#10222f' : '#fff'}`;
    return b;
  };
  const cancel = mk(t('feedback.cancel'), false);
  const submit = mk(t('feedback.send'), true);
  cancel.onclick = () => wrap.remove();
  submit.onclick = async () => {
    const text = ta.value.trim();
    if (rating === 0 && text === '') {
      status.textContent = t('feedback.empty');
      return;
    }
    submit.disabled = true;
    const payload: FeedbackPayload = { episode: episodeId, rating, text, version: __APP_VERSION__ };
    const ok = await send(payload);
    if (!ok) queue(payload);
    status.textContent = ok ? t('feedback.thanks') : t('feedback.saved');
    setTimeout(() => wrap.remove(), 1400);
  };
  // Tasteneingaben im Textfeld duerfen das Spiel nicht steuern.
  wrap.addEventListener('keydown', (e) => e.stopPropagation());
  wrap.addEventListener('keyup', (e) => e.stopPropagation());

  row.append(cancel, submit);
  box.append(h, sub, stars, ta, privacy, status, row);
  wrap.appendChild(box);
  document.body.appendChild(wrap);
  ta.focus();
}
