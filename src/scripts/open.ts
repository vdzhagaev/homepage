// The "open" command: hovering a case tile/row types `$ open <slug>`; clicking prints a short
// CLI fetch inside the tile (resolve -> progress bar -> render) and then swaps the page with the
// ClientRouter. The progress bar follows the real fetch of the target page; the sequence is
// padded to OPEN_MIN_MS so it can be read, but never on top of a slow load.
// No interception for modifier/middle clicks, reduced motion or back/forward.
import { navigate } from 'astro:transitions/client';

/** Minimum time from click to page swap, ms. Tune here. */
export const OPEN_MIN_MS = 550;

const TYPE_MS = 250;
const CELLS = 20;

const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const termOf = (a: HTMLElement) => a.querySelector<HTMLElement>('[data-term]');
const restOf = (t: HTMLElement) => t.dataset.rest ?? '';

let typing: { a: HTMLElement; timer: number } | undefined;
let loading: { a: HTMLElement; abort: AbortController; timers: number[] } | undefined;

function line0(t: HTMLElement): HTMLElement {
  let l = t.querySelector<HTMLElement>('.t0');
  if (!l) {
    l = document.createElement('span');
    l.className = 't0';
    t.prepend(l);
  }
  return l;
}

function typeIn(a: HTMLElement) {
  const t = termOf(a);
  if (!t || loading?.a === a) return;
  if (typing?.a === a) return;
  stopTyping();
  const text = `$ open ${a.dataset.open}`;
  const l = line0(t);
  t.classList.add('typing');
  if (reduce()) {
    l.textContent = text;
    return;
  }
  let n = 2;
  const perTick = Math.max(1, Math.ceil(text.length / (TYPE_MS / 16)));
  l.textContent = text.slice(0, n);
  const timer = window.setInterval(() => {
    n = Math.min(text.length, n + perTick);
    l.textContent = text.slice(0, n);
    if (n >= text.length) window.clearInterval(timer);
  }, 16);
  typing = { a, timer };
}

function stopTyping() {
  if (!typing) return;
  window.clearInterval(typing.timer);
  const t = termOf(typing.a);
  if (t && loading?.a !== typing.a) {
    line0(t).textContent = restOf(t);
    t.classList.remove('typing');
  }
  typing = undefined;
}

const bar = (p: number) => {
  const full = Math.round(p * CELLS);
  return `[${'#'.repeat(full)}${'·'.repeat(CELLS - full)}] ${String(Math.round(p * 100)).padStart(3, ' ')}%`;
};

function addLine(t: HTMLElement, text: string): HTMLElement {
  const box = t.querySelector<HTMLElement>('.tlines') ?? t.appendChild(Object.assign(document.createElement('span'), { className: 'tlines' }));
  const l = document.createElement('span');
  l.className = 'tl';
  l.textContent = text;
  box.append(l);
  return l;
}

function cancel() {
  if (!loading) return;
  const { a, abort, timers } = loading;
  abort.abort();
  for (const id of timers) window.clearTimeout(id);
  loading = undefined;
  a.removeAttribute('data-loading');
  a.removeAttribute('aria-busy');
  const t = termOf(a);
  t?.querySelector('.tlines')?.remove();
  if (t) {
    line0(t).textContent = restOf(t);
    t.classList.remove('typing');
  }
}

async function open(a: HTMLAnchorElement) {
  const t = termOf(a);
  if (!t) return;
  const slug = a.dataset.open!;
  const href = a.href;
  const start = performance.now();
  const abort = new AbortController();
  const timers: number[] = [];
  loading = { a, abort, timers };
  const mine = () => loading?.a === a && !abort.signal.aborted;
  const at = (ms: number, fn: () => void) => new Promise<void>((res) => timers.push(window.setTimeout(() => (fn(), res()), ms)));

  stopTyping();
  a.setAttribute('data-loading', '');
  a.setAttribute('aria-busy', 'true');
  t.classList.add('typing');
  line0(t).textContent = `$ open ${slug}`;
  t.querySelector('.tlines')?.remove();

  // 1. resolve: "ok" when the response headers arrive (fetch resolves), not before ~90 ms.
  const l1 = addLine(t, `resolving ${slug}... `);
  let real = 0;
  let total = 0;
  let loaded = 0;
  let failed = false;
  let gotHeaders = false;
  const body = (async () => {
    try {
      const res = await fetch(href, { signal: abort.signal });
      gotHeaders = true;
      if (!res.ok || !res.body) throw new Error(String(res.status));
      total = Number(res.headers.get('content-length')) || 0;
      const reader = res.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        loaded += value.length;
        real = total ? Math.min(0.99, loaded / total) : Math.min(0.9, real + 0.2);
      }
      real = 1;
    } catch {
      if (!abort.signal.aborted) failed = true;
      real = 1;
    }
  })();
  const headers = new Promise<void>((res) => {
    const check = () => (gotHeaders || real >= 1 || failed ? res() : timers.push(window.setTimeout(check, 16)));
    check();
  });
  await Promise.all([headers, at(90, () => {})]);
  if (!mine()) return;
  l1.append(Object.assign(document.createElement('span'), { className: 'ok', textContent: failed ? 'retry' : 'ok' }));

  // 2. progress: follows the real download, but never faster than the padded clock.
  const kind = a.dataset.kind === 'project' ? 'project' : 'case';
  const l2 = addLine(t, `fetching ${kind}  ${bar(0)}`);
  await new Promise<void>((res) => {
    const tick = () => {
      if (!mine()) return res();
      const clock = Math.min(1, (performance.now() - start) / (OPEN_MIN_MS * 0.7));
      const shown = Math.min(real, clock);
      l2.textContent = `fetching ${kind}  ${bar(shown)}`;
      if (shown >= 1) return res();
      timers.push(window.setTimeout(tick, 40));
    };
    tick();
  });
  await body;
  if (!mine()) return;

  // 3. render summary from the link's own data; "done" turns gold right before the swap.
  const nodes = Number(a.dataset.nodes ?? 0);
  const dead = Number(a.dataset.dead ?? 0);
  const what =
    kind === 'project'
      ? `${nodes} case${nodes === 1 ? '' : 's'}`
      : `${nodes} decision nodes, ${dead} rejected branch${dead === 1 ? '' : 'es'}`;
  const l3 = addLine(t, `rendering ${what}... `);
  const wait = Math.max(0, OPEN_MIN_MS - (performance.now() - start) - 70);
  await at(wait, () => {});
  if (!mine()) return;
  l3.append(Object.assign(document.createElement('span'), { className: 'done', textContent: 'done' }));
  await at(70, () => {});
  if (!mine()) return;
  loading = undefined;
  if (failed) location.href = href;
  else navigate(href, { sourceElement: a });
}

function onClick(ev: MouseEvent) {
  const a = (ev.target as Element | null)?.closest?.<HTMLAnchorElement>('a[data-open]');
  if (!a) return;
  if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
  if (loading) {
    // Second press while loading: never a second navigation.
    ev.preventDefault();
    ev.stopPropagation();
    return;
  }
  if (reduce() || !termOf(a)) return; // plain ClientRouter navigation
  ev.preventDefault();
  ev.stopPropagation();
  void open(a);
}

document.addEventListener('click', onClick, true);
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') cancel();
});
document.addEventListener('pointerover', (ev) => {
  const a = (ev.target as Element | null)?.closest?.<HTMLElement>('a[data-open]');
  if (a) typeIn(a);
});
document.addEventListener('pointerout', (ev) => {
  const a = (ev.target as Element | null)?.closest?.<HTMLElement>('a[data-open]');
  if (a && !a.contains(ev.relatedTarget as Node | null) && typing?.a === a) stopTyping();
});
document.addEventListener('focusin', (ev) => {
  const a = (ev.target as Element | null)?.closest?.<HTMLElement>('a[data-open]');
  if (a && a.matches(':focus-visible')) typeIn(a);
});
document.addEventListener('focusout', (ev) => {
  const a = (ev.target as Element | null)?.closest?.<HTMLElement>('a[data-open]');
  if (a && typing?.a === a) stopTyping();
});
// A swap (or back/forward) ends whatever was loading on the old page.
document.addEventListener('astro:before-preparation', () => {
  typing = undefined;
});
document.addEventListener('astro:after-swap', () => {
  loading = undefined;
  typing = undefined;
});

// Arrival: the new page's blocks print top-down like terminal output (CSS, see global.css).
document.addEventListener('astro:after-swap', () => {
  if (reduce()) return;
  const root = document.documentElement;
  root.classList.add('arrive');
  window.setTimeout(() => root.classList.remove('arrive'), 400);
});
