// Hinweis auf dem Handy (Wahl «Übergabe: H1»): Das Spiel braucht Maus und Tastatur.
// Wer den QR-Code mit dem Handy scannt, sieht statt des Spiels eine Seite mit dem Link
// und Knöpfen zum Kopieren oder Teilen (z. B. an sich selbst schicken und am PC öffnen).
// Zum Testen am PC: ?handy

// Gibt true zurück, wenn der Hinweis gezeigt wird (dann startet das Spiel nicht)
export function showMobileNotice() {
  const q = new URLSearchParams(window.location.search);
  const force = import.meta.env.DEV && q.has('handy');
  // Kein Gerät mit Maus (oder Touchpad) angeschlossen = Handy oder Tablet
  const noMouse = window.matchMedia && !window.matchMedia('(any-pointer: fine)').matches;
  if (!force && !noMouse) return false;

  const link = window.location.origin + window.location.pathname;
  const style = document.createElement('style');
  style.textContent = `
    html, body { overflow: auto !important; }
    .mn { min-height: 100%; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 18px; padding: 32px 22px; text-align: center; color: #f4e9dc; font: 18px/1.5 Georgia, serif;
      background: radial-gradient(ellipse at 50% 110%, #7a2a12 0%, #2a0e0c 45%, #14100d 75%); }
    .mn h1 { margin: 0; font: 900 clamp(30px, 9vw, 46px)/1.1 "Cinzel Decorative", Georgia, serif; color: #ffd860;
      text-shadow: 0 3px 0 #5a1a0a, 0 0 22px #ff6a1a99; }
    .mn .pc { width: 120px; height: auto; }
    .mn h2 { margin: 0; font: 700 22px/1.3 Cinzel, Georgia, serif; color: #e9c25a; }
    .mn p { margin: 0; max-width: 30em; color: #e2d4c4; }
    .mn .link { background: #1f1813; border: 1px solid #6a4a30; border-radius: 12px; padding: 12px 14px; word-break: break-all;
      font: 16px/1.4 Georgia, serif; color: #fff0c8; user-select: all; }
    .mn .row { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
    .mn button { font: 700 17px Cinzel, Georgia, serif; border-radius: 12px; padding: 12px 20px; min-height: 48px; cursor: pointer;
      border: 2px solid #7a4a10; background: linear-gradient(#ffe48a, #e9a83a); color: #2a1406; }
    .mn button.alt { background: #2b1e15; color: #f4e9dc; border-color: #d8743a; }
  `;
  document.head.appendChild(style);

  const box = document.getElementById('game');
  box.innerHTML = `
    <div class="mn">
      <h1>Yanndalf's Revenge</h1>
      <svg class="pc" viewBox="0 0 120 90" aria-hidden="true">
        <rect x="14" y="6" width="92" height="60" rx="5" fill="#2b1e15" stroke="#e9c25a" stroke-width="3"/>
        <rect x="21" y="13" width="78" height="46" fill="#7a2a12"/>
        <ellipse cx="60" cy="50" rx="26" ry="4" fill="#ffb040"/>
        <path d="M44 74 H76 L80 84 H40 Z" fill="#e9c25a"/>
        <rect x="88" y="70" width="14" height="18" rx="7" fill="#f4e9dc" stroke="#e9c25a" stroke-width="2"/>
        <line x1="95" y1="70" x2="95" y2="78" stroke="#7a4a10" stroke-width="2"/>
      </svg>
      <h2>Dieses Abenteuer braucht einen Computer</h2>
      <p>Die Helden laufen mit der Maus und kämpfen mit der Tastatur. Öffne diesen Link am PC oder Laptop, am besten in Chrome oder Edge, und schalte den Ton ein.</p>
      <div class="link" id="mn-link"></div>
      <div class="row">
        <button id="mn-copy">Link kopieren</button>
        <button id="mn-share" class="alt" hidden>Teilen</button>
      </div>
    </div>`;
  document.getElementById('mn-link').textContent = link;

  const copy = document.getElementById('mn-copy');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(link);
      copy.textContent = 'Kopiert ✓';
    } catch {
      // ohne Zwischenablage: Link markieren, dann kann man ihn selbst kopieren
      const r = document.createRange();
      r.selectNodeContents(document.getElementById('mn-link'));
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
      copy.textContent = 'Link ist markiert';
    }
    setTimeout(() => (copy.textContent = 'Link kopieren'), 2500);
  });
  // Teilen (z. B. per Nachricht an sich selbst), wenn das Handy es kann
  const share = document.getElementById('mn-share');
  if (navigator.share) {
    share.hidden = false;
    share.addEventListener('click', () => navigator.share({ title: "Yanndalf's Revenge", url: link }).catch(() => {}));
  }
  if (import.meta.env.DEV) console.log('[handy] Hinweis gezeigt');
  return true;
}
