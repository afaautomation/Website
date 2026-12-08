/* Kompaz Help · chat icon and popup for the whole website.
 *
 * KOMPAZ, the Kompetenzen pixel lion, sits in his glass window at the bottom right of the page (a round chat icon until he
 * has loaded, or if he can't). Clicking him opens the help chat (chatbot/index.html) in a popup on the same side, and he
 * moves into the chat's header. His player (chatbot/kompaz/, ~230 KB) loads after the page; the chat itself is only
 * downloaded when it is first opened.
 *
 * To show it on a page, load this one file (it works out where the rest of the chatbot folder is on its own):
 *   <script src="chatbot/launcher.js" defer></script>
 *
 * Optional attributes on that script tag:
 *   data-open="1"        open the chat as soon as the page loads
 *   data-greeting="..."  the line under "Hi there!" in the speech bubble beside KOMPAZ ("" turns the bubble off).
 *                        The bubble starts after his first high five and comes and goes (about 3 s on screen, then
 *                        5 to 10 s away) until the visitor closes it (x) or opens the chat; after that it stays away
 *                        for the rest of the visit (that browser tab). Timings: TIP_ON, TIP_GAP_MIN, TIP_GAP_MAX.
 *
 * This file only adds its own elements (everything is prefixed kzh-); it never touches the page's own markup or styles. */
(function () {
  'use strict';
  if (window.__kzhLauncher || window.top !== window) return;   // once per page, and never inside the chat's own frame
  window.__kzhLauncher = true;

  var me = document.currentScript || document.querySelector('script[src*="launcher.js"]');
  var base = me && me.src ? new URL('./', me.src).href : '/chatbot/';
  var greeting = me && me.hasAttribute('data-greeting') ? me.getAttribute('data-greeting') : 'Any doubts? I’m here to help.';
  var TEASER_KEY = 'kzh-hello-closed';   // set when the bubble is closed or the chat opened (sessionStorage)

  var css = [
    /* The pages scale themselves to the window ("desktop fit" zoom); this cancels it so the chat is always full size */
    '#kzh-root { zoom: calc(1 / var(--fit, 1)); }',
    '#kzh-root, #kzh-root * { box-sizing: border-box; }',

    /* The icon */
    '.kzh-fab { position: fixed; z-index: 2147482000; right: 22px; bottom: 22px; width: 62px; height: 62px; padding: 0; border: 0; border-radius: 50%; cursor: pointer; color: #fff;' +
      ' background: linear-gradient(135deg, #2563EB 0%, #4F46E5 100%); box-shadow: 0 16px 34px -10px rgba(37, 99, 235, .8), inset 0 1px 0 rgba(255, 255, 255, .3);' +
      ' display: grid; place-items: center; -webkit-tap-highlight-color: transparent; transition: transform .25s cubic-bezier(.2, .8, .2, 1), box-shadow .25s; animation: kzh-ring 2.6s ease-out 1.2s 3; }',
    '.kzh-fab:hover { transform: translateY(-3px) scale(1.04); box-shadow: 0 20px 40px -10px rgba(37, 99, 235, .9), inset 0 1px 0 rgba(255, 255, 255, .3); }',
    '.kzh-fab:focus-visible { outline: 3px solid #93C5FD; outline-offset: 4px; }',
    '.kzh-fab svg { position: absolute; width: 28px; height: 28px; transition: transform .35s cubic-bezier(.2, .8, .2, 1), opacity .25s; }',
    '.kzh-fab .kzh-x { opacity: 0; transform: rotate(-80deg) scale(.5); }',
    '.kzh-fab.open .kzh-chat { opacity: 0; transform: rotate(80deg) scale(.5); }',
    '.kzh-fab.open .kzh-x { opacity: 1; transform: none; }',
    '.kzh-dot { position: absolute; top: 3px; right: 3px; width: 13px; height: 13px; border-radius: 50%; background: #34D399; border: 2px solid #fff; transition: opacity .2s; }',
    '.kzh-fab.open .kzh-dot, .kzh-fab.seen .kzh-dot { opacity: 0; }',
    '@keyframes kzh-ring { 0% { box-shadow: 0 16px 34px -10px rgba(37, 99, 235, .8), 0 0 0 0 rgba(37, 99, 235, .45); } 70%, 100% { box-shadow: 0 16px 34px -10px rgba(37, 99, 235, .8), 0 0 0 18px rgba(37, 99, 235, 0); } }',

    /* The greeting bubble above the icon */
    '.kzh-tip { position: fixed; z-index: 2147482000; right: 22px; bottom: 96px; max-width: 250px; padding: 13px 38px 13px 16px; border-radius: 18px 18px 4px 18px; background: #fff; color: #0B1226;' +
      ' font: 500 14px/1.45 "Google Sans", "Product Sans", Inter, system-ui, -apple-system, "Segoe UI", sans-serif; box-shadow: 0 18px 40px -16px rgba(15, 23, 42, .45), 0 0 0 1px rgba(15, 23, 42, .06);' +
      ' opacity: 0; transform: translateY(8px); visibility: hidden; transition: opacity .35s, transform .35s, visibility .35s; cursor: pointer; }',
    '.kzh-tip.show { opacity: 1; transform: none; visibility: visible; }',
    '.kzh-tip-x { position: absolute; top: 7px; right: 8px; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: #64748B; font: 400 18px/24px system-ui, sans-serif; cursor: pointer; }',
    '.kzh-tip-x:hover { background: #F1F5F9; color: #0B1226; }',
    '.kzh-tip-hi { display: block; margin-bottom: 2px; font-weight: 700; font-size: 15px; }',

    /* The popup, docked above the icon on the same side */
    '.kzh-panel { position: fixed; z-index: 2147482001; right: 22px; bottom: 96px; width: 400px; height: min(660px, calc(100vh - 124px)); border-radius: 22px; overflow: hidden; background: #fff;' +
      ' box-shadow: 0 30px 80px -20px rgba(11, 18, 38, .6), 0 0 0 1px rgba(15, 23, 42, .1); transform-origin: 100% 100%;' +
      ' opacity: 0; transform: translateY(14px) scale(.94); visibility: hidden; pointer-events: none; transition: opacity .25s ease, transform .3s cubic-bezier(.2, .8, .2, 1), visibility .3s; }',
    '.kzh-panel.open { opacity: 1; transform: none; visibility: visible; pointer-events: auto; }',
    '.kzh-panel iframe { display: block; width: 100%; height: 100%; border: 0; background: #fff; }',
    '.kzh-close { position: absolute; top: 10px; right: 10px; z-index: 2; width: 34px; height: 34px; padding: 0; border: 0; border-radius: 50%; background: rgba(15, 23, 42, .07); color: #0B1226; font: 400 22px/34px system-ui, sans-serif; cursor: pointer; transition: background .2s; }',
    '.kzh-close:hover { background: rgba(15, 23, 42, .14); }',
    '.kzh-close:focus-visible { outline: 2px solid #2563EB; }',

    /* Phones: the popup takes the whole screen and the icon steps aside while it is open */
    '@media (max-width: 560px) {',
    '  .kzh-fab { right: 16px; bottom: 16px; width: 58px; height: 58px; }',
    '  .kzh-fab.open { opacity: 0; pointer-events: none; }',
    '  .kzh-tip { right: 16px; bottom: 86px; max-width: calc(100vw - 32px - 40px); }',
    '  .kzh-panel { inset: 0; right: 0; bottom: 0; width: 100%; height: 100%; border-radius: 0; transform-origin: 50% 100%; }',
    '}',
    /* KOMPAZ, the pixel lion in his glass window, takes the round icon's place once he has loaded
       (the round icon stays if he can't load). While the chat is open he is inside it, so the corner is empty. */
    '.kzh-fab:not(.kzh-lion) .kzh-mascot { position: absolute; visibility: hidden; pointer-events: none; }',
    '.kzh-fab.kzh-lion { width: 124px; height: 100px; border-radius: 22px; background: none; box-shadow: none; animation: none; }',
    '.kzh-fab.kzh-lion:hover { transform: translateY(-3px); box-shadow: none; }',
    '.kzh-fab.kzh-lion > svg { display: none; }',
    '.kzh-fab.kzh-lion .kzh-dot { top: 26px; right: 22px; z-index: 1; }',
    /* just the lion: no glass box behind him; his body fades out at the bottom, and a soft shadow lifts him off the page */
    '.kzh-fab .kzw-glass, .kzh-fab .kzw-lip { display: none; }',
    '.kzh-fab .kzw canvas { filter: drop-shadow(0 6px 8px rgba(10, 22, 40, .28)); -webkit-mask-image: linear-gradient(180deg, #000 78%, transparent 100%); mask-image: linear-gradient(180deg, #000 78%, transparent 100%); }',
    '.kzh-fab.kzh-lion.open { opacity: 0; pointer-events: none; transition: opacity .2s ease .7s; }',
    /* with him there, the greeting is his speech bubble: it pops out to his left (he faces left), its tail pointing at him */
    '#kzh-root.lion .kzh-tip { right: 130px; bottom: 56px; max-width: 264px; color: #334155; text-wrap: pretty; border-radius: 18px 18px 6px 18px; transform-origin: 100% 85%;' +
      ' transform: translateX(12px) scale(.8); transition: opacity .25s, transform .5s cubic-bezier(.34, 1.56, .64, 1), visibility .3s; }',
    '#kzh-root.lion .kzh-tip.show { transform: none; }',
    '#kzh-root.lion .kzh-tip .kzh-tip-hi { color: #0B1226; }',
    '#kzh-root.lion .kzh-tip::after { content: ""; position: absolute; right: -6px; bottom: 16px; width: 13px; height: 13px; background: #fff; border-radius: 0 3px 0 0;' +
      ' transform: rotate(45deg); box-shadow: 1px -1px 0 rgba(15, 23, 42, .06); }',
    '#kzh-root.lion .kzh-panel { bottom: 22px; height: min(680px, calc(100vh - 44px)); }',
    '@media (max-width: 560px) {',
    '  .kzh-fab.kzh-lion { right: 10px; bottom: 12px; width: 124px; height: 100px; }',
    '  #kzh-root.lion .kzh-tip { right: 116px; bottom: 46px; max-width: min(264px, calc(100vw - 116px - 12px)); }',
    '  #kzh-root.lion .kzh-panel { bottom: 0; height: 100%; }',
    '}',
    '@media print { #kzh-root { display: none !important; } }',
    '@media (prefers-reduced-motion: reduce) { .kzh-fab, .kzh-fab svg, .kzh-tip, .kzh-panel { transition: none !important; animation: none !important; } }'
  ].join('\n');

  var chatSvg = '<svg class="kzh-chat" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M21 11.5a8.4 8.4 0 0 1-8.9 8.4 9.6 9.6 0 0 1-3.2-.6L3.5 21l1.6-4.6A8.2 8.2 0 0 1 3.6 11.5 8.5 8.5 0 0 1 12.2 3.1 8.4 8.4 0 0 1 21 11.5z"/>' +
    '<circle cx="8.6" cy="11.6" r=".9" fill="currentColor" stroke="none"/><circle cx="12.3" cy="11.6" r=".9" fill="currentColor" stroke="none"/><circle cx="16" cy="11.6" r=".9" fill="currentColor" stroke="none"/></svg>';
  var xSvg = '<svg class="kzh-x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  var root, fab, panel, tip, frame = null, isOpen = false;

  function build() {
    var style = document.createElement('style');
    style.id = 'kzh-style';
    style.textContent = css;
    document.head.appendChild(style);

    root = document.createElement('div');
    root.id = 'kzh-root';

    panel = document.createElement('div');
    panel.className = 'kzh-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Kompetenzen help chat');
    panel.setAttribute('aria-hidden', 'true');
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'kzh-close';
    close.setAttribute('aria-label', 'Close the help chat');
    close.textContent = '×';
    close.addEventListener('click', shut);
    panel.appendChild(close);

    fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'kzh-fab';
    fab.setAttribute('aria-label', 'Open the help chat');
    fab.setAttribute('aria-expanded', 'false');
    fab.innerHTML = chatSvg + xSvg + '<span class="kzh-mascot" aria-hidden="true" role="presentation"></span><span class="kzh-dot" aria-hidden="true"></span>';
    fab.addEventListener('click', function () { isOpen ? shut() : open(); });
    fab.addEventListener('mouseenter', function () { gesture('wave', 4000); });

    root.appendChild(panel);
    root.appendChild(fab);

    if (greeting && !seen()) {
      tip = document.createElement('div');
      tip.className = 'kzh-tip';
      tip.setAttribute('role', 'status');
      var hi = document.createElement('strong');
      hi.className = 'kzh-tip-hi';
      hi.textContent = 'Hi there! 👋';
      tip.appendChild(hi);
      tip.appendChild(document.createTextNode(greeting));
      var x = document.createElement('button');
      x.type = 'button';
      x.className = 'kzh-tip-x';
      x.setAttribute('aria-label', 'Dismiss');
      x.textContent = '×';
      x.addEventListener('click', function (e) { e.stopPropagation(); hideTip(); });
      tip.appendChild(x);
      tip.addEventListener('click', open);
      tip.addEventListener('mouseenter', function () { tipHover = true; });
      tip.addEventListener('mouseleave', function () { tipHover = false; });
      root.appendChild(tip);
      // normally it pops up right after his first high five (see loadLion); this is for when he is slow to load or can't
      setTimeout(function () { if (!lion) showTip(); }, 9000);
    }

    document.body.appendChild(root);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen) shut(); });
    if (me && me.getAttribute('data-open') === '1') open();
    loadLion();
  }

  // ---------------------------------------------------------------- KOMPAZ in the corner
  // The player (chatbot/kompaz/, about 230 KB with the sprite sheet) loads after the page itself.
  var lion = null, lionShown = false, lionQueue = Promise.resolve(), lastGesture = 0, idleGestures = 0;
  function loadLion() {
    var go = function () {
      var s = document.createElement('script');
      s.src = base + 'kompaz/kompaz-window.js';
      s.onerror = function () { showTip(); };
      s.onload = function () {
        if (!window.KompazWindow) { showTip(); return; }
        window.KompazWindow.mount(fab.querySelector('.kzh-mascot'), { scale: 1, facing: 'left', name: false, open: false, base: base + 'kompaz/' })
          .then(function (k) {
            lion = k;
            fab.classList.add('kzh-lion');
            root.classList.add('lion');
            if (isOpen) return;
            // first appearance: the glass jelly-opens, he pops in, gives a high five and says hello in his speech bubble
            lionShown = true;
            lionQueue = lionQueue.then(function () { return k.open({ wave: false }); })
              .then(function () { if (!isOpen) return k.play('highFive'); }).catch(function () { })
              .then(showTip);
            setTimeout(idleLoop, 16000);
          }).catch(function () { showTip(); /* the round icon stays */ });
      };
      document.head.appendChild(s);
    };
    if (document.readyState === 'complete') setTimeout(go, 300);
    else window.addEventListener('load', function () { setTimeout(go, 300); });
  }
  /** Open / close his window to match the chat: he leaves the corner while the chat is open. */
  function syncLion() {
    if (!lion) return;
    lionQueue = lionQueue.then(function () {
      var want = !isOpen;
      if (want === lionShown) return;
      lionShown = want;
      return want ? lion.open() : lion.close();
    }).catch(function () { });
  }
  /** A gesture now and then, never more often than `gap` ms. */
  function gesture(name, gap) {
    var now = Date.now();
    if (!lion || !lionShown || isOpen || now - lastGesture < (gap || 0)) return;
    lastGesture = now;
    lion.play(name).catch(function () { });
  }
  function idleLoop() {   // a few friendly moves while the visitor reads the page, then he rests
    if (idleGestures >= 4) return;
    if (!document.hidden && !isOpen) { idleGestures++; gesture(['wave', 'highFive', 'thumbsUp', 'lookAround'][idleGestures % 4], 8000); }
    setTimeout(idleLoop, 20000 + Math.random() * 10000);
  }

  function seen() { try { return sessionStorage.getItem(TEASER_KEY) === '1'; } catch (e) { return false; } }
  function markSeen() { try { sessionStorage.setItem(TEASER_KEY, '1'); } catch (e) { /* private mode: fine */ } }
  /** The greeting comes and goes: about 3 seconds on screen, then away for 5 to 10 seconds, and again, until the
      visitor closes it (x) or opens the chat; then it stays away for the rest of the visit. It starts after his
      first high five, stays put while the pointer is on it, and waits while the tab is in the background. */
  var TIP_ON = 3000, TIP_GAP_MIN = 5000, TIP_GAP_MAX = 10000;
  var tipStarted = false, tipStopped = false, tipTimer = 0, tipHover = false;
  function showTip() {   // the first time
    if (tipStarted || !tip) return;
    tipStarted = true;
    tipCycle();
  }
  function tipCycle() {
    clearTimeout(tipTimer);
    if (tipStopped || !tip) return;
    if (isOpen || document.hidden) { tipTimer = setTimeout(tipCycle, TIP_GAP_MIN); return; }
    tip.classList.add('show');
    if (lion && lionShown) lion.say('Hi there! ' + greeting).catch(function () { });   // he "says" it
    tipTimer = setTimeout(tipAway, TIP_ON);
  }
  function tipAway() {
    clearTimeout(tipTimer);
    if (tipStopped || !tip) return;
    if (tipHover) { tipTimer = setTimeout(tipAway, 1000); return; }
    tip.classList.remove('show');
    tipTimer = setTimeout(tipCycle, TIP_GAP_MIN + Math.random() * (TIP_GAP_MAX - TIP_GAP_MIN));
  }
  function hideTip() {   // closed, or the chat was opened: not again this visit
    tipStopped = true;
    clearTimeout(tipTimer);
    if (tip) tip.classList.remove('show');
    markSeen();
  }

  function open() {
    if (isOpen) return;
    if (!frame) {   // the chat itself is only fetched the first time it is opened
      frame = document.createElement('iframe');
      frame.title = 'Kompetenzen help chat';
      frame.src = base + 'index.html?embed=1';
      panel.appendChild(frame);
    } else {
      // opened again: KOMPAZ inside the chat waves hello
      try { frame.contentWindow.postMessage({ kzh: 'open' }, new URL(base).origin); } catch (e) { }
    }
    isOpen = true;
    syncLion();
    hideTip();
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    fab.classList.add('open');
    fab.classList.add('seen');
    fab.setAttribute('aria-expanded', 'true');
    fab.setAttribute('aria-label', 'Close the help chat');
  }

  function shut() {
    if (!isOpen) return;
    isOpen = false;
    syncLion();
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    fab.classList.remove('open');
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-label', 'Open the help chat');
    fab.focus({ preventScroll: true });
  }

  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
})();
