/* Kompaz Help · website button. Add ONE line to any page of the website (before </body>):
 *   <script src="https://YOUR-KOMPAZ-HELP-ADDRESS/embed.js" defer></script>
 * Optional: data-label="Questions? Ask us" data-position="left" data-open="1" (open on load).
 * If the Kompaz Lite button is on the same page and the same side, this button sits just above it.
 * Nothing is loaded until the visitor opens the chat, so the website stays as fast as before. */
(function () {
  'use strict';
  if (window.__kzhEmbed) return; window.__kzhEmbed = true;
  var me = document.currentScript || document.querySelector('script[src*="embed.js"]');
  var base = new URL('./', me.src).href;
  var label = me.getAttribute('data-label') || 'Questions? Ask us';
  var side = me.getAttribute('data-position') === 'left' ? 'left' : 'right';
  var css = '' +
    '.kzh-btn{position:fixed;z-index:2147482990;bottom:20px;' + side + ':20px;display:flex;align-items:center;gap:8px;' +
    'padding:10px 16px 10px 12px;border:1px solid rgba(255,255,255,.25);border-radius:999px;background:#0a1520;color:#fff;' +
    'font:500 14px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 8px 26px rgba(0,0,0,.3);cursor:pointer;transition:transform .2s}' +
    '.kzh-btn:hover{transform:translateY(-2px)}.kzh-btn:focus-visible{outline:3px solid #b9d8ff;outline-offset:3px}' +
    '.kzh-q{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#eff4fa;color:#0a1520;font-weight:700;font-size:13px}' +
    '.kzh-panel{position:fixed;z-index:2147483002;bottom:20px;' + side + ':20px;width:390px;height:min(620px,calc(100vh - 40px));' +
    'border-radius:20px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.45);background:#0a1520;display:none}' +
    '.kzh-panel.open{display:block}.kzh-panel iframe{width:100%;height:100%;border:0;display:block}' +
    '.kzh-close{position:absolute;top:9px;right:10px;z-index:2;width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.14);' +
    'color:#fff;font:400 22px/34px system-ui,sans-serif;cursor:pointer}.kzh-close:focus-visible{outline:2px solid #b9d8ff}' +
    '@media (max-width:560px){.kzh-panel{inset:0;width:100%;height:100%;border-radius:0}}';
  var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
  var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'kzh-btn'; btn.setAttribute('aria-haspopup', 'dialog');
  var q = document.createElement('span'); q.className = 'kzh-q'; q.textContent = '?'; q.setAttribute('aria-hidden', 'true');
  btn.appendChild(q); btn.appendChild(document.createTextNode(label));
  var panel = document.createElement('div'); panel.className = 'kzh-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Kompetenzen help chat');
  var close = document.createElement('button'); close.type = 'button'; close.className = 'kzh-close'; close.setAttribute('aria-label', 'Close the help chat'); close.textContent = '×';
  panel.appendChild(close);
  var frame = null;
  function open() {
    if (!frame) {
      frame = document.createElement('iframe'); frame.title = 'Kompetenzen help chat'; frame.src = base + 'index.html?embed=1';
      panel.appendChild(frame);
    }
    panel.classList.add('open'); btn.style.display = 'none'; close.focus();
  }
  function shut() { panel.classList.remove('open'); btn.style.display = ''; btn.focus(); }
  btn.addEventListener('click', open); close.addEventListener('click', shut);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('open')) shut(); });
  function stack() {   // sit above the Kompaz Lite button when both are on the same side
    var other = document.querySelector('.kzl-btn');
    if (!other) return;
    var r = other.getBoundingClientRect(), same = side === 'left' ? r.left < innerWidth / 2 : r.left > innerWidth / 2;
    btn.style.bottom = same && r.height ? (innerHeight - r.top + 12) + 'px' : '';
  }
  function mount() {
    document.body.appendChild(btn); document.body.appendChild(panel);
    stack(); setTimeout(stack, 800); addEventListener('resize', stack);
    if (me.getAttribute('data-open') === '1') open();
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
