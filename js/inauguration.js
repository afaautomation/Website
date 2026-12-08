/*
 * Job portal inauguration: a minimal ribbon-cutting screen shown over job-portal.html.
 * Clicking the ribbon (or the "Cut the ribbon" button) cuts it: the ribbon parts, the words fade,
 * and two panels slide apart to open the portal behind them.
 *
 * TO REMOVE AFTER THE LAUNCH: delete the <script src="js/inauguration.js"> line in
 * job-portal.html, then delete this file. Nothing else uses it.
 */
(function () {
  'use strict';
  if (document.getElementById('kzi')) return;

  var html = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var scissors = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>';
  var cursorSvg = "<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 24 24' fill='none' stroke-linecap='round' stroke-linejoin='round'>" +
    "<g stroke='%23fff' stroke-width='4' opacity='.9'><circle cx='6' cy='6' r='3'/><circle cx='6' cy='18' r='3'/><path d='M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12'/></g>" +
    "<g stroke='%230B1226' stroke-width='2'><circle cx='6' cy='6' r='3'/><circle cx='6' cy='18' r='3'/><path d='M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12'/></g></svg>";
  var cursor = 'url("data:image/svg+xml,' + cursorSvg.replace(/</g, '%3C').replace(/>/g, '%3E') + '") 16 16, pointer';

  var BLUE = '#2563EB';
  var INK = '#0B1226';
  // Same glowing white as the portal behind it, so the opening feels like one surface
  var stage = 'radial-gradient(ellipse 60% 50% at 50% 40%, #FFFFFF 0%, rgba(255, 255, 255, 0) 70%),' +
    'radial-gradient(ellipse 55% 45% at 0% 0%, rgba(219, 234, 254, .7), transparent 70%),' +
    'radial-gradient(ellipse 50% 45% at 100% 100%, rgba(237, 233, 254, .6), transparent 70%), #F8FAFF';

  var css = [
    'html.kzi-lock, html.kzi-lock body { overflow: hidden !important; }',
    '#kzi { position: fixed; inset: 0; z-index: 2147483000; overflow: hidden; color: ' + INK + '; font-family: inherit; background: ' + stage + '; -webkit-font-smoothing: antialiased; }',
    '#kzi * { box-sizing: border-box; }',

    /* Two plain panels carry the same backdrop; they appear once the ribbon is cut, then slide apart */
    '.kzi-door { position: absolute; top: 0; bottom: 0; width: 50%; visibility: hidden; background: ' + stage + '; background-size: 200% 100%; transition: transform .95s cubic-bezier(.76, 0, .24, 1); }',
    '.kzi-l { left: 0; background-position: 0 0; box-shadow: 1px 0 0 rgba(37, 99, 235, .35); }',
    '.kzi-r { right: 0; background-position: 100% 0; box-shadow: -1px 0 0 rgba(37, 99, 235, .35); }',
    '#kzi.kzi-open { background: transparent; }',
    '#kzi.kzi-open .kzi-door { visibility: visible; }',
    '#kzi.kzi-open .kzi-l { transform: translateX(-101%); }',
    '#kzi.kzi-open .kzi-r { transform: translateX(101%); }',

    /* Decoration: a faint dot grid, soft colour glows and thin rings, all fading out when the ribbon is cut */
    '.kzi-deco { position: absolute; inset: 0; overflow: hidden; pointer-events: none; transition: opacity .45s; }',
    '.kzi-grid { position: absolute; inset: 0; background-image: radial-gradient(rgba(37, 99, 235, .22) 1.2px, transparent 1.4px); background-size: 30px 30px; -webkit-mask-image: radial-gradient(ellipse 62% 58% at 50% 46%, #000 0%, transparent 75%); mask-image: radial-gradient(ellipse 62% 58% at 50% 46%, #000 0%, transparent 75%); }',
    '.kzi-orb { position: absolute; border-radius: 50%; filter: blur(70px); opacity: .55; animation: kzi-float 14s ease-in-out infinite alternate; }',
    '.kzi-o1 { width: 520px; height: 520px; left: -140px; top: -160px; background: #93C5FD; }',
    '.kzi-o2 { width: 560px; height: 560px; right: -170px; bottom: -190px; background: #C4B5FD; animation-delay: -5s; }',
    '.kzi-o3 { width: 380px; height: 380px; left: 56%; top: 62%; background: #BAE6FD; opacity: .4; animation-delay: -9s; }',
    '@keyframes kzi-float { from { transform: translate(0, 0); } to { transform: translate(34px, 26px); } }',
    '.kzi-ring { position: absolute; left: 50%; top: 46%; border-radius: 50%; border: 1px solid rgba(37, 99, 235, .13); transform: translate(-50%, -50%); }',
    '.kzi-r1 { width: 760px; height: 760px; } .kzi-r2 { width: 1060px; height: 1060px; border-color: rgba(79, 70, 229, .09); } .kzi-r3 { width: 1400px; height: 1400px; border-color: rgba(37, 99, 235, .06); }',
    '#kzi.kzi-cut .kzi-deco { opacity: 0; }',

    '.kzi-stage { position: relative; z-index: 2; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 28px 0; text-align: center; }',
    '.kzi-top, .kzi-bottom { display: flex; flex-direction: column; align-items: center; padding: 0 24px; opacity: 0; transform: translateY(8px); animation: kzi-in .9s cubic-bezier(.2, .7, .2, 1) forwards; transition: opacity .4s, transform .5s; }',
    '.kzi-bottom { animation-delay: .25s; }',
    '@keyframes kzi-in { to { opacity: 1; transform: none; } }',

    '.kzi-logo { height: 36px; width: auto; margin-bottom: 44px; }',
    '.kzi-eyebrow { display: inline-flex; align-items: center; gap: 10px; padding: 9px 20px 9px 16px; border-radius: 999px; font-size: 11.5px; font-weight: 700; letter-spacing: .3em; text-transform: uppercase; color: #1D4ED8; background: rgba(255, 255, 255, .7); border: 1px solid rgba(37, 99, 235, .22); box-shadow: 0 8px 24px -14px rgba(37, 99, 235, .5); }',
    '.kzi-eyebrow::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: #34D399; box-shadow: 0 0 0 4px rgba(52, 211, 153, .2); }',
    '.kzi-title { margin: 24px 0 0; max-width: 1000px; font-size: clamp(32px, 4.6vw, 72px); font-weight: 400; line-height: 1.1; letter-spacing: -.025em; text-wrap: balance; color: ' + INK + '; }',
    '.kzi-title span { display: block; background: linear-gradient(135deg, #2563EB 0%, #4F46E5 100%); -webkit-background-clip: text; background-clip: text; color: transparent; }',

    /* The ribbon: one slim band edge to edge, in two halves that part when cut */
    /* Satin ribbon: deep blue with a bright centre line, two fine white pinstripes, and a rosette with two tails */
    '.kzi-ribbon { position: relative; width: 100%; height: 96px; margin: 52px 0 36px; cursor: ' + cursor + '; -webkit-tap-highlight-color: transparent; }',
    '.kzi-half { position: absolute; top: 50%; width: 50%; height: 54px; margin-top: -27px; overflow: hidden; background: linear-gradient(180deg, #1B3A9E 0%, #2D5BE3 26%, #6D93F7 50%, #2D5BE3 74%, #1B3A9E 100%); box-shadow: 0 22px 36px -18px rgba(37, 99, 235, .6); transition: transform .8s cubic-bezier(.6, 0, .2, 1), opacity .8s; }',
    '.kzi-half::before { content: ""; position: absolute; left: 0; right: 0; top: 8px; bottom: 8px; border-top: 1px solid rgba(255, 255, 255, .6); border-bottom: 1px solid rgba(255, 255, 255, .6); }',
    '.kzi-half::after { content: ""; position: absolute; inset: 0; background: linear-gradient(100deg, transparent 38%, rgba(255, 255, 255, .5) 50%, transparent 62%); background-size: 300% 100%; background-position: 150% 0; animation: kzi-sheen 2.4s ease-out 1s 1 forwards; }',
    '@keyframes kzi-sheen { to { background-position: -50% 0; } }',
    '.kzi-hl { left: 0; }',
    '.kzi-hr { right: 0; }',
    '.kzi-tail { position: absolute; left: 50%; top: 50%; width: 26px; height: 62px; margin-left: -13px; background: linear-gradient(180deg, #2D5BE3, #1B3A9E); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%); transform-origin: 50% 0; transition: opacity .3s, transform .5s; }',
    '.kzi-t1 { transform: rotate(14deg); } .kzi-t2 { transform: rotate(-14deg); }',
    '.kzi-knot { position: absolute; left: 50%; top: 50%; width: 58px; height: 58px; margin: -29px 0 0 -29px; border-radius: 50%; background: radial-gradient(circle at 50% 38%, #8FB0FF 0%, #3C6AF0 45%, #1B3A9E 100%); box-shadow: 0 0 0 4px #fff, 0 0 0 5px rgba(37, 99, 235, .35), 0 14px 26px -8px rgba(27, 58, 158, .7); transition: opacity .3s; }',
    '.kzi-knot::after { content: ""; position: absolute; inset: 15px; border-radius: 50%; border: 1.5px solid rgba(255, 255, 255, .75); }',

    '.kzi-btn { display: inline-flex; align-items: center; gap: 12px; min-height: 60px; padding: 0 38px; border: 0; border-radius: 999px; font: inherit; font-size: 16px; font-weight: 600; color: #fff; background: linear-gradient(135deg, #2563EB 0%, #4F46E5 100%); cursor: pointer; box-shadow: 0 18px 40px -14px rgba(37, 99, 235, .75), inset 0 1px 0 rgba(255, 255, 255, .25); transition: transform .2s, box-shadow .25s; }',
    '.kzi-btn:hover { transform: translateY(-2px); box-shadow: 0 22px 44px -12px rgba(37, 99, 235, .9), inset 0 1px 0 rgba(255, 255, 255, .25); }',
    '.kzi-btn:focus-visible { outline: 2px solid ' + BLUE + '; outline-offset: 4px; }',
    '.kzi-btn svg { width: 18px; height: 18px; }',

    /* The cut: the halves slide away from the middle, the words fade, then the panels open */
    /* animation: none matters: the fade-in keeps its final frame (opacity 1) and would otherwise override the fade-out */
    '#kzi.kzi-cut .kzi-top { animation: none; opacity: 0; transform: translateY(-8px); }',
    '#kzi.kzi-cut .kzi-bottom { animation: none; opacity: 0; transform: translateY(8px); }',
    '#kzi.kzi-cut .kzi-ribbon { cursor: default; }',
    '#kzi.kzi-cut .kzi-knot, #kzi.kzi-cut .kzi-tail { opacity: 0; }',
    '#kzi.kzi-cut .kzi-half::after { animation: none; }',
    '#kzi.kzi-cut .kzi-hl { transform: translateX(-60%); opacity: 0; }',
    '#kzi.kzi-cut .kzi-hr { transform: translateX(60%); opacity: 0; }',

    '@media (max-width: 600px) {',
    '  .kzi-logo { height: 30px; margin-bottom: 32px; }',
    '  .kzi-eyebrow { font-size: 10px; letter-spacing: .22em; padding: 8px 16px 8px 13px; }',
    '  .kzi-o1, .kzi-o2 { width: 320px; height: 320px; } .kzi-r1 { width: 460px; height: 460px; } .kzi-r2 { width: 700px; height: 700px; } .kzi-r3 { display: none; }',
    '  .kzi-title { font-size: 31px; margin-top: 18px; }',
    '  .kzi-ribbon { height: 80px; margin: 40px 0 30px; } .kzi-half { height: 42px; margin-top: -21px; } .kzi-half::before { top: 6px; bottom: 6px; }',
    '  .kzi-knot { width: 48px; height: 48px; margin: -24px 0 0 -24px; } .kzi-knot::after { inset: 12px; } .kzi-tail { width: 22px; height: 50px; margin-left: -11px; }',
    '  .kzi-btn { min-height: 52px; padding: 0 28px; font-size: 15px; }',
    '}',

    /* Reduced motion: no sliding, just a quick fade */
    '@media (prefers-reduced-motion: reduce) {',
    '  #kzi *, #kzi *::after { animation: none !important; transition: none !important; }',
    '  .kzi-top, .kzi-bottom { opacity: 1; transform: none; }',
    '  #kzi.kzi-fade { opacity: 0; transition: opacity .4s !important; }',
    '}'
  ].join('\n');

  var style = document.createElement('style');
  style.id = 'kzi-style';
  style.textContent = css;
  document.head.appendChild(style);

  var el = document.createElement('div');
  el.id = 'kzi';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'kzi-title');
  el.innerHTML =
    '<div class="kzi-door kzi-l"></div><div class="kzi-door kzi-r"></div>' +
    '<div class="kzi-deco" aria-hidden="true"><i class="kzi-grid"></i><i class="kzi-ring kzi-r1"></i><i class="kzi-ring kzi-r2"></i><i class="kzi-ring kzi-r3"></i><i class="kzi-orb kzi-o1"></i><i class="kzi-orb kzi-o2"></i><i class="kzi-orb kzi-o3"></i></div>' +
    '<div class="kzi-stage">' +
      '<div class="kzi-top">' +
        '<img class="kzi-logo" src="kompetenzen%20logo-02.webp" alt="Kompetenzen Technologies" width="150" height="36" />' +
        '<span class="kzi-eyebrow">Grand Inauguration</span>' +
        '<h2 class="kzi-title" id="kzi-title">The Exclusive Platform for <span>Entry Level Jobs &amp; Internships</span></h2>' +
      '</div>' +
      '<div class="kzi-ribbon" aria-hidden="true"><span class="kzi-half kzi-hl"></span><span class="kzi-half kzi-hr"></span><span class="kzi-tail kzi-t1"></span><span class="kzi-tail kzi-t2"></span><span class="kzi-knot"></span></div>' +
      '<div class="kzi-bottom">' +
        '<button type="button" class="kzi-btn">' + scissors + 'Cut the Ribbon</button>' +
      '</div>' +
    '</div>';

  // The script sits at the top of <body>, so the screen is up before the page paints.
  (document.body || html).appendChild(el);
  html.classList.add('kzi-lock');

  var btn = el.querySelector('.kzi-btn');
  var ribbon = el.querySelector('.kzi-ribbon');
  var cut = false;

  // Keep keyboard focus on the button while the screen is up (it is the only control).
  function onKey(e) {
    if (e.key === 'Tab') { e.preventDefault(); btn.focus(); }
  }
  document.addEventListener('keydown', onKey);

  function close() {
    if (el.parentNode) el.parentNode.removeChild(el);
    html.classList.remove('kzi-lock');
    document.removeEventListener('keydown', onKey);
  }

  // Party-popper confetti: two poppers fire from the bottom corners, then a soft shower falls from the top.
  // Drawn on a canvas that outlives the launch screen, so it keeps falling over the job portal (about 5.5 s).
  function popper() {
    var cv = document.createElement('canvas');
    var W = window.innerWidth, H = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr;
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;left:0;top:0;width:' + W + 'px;height:' + H + 'px;pointer-events:none;z-index:2147483647;zoom:calc(1 / var(--fit, 1));';
    document.body.appendChild(cv);
    var g = cv.getContext('2d'); g.scale(dpr, dpr);

    // [front, back] of each paper colour: the brand blues and violets, and a little gold
    var COLORS = [['#2563EB', '#1D4ED8'], ['#3B82F6', '#1E40AF'], ['#60A5FA', '#2563EB'], ['#38BDF8', '#0284C7'],
      ['#6366F1', '#4338CA'], ['#8B5CF6', '#6D28D9'], ['#A5B4FC', '#6366F1'], ['#FBBF24', '#D97706']];
    var GOLD = ['#FCD34D', '#FBBF24', '#F59E0B'];
    var GRAVITY = 0.12, DRAG = 0.97, FADE_AT = 4600, END = 5600;   // light paper: it floats down slowly
    var P = [], small = W < 640;
    var ky = Math.sqrt(H / 900), kx = Math.min(1, Math.max(0.5, W / 1100));   // the same show on any screen
    function rnd(a, b) { return a + Math.random() * (b - a); }

    // One piece: tumbling paper (most), a curly streamer, a small dot or a twinkling gold sparkle
    function piece(x, y, vx, vy, delay) {
      var r = Math.random(), c = COLORS[(Math.random() * COLORS.length) | 0];
      var p = { x: x, y: y, vx: vx, vy: vy, delay: delay, rot: rnd(0, 6.28), vr: rnd(-0.12, 0.12),
        flip: rnd(0, 6.28), vflip: rnd(0.07, 0.2), wob: rnd(0, 6.28), vwob: rnd(0.03, 0.08), amp: rnd(0.3, 1.1),
        front: c[0], back: c[1] };
      if (r < 0.56) { p.kind = 'paper'; p.w = rnd(6, 9.5); p.h = rnd(3.5, 5); }
      else if (r < 0.76) { p.kind = 'ribbon'; p.len = rnd(15, 24); p.vr *= 0.5; }
      else if (r < 0.86) { p.kind = 'dot'; p.size = rnd(1.8, 3); }
      else { p.kind = 'star'; p.size = rnd(3.5, 5.5); p.front = GOLD[(Math.random() * GOLD.length) | 0]; }
      P.push(p);
    }
    // A popper in a bottom corner (side -1 left, 1 right), fired up and in towards the middle
    function pop(side, n, delay) {
      for (var i = 0; i < n; i++) {
        var a = rnd(10, 38) * Math.PI / 180, sp = rnd(18, 32);
        piece(side < 0 ? -6 : W + 6, H + 6, -side * Math.sin(a) * sp * kx, -Math.cos(a) * sp * ky, delay + rnd(0, 120));
      }
    }
    pop(-1, small ? 45 : 80, 0); pop(1, small ? 45 : 80, 60);
    pop(-1, small ? 20 : 35, 320); pop(1, small ? 20 : 35, 380);
    // and a soft shower from the top while the doors open
    for (var j = 0, n = small ? 26 : 70; j < n; j++) piece(rnd(0, W), rnd(-40, -10), rnd(-0.8, 0.8), rnd(0.5, 2.5), rnd(350, 1500));

    function draw(p) {
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
      if (p.kind === 'paper') {   // flips over as it falls, showing its lighter and darker side
        var s = Math.cos(p.flip);
        g.scale(1, Math.max(0.1, Math.abs(s)));
        g.fillStyle = s > 0 ? p.front : p.back;
        g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      } else if (p.kind === 'ribbon') {   // a short curly streamer that wiggles
        g.strokeStyle = p.front; g.lineWidth = 2; g.lineCap = 'round';
        g.beginPath();
        for (var u = 0; u <= p.len; u += 2) {
          var yy = Math.sin(u * 0.45 + p.flip) * 2.6;
          if (u === 0) g.moveTo(-p.len / 2, yy); else g.lineTo(u - p.len / 2, yy);
        }
        g.stroke();
      } else if (p.kind === 'dot') {
        g.fillStyle = p.front; g.beginPath(); g.arc(0, 0, p.size, 0, 6.283); g.fill();
      } else {   // a four-point gold sparkle with a soft glow
        var rr = p.size * (0.7 + 0.3 * Math.sin(p.flip * 1.5));
        g.fillStyle = p.front; g.shadowColor = 'rgba(251, 191, 36, .85)'; g.shadowBlur = 6;
        g.beginPath();
        for (var q = 0; q < 8; q++) {
          var d = q % 2 ? rr * 0.32 : rr, aa = q * Math.PI / 4;
          g.lineTo(Math.cos(aa) * d, Math.sin(aa) * d);
        }
        g.closePath(); g.fill();
      }
      g.restore();
    }

    var t0 = performance.now(), last = t0;
    (function frame(now) {
      var t = now - t0, dt = Math.min(3, (now - last) / 16.67), drag = Math.pow(DRAG, dt);   // same speed at 60 or 120 Hz
      last = now;
      g.clearRect(0, 0, W, H);
      g.globalAlpha = Math.max(0, Math.min(1, 1 - (t - FADE_AT) / (END - FADE_AT)));
      var alive = 0;
      for (var i = 0; i < P.length; i++) {
        var p = P[i];
        if (p.dead) continue;
        alive++;
        if (t < p.delay) continue;
        p.vy = (p.vy + GRAVITY * dt) * drag; p.vx *= drag;
        p.wob += p.vwob * dt;
        p.x += (p.vx + Math.sin(p.wob) * p.amp) * dt; p.y += p.vy * dt;   // a gentle side-to-side flutter
        p.rot += p.vr * dt; p.flip += p.vflip * dt;
        if (p.vy > 0 && p.y > H + 40) { p.dead = true; alive--; continue; }
        draw(p);
      }
      if (alive && t < END) requestAnimationFrame(frame);
      else if (cv.parentNode) cv.parentNode.removeChild(cv);
    })(t0);
  }

  function cutRibbon() {
    if (cut) return;
    cut = true;
    btn.setAttribute('aria-disabled', 'true');
    btn.blur();
    el.classList.add('kzi-cut');

    if (reduceMotion) {
      el.classList.add('kzi-fade');
      setTimeout(close, 450);
      return;
    }

    popper();
    setTimeout(function () { el.classList.add('kzi-open'); }, 650);
    setTimeout(close, 1700);
  }

  btn.addEventListener('click', cutRibbon);
  ribbon.addEventListener('click', cutRibbon);
})();
