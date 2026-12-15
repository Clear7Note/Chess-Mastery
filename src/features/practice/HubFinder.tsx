import { useEffect, useRef, useState } from 'react';

/**
 * A search box and a row of section links for the practice page, which has about twenty sections and more than a hundred
 * drills. It works on the page as rendered: every `.tile` is a drill, every `h2` starts a section, so a new section or
 * drill added to the page is found without registering it anywhere. Hiding is done with a `data-drill-hidden` attribute
 * (see app.css), which React leaves alone.
 */
export function HubFinder() {
  const ref = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState('');
  const [sections, setSections] = useState<string[]>([]);
  const [shown, setShown] = useState<number | null>(null);

  useEffect(() => {
    const root = ref.current?.closest('.page');
    if (!root) return;
    const heads = [...root.querySelectorAll<HTMLElement>(':scope > h2')];
    const names = heads.map((h) => h.textContent ?? '');
    if (names.join('|') !== sections.join('|')) setSections(names);
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const hit = (text: string) => words.every((w) => text.includes(w));
    let count = 0;
    const tilesOf = (el: Element) => [...el.querySelectorAll<HTMLElement>('.tile')];
    // the modes between this box and the first heading belong to no section
    for (let el = ref.current?.nextElementSibling; el && el.tagName !== 'H2'; el = el.nextElementSibling) {
      let any = 0;
      for (const t of tilesOf(el)) { const ok = !words.length || hit((t.textContent ?? '').toLowerCase()); t.toggleAttribute('data-drill-hidden', !ok); if (ok) any++; }
      el.toggleAttribute('data-drill-hidden', words.length > 0 && any === 0);
      for (const k of el.querySelectorAll('.kpi')) k.toggleAttribute('data-drill-hidden', words.length > 0);
      count += any;
    }
    for (const h of heads) {
      const members: HTMLElement[] = [h];
      for (let el = h.nextElementSibling; el && el.tagName !== 'H2' && !el.classList.contains('note'); el = el.nextElementSibling) members.push(el as HTMLElement);
      const whole = words.length > 0 && hit((h.textContent ?? '').toLowerCase());
      let any = 0;
      for (const m of members) for (const t of tilesOf(m)) {
        const ok = !words.length || whole || hit((t.textContent ?? '').toLowerCase());
        t.toggleAttribute('data-drill-hidden', !ok);
        if (ok) any++;
      }
      for (const m of members) m.toggleAttribute('data-drill-hidden', words.length > 0 && any === 0);
      count += any;
    }
    setShown(words.length ? count : null);
  });

  const jump = (name: string) => {
    const root = ref.current?.closest('.page');
    const h = root && [...root.querySelectorAll<HTMLElement>(':scope > h2')].find((x) => x.textContent === name);
    if (!h) return;
    h.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true });
  };

  return (
    <div className="hub-finder" ref={ref} data-testid="hub-finder">
      <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
        <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a drill: fork, rook ending, sacrifice…" aria-label="Find a drill" data-testid="drill-find" style={{ flex: '1 1 260px', maxWidth: 420 }} />
        {q && <button className="btn sm ghost" onClick={() => setQ('')} data-testid="drill-find-clear">Clear</button>}
        <span className="small muted" role="status" data-testid="drill-find-count">{shown === null ? '' : shown === 0 ? 'No drill matches. Try one word, such as “pin” or “endgame”.' : `${shown} drill${shown === 1 ? '' : 's'} match${shown === 1 ? 'es' : ''}`}</span>
      </div>
      {!q && sections.length > 1 && (
        <nav className="hub-jump" aria-label="Sections of this page" data-testid="hub-jump">
          {sections.map((name) => <button key={name} className="chip" onClick={() => jump(name)}>{name}</button>)}
        </nav>
      )}
    </div>
  );
}
