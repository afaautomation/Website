/* CHRISTMAS (seasonal): snow, a fir garland, trees with gifts, and Santa caps on the title and the chat lion.
 *
 * Load it right after the page's .hero section:
 *   <script src="js/christmas.js" data-layout="home"></script>   index.html
 *   <script src="js/christmas.js" data-layout="jobs"></script>   job-portal.html
 * To take the decorations down, delete that line from the page. Everything it adds is prefixed xm-. */
(function () {
  'use strict';
  var me = document.currentScript, hero = document.querySelector('.hero');
  if (!hero || document.querySelector('.xm-deco')) return;
  var home = !!me && me.getAttribute('data-layout') === 'home';

  var style = document.createElement('style');
  style.textContent = `
    .xm-snow { position: fixed; top: 0; left: 0; z-index: 0; pointer-events: none; width: calc(100vw / var(--fit, 1)); height: calc(100vh / var(--fit, 1)); }
    .xm-deco { position: absolute; inset: 0; z-index: 0; overflow: hidden; pointer-events: none; }
    .xm-garland { position: absolute; top: 0; left: 0; width: 100%; height: 300px; }
    .xm-garland canvas, .xm-garland svg { position: absolute; inset: 0; width: 100%; height: 100%; }
    .xm-garland .b { animation: xm-glow 3s ease-in-out infinite; }
    .xm-garland .b:nth-of-type(3n) { animation-delay: -1s; }
    .xm-garland .b:nth-of-type(3n+1) { animation-delay: -2s; }
    @keyframes xm-glow { 50% { opacity: .5; } }
    /* Snowy ground with the trees and gifts, along the bottom of the first screen */
    .xm-ground { position: absolute; left: 0; bottom: 0; width: 100%; height: 150px; }
    .xm-tree { position: absolute; bottom: 34px; left: calc(2.5vw / var(--fit, 1)); width: calc(17vw / var(--fit, 1)); aspect-ratio: 360 / 500; }
    .xm-tree.r { left: auto; right: calc(10vw / var(--fit, 1)); bottom: 52px; width: calc(10.5vw / var(--fit, 1)); }
    .xm-tree canvas, .xm-tree svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    .xm-tree .b { animation: xm-glow 2.4s ease-in-out infinite; }
    .xm-tree .b:nth-of-type(3n) { animation-delay: -.8s; }
    .xm-tree .b:nth-of-type(3n+1) { animation-delay: -1.6s; }
    .xm-gifts { position: absolute; bottom: 22px; left: calc(14.5vw / var(--fit, 1)); width: calc(8.5vw / var(--fit, 1)); aspect-ratio: 170 / 100; }
    /* Santa caps */
    .xm-jobs h1 { position: relative; }
    .xm-cap { position: absolute; left: -.25em; top: -.275em; width: .82em; height: .6em; transform: rotate(-20deg); pointer-events: none; overflow: visible; }
    .kzh-fab.kzh-lion > svg.xm-lion-cap { display: block; position: absolute; z-index: 1; left: 50%; top: 0; width: 80px; height: 52px; margin-left: -41px; pointer-events: none; visibility: hidden; overflow: visible; transition: none; }
    .kzh-fab.open .xm-lion-cap { visibility: hidden !important; }
    @media (max-width: 960px) {
      .xm-jobs { padding-bottom: 230px; }
      .xm-tree { left: 5vw; width: 140px; bottom: 24px; }
      .xm-tree.r { right: 21vw; width: 100px; bottom: 36px; }
      .xm-gifts { left: calc(5vw + 118px); width: 92px; bottom: 18px; }
      .xm-ground { height: 110px; }
    }
    @media (max-width: 560px) {
      .xm-jobs { padding-top: 52px; padding-bottom: 170px; }
      .xm-tree { left: 14px; width: 106px; bottom: 18px; }
      .xm-tree.r { right: 134px; width: 66px; bottom: 32px; }
      .xm-gifts { left: 102px; width: 68px; bottom: 12px; }
      .xm-ground { height: 84px; }
    }
    /* Home page: the top bar floats over the hero, one tree with the gifts stands at the far left (two on tablets and phones) */
    .xm-home > .wrap { position: relative; z-index: 1; }
    .xm-home .xm-snow { position: absolute; width: 100%; height: 100%; }
    .xm-home .xm-garland { top: 64px; }
    @media (min-width: 981px) { .xm-home .xm-tree:not(.r) { display: none; } }
    .xm-home .xm-tree.r { left: calc(1.6vw / var(--fit, 1)); right: auto; bottom: 46px; width: calc(8.5vw / var(--fit, 1)); }
    .xm-home .xm-gifts { left: calc(8.2vw / var(--fit, 1)); width: calc(6vw / var(--fit, 1)); bottom: 34px; }
    .xm-home .xm-cap { opacity: 0; transition: opacity .4s; transform: rotate(-10deg); }
    .xm-home .xm-cap.on { opacity: 1; }
    @media (max-width: 1240px) { .xm-home .xm-tree.r { display: none; } }
    @media (max-width: 980px) {
      .xm-home .xm-garland { top: 0; }   /* here the top bar sits above the hero instead of over it */
      .xm-home .xm-tree { left: 4vw; width: 150px; bottom: 96px; }
      .xm-home .xm-tree.r { display: block; left: auto; right: 160px; width: 104px; bottom: 120px; }
      .xm-home .xm-gifts { left: calc(4vw + 112px); width: 76px; bottom: 88px; }
      .xm-home .xm-ground { height: 230px; }
    }
    @media (max-width: 760px) {
      /* Phones: the cards fill the bottom, so small trees stand just above them when the screen is tall enough */
      .xm-home .xm-tree { left: 18px; width: 58px; bottom: 294px; }
      .xm-home .xm-tree.r { right: 24px; width: 46px; bottom: 294px; }
      .xm-home .xm-gifts { left: 68px; width: 38px; bottom: 294px; }
      .xm-home .xm-ground { height: 110px; bottom: 216px; }
    }
    @media (max-width: 760px) and (max-height: 799px) { .xm-home .xm-tree, .xm-home .xm-tree.r, .xm-home .xm-gifts, .xm-home .xm-ground { display: none; } }
    @media (prefers-reduced-motion: reduce) { .xm-garland .b, .xm-tree .b { animation: none; } }
  `;
  document.head.appendChild(style);
  hero.classList.add(home ? 'xm-home' : 'xm-jobs');

  var deco = document.createElement('div');
  deco.className = 'xm-deco';
  deco.setAttribute('aria-hidden', 'true');
  deco.innerHTML = `
      <div class="xm-garland" id="xm-garland"><canvas></canvas><svg></svg></div>
      <svg class="xm-ground" viewBox="0 0 1000 150" preserveAspectRatio="none">
        <defs><linearGradient id="xm-g1" x2="0" y2="1"><stop stop-color="#D3E3F7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <linearGradient id="xm-g2" x2="0" y2="1"><stop stop-color="#EAF2FC"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
        <path d="M0 40C140 0 260 50 420 62S700 70 820 34S960 20 1000 34V150H0Z" fill="url(#xm-g1)"/>
        <path d="M0 78C120 50 260 84 430 100S760 92 880 74S970 70 1000 76V150H0Z" fill="url(#xm-g2)"/>
      </svg>
      <div class="xm-tree"><canvas></canvas><svg viewBox="0 0 360 500"></svg></div>
      <div class="xm-tree r"><canvas></canvas><svg viewBox="0 0 360 500"></svg></div>
      <svg class="xm-gifts" viewBox="0 0 170 100">
        <ellipse cx="85" cy="95" rx="84" ry="6" fill="#9DB8DA" opacity=".45"/>
        <path d="M6 32h70v62H6z" fill="#C81E1E"/><path d="M58 32h18v62H58z" fill="#A31515"/><path d="M2 24h78v13H2z" fill="#DC2626"/><path d="M35 24h12v70H35z" fill="#F5D78E"/>
        <path d="M41 24C20 22 16 4 27 5s14 12 14 19c0-7 5-20 15-19s6 17-15 19z" fill="#F5D78E" stroke="#D9A441" stroke-width="1.5"/>
        <path d="M88 54h50v40H88z" fill="#15803D"/><path d="M125 54h13v40h-13z" fill="#11642F"/><path d="M85 47h56v10H85z" fill="#1A9448"/><path d="M108 47h10v47h-10z" fill="#fff"/>
        <path d="M113 47c-17-1-20-15-11-15s11 9 11 15c0-6 3-15 11-15s6 14-11 15z" fill="#fff" stroke="#CBD5E1" stroke-width="1.5"/>
        <path d="M137 70h29v24h-29z" fill="#E0A92E"/><path d="M135 65h33v7h-33z" fill="#F0BE4A"/><path d="M148 65h7v29h-7z" fill="#B91C1C"/><path d="M151.500 65c-11-1-13-10-7-10s7 6 7 10c0-4 2-10 8-10s3 9-8 10z" fill="#DC2626"/>
      </svg>
  `;
  hero.insertBefore(deco, hero.firstChild);

  // Snow falls behind the whole job portal page, but only inside the first screen on the home page
  var snow = document.createElement('canvas');
  snow.className = 'xm-snow';
  snow.setAttribute('aria-hidden', 'true');
  if (home) deco.insertBefore(snow, deco.firstChild); else hero.parentNode.insertBefore(snow, hero);

  // Santa cap: on the title, and on the chat lion once he has loaded
  function cap(id) {
    return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#EF4444"/><stop offset="1" stop-color="#B91C1C"/></linearGradient></defs>' +
      '<path d="M70 30C70 8 58-3 42-3C22-3 8 10 8 30Z" fill="url(#' + id + ')"/><path d="M52 2C62 8 65 18 64 28" fill="none" stroke="#991B1B" stroke-opacity=".45" stroke-width="2"/>' +
      '<path d="M10 28Q40 37 70 28" fill="none" stroke="#C3D3E8" stroke-width="13.5" stroke-linecap="round"/><path d="M10 27.500Q40 36 70 27.500" fill="none" stroke="#fff" stroke-width="11.500" stroke-linecap="round"/>' +
      '<path d="M34-1C16 1 5 14 7 38L19 38C18 24 24 12 40 6Z" fill="url(#' + id + ')"/>' +
      '<circle cx="13" cy="42" r="8" fill="#C3D3E8"/><circle cx="13" cy="41.500" r="7" fill="#fff"/>';
  }
  var title = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  title.setAttribute('class', 'xm-cap'); title.setAttribute('viewBox', '0 -4 80 56'); title.setAttribute('aria-hidden', 'true');
  title.innerHTML = cap('xm-c1');
  if (home) {
    // On the "Y" of "Design Your": measured, because the text sits differently on every screen
    var line = hero.querySelector('h1 .line:nth-child(2)'), word = line && line.querySelector('.line-inner');
    var placeCap = function () {
      var node = word && word.firstChild, at = node && node.nodeType === 3 ? node.data.indexOf('Y') : -1;
      if (at < 0) return;
      var rg = document.createRange(); rg.setStart(node, at); rg.setEnd(node, at + 1);
      var y = rg.getBoundingClientRect(), l = line.getBoundingClientRect();
      if (!l.width) return;
      title.style.left = 'calc(' + ((y.left + y.width / 2 - l.left) / l.width * 100).toFixed(2) + '% - .42em)';
      title.style.top = '-.29em';
      title.classList.add('on');
    };
    if (line) {
      line.appendChild(title);
      // Only once the headline has typed itself in: until then the centred text on phones keeps shifting
      var typed = function () {
        if (typed.done) return;
        typed.done = true;
        placeCap();
        addEventListener('resize', placeCap);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeCap);
      };
      if (word) word.addEventListener('animationend', typed);
      setTimeout(typed, 6000);   // in case the typing effect is ever removed
    }
  } else hero.querySelector('h1').appendChild(title);
  var lionCap = null, lionTries = 0;
  function wearCap() {
    var fab = document.querySelector('.kzh-fab.kzh-lion'), lion = fab && fab.querySelector('canvas');
    if (!lion) { if (++lionTries < 60) setTimeout(wearCap, 1000); return; }
    lionCap = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    lionCap.setAttribute('class', 'xm-lion-cap'); lionCap.setAttribute('viewBox', '0 0 80 52'); lionCap.setAttribute('aria-hidden', 'true');
    lionCap.innerHTML = cap('xm-c2');
    fab.appendChild(lionCap);
    // He bobs and jumps, always centred: find the top of his head in the picture and keep the cap on it.
    // In the puff of smoke when he comes and goes there is no head up there, so the cap hides.
    setInterval(function () {
      if (document.hidden || !lion.width) return;
      var h = Math.floor(lion.height / 4), k = lion.height / 100, top = -1;
      var px = lion.getContext('2d').getImageData(Math.floor(lion.width / 2), 0, 1, h).data;
      for (var i = 0; i < h; i++) if (px[i * 4 + 3] > 128) { top = i / k; break; }
      if (top >= 0) lionCap.style.top = Math.round(top - 12) + 'px';
      lionCap.style.visibility = top < 0 || lion.closest('.kzw-closed') ? 'hidden' : 'visible';
    }, 60);
  }
  wearCap();

  // Fir trees: tiers of drooping branches built from needles, dusted with snow, with baubles, warm lights and a star
  function drawTree(box) {
    var c = box.querySelector('canvas'), g, seed = 7, i, j, k;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    c.width = 720; c.height = 1000; g = c.getContext('2d'); g.scale(2, 2); g.lineCap = 'round';
    g.fillStyle = 'rgba(120, 150, 190, .28)'; g.beginPath(); g.ellipse(180, 484, 128, 11, 0, 0, 6.3); g.fill();
    g.fillStyle = '#5B3A22'; g.fillRect(167, 420, 26, 64); g.fillStyle = '#452A17'; g.fillRect(182, 420, 11, 64);
    var greens = ['#0B3D20', '#0F4D28', '#146033', '#1A743F', '#23874B'];
    for (i = 0; i < 20; i++) {
      var q = i / 19, ty = 415 - 335 * q, half = 158 * Math.pow(1 - q, 0.9) + 9, n = Math.round(10 + half / 5);
      half *= i % 2 ? 0.9 : 1;
      for (j = 0; j < n; j++) {
        var sd = ((j * 7) % n + rnd()) / n * 2 - 1, len = (0.88 + rnd() * 0.2);
        var x0 = 180 + sd * half * 0.15, y0 = ty - 26 * (1 - q * 0.6), x1 = 180 + sd * half * len, y1 = ty + (24 * (1 - sd * sd) + 8 + rnd() * 8) * (1 - q * 0.6);
        var a = Math.atan2(y1 - y0, x1 - x0), nl = 13 - 6 * q, m = 13, snowy = rnd() < 0.3;
        g.strokeStyle = greens[Math.min(4, Math.floor(rnd() * 3.4 + (1 - Math.abs(sd)) * 1.6))]; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1);
        for (k = 2; k <= m; k++) {
          var x = x0 + (x1 - x0) * k / m, y = y0 + (y1 - y0) * k / m;
          [-0.6, 0.6].forEach(function (d) { g.moveTo(x, y); g.lineTo(x + Math.cos(a + d) * nl, y + Math.sin(a + d) * nl); });
        }
        g.stroke();
        if (snowy) {
          g.strokeStyle = 'rgba(240, 247, 255, .92)'; g.lineWidth = 3.4 - 1.6 * q;
          g.beginPath(); g.moveTo(x0 + (x1 - x0) * 0.78, y0 + (y1 - y0) * 0.78 - 1); g.lineTo(x1, y1 - 1); g.stroke();
        }
      }
    }
    var dots = '';
    for (i = 0; i < 8; i++) {
      var by = 128 + i * 41, w = 150 * (by - 78) / 345, cnt = 1 + Math.floor((i + 1) * 0.65);
      for (j = 0; j < cnt; j++) {
        var bx = 180 + (cnt === 1 ? (i % 2 ? 10 : -8) : (j / (cnt - 1) * 2 - 1) * w * 0.74 + (i % 2 ? 9 : -9)), yy = by + (rnd() - 0.5) * 12, rad = 7 + i * 0.6;
        var col = (i + j) % 3 === 2 ? ['#FFE9A8', '#E0A92E', '#94650E'] : ['#FF8A80', '#DC2626', '#7F1010'];
        var gr = g.createRadialGradient(bx - rad * 0.35, yy - rad * 0.4, rad * 0.1, bx, yy, rad);
        gr.addColorStop(0, col[0]); gr.addColorStop(0.45, col[1]); gr.addColorStop(1, col[2]);
        g.fillStyle = '#D9A441'; g.fillRect(bx - 2, yy - rad - 3, 4, 4);
        g.fillStyle = gr; g.beginPath(); g.arc(bx, yy, rad, 0, 6.3); g.fill();
      }
      for (j = 0; j <= cnt + 1; j++) {
        var lx = 180 + (j / (cnt + 1) * 2 - 1) * w * 0.8, ly = by + 20 + (1 - Math.pow((lx - 180) / w, 2)) * 9;
        dots += '<g class="b"><circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="8" fill="#FFD36B" opacity=".32"/><circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="2.800" fill="#FFF3C4"/></g>';
      }
    }
    var star = '';
    for (i = 0; i < 10; i++) { var sr = i % 2 ? 9 : 22, sa = -Math.PI / 2 + i * Math.PI / 5; star += (i ? 'L' : 'M') + (180 + Math.cos(sa) * sr).toFixed(1) + ' ' + (52 + Math.sin(sa) * sr).toFixed(1); }
    box.querySelector('svg').innerHTML = dots + '<g class="b"><circle cx="180" cy="52" r="34" fill="#FFD36B" opacity=".25"/></g>' +
      '<path d="' + star + 'Z" fill="#F6C445" stroke="#D9A441" stroke-width="1.500" stroke-linejoin="round"/>';
  }
  document.querySelectorAll('.xm-tree').forEach(drawTree);

  // Fir garland along the top: full at both corners, slim in the middle, with glass baubles on gold threads and warm lights
  var garland = deco.querySelector('.xm-garland'), garlandFor = '';
  function drawGarland() {
    var w = garland.clientWidth;
    var key = w + (home && w > 980 ? 'x' + window.innerHeight : '');   // phones change height as you scroll; ignore that
    if (key === garlandFor) return;
    garlandFor = key;
    var z = w < 561 ? 0.4 : w < 961 ? 0.62 : 1, c = garland.querySelector('canvas'), g = c.getContext('2d'), seed = 11, i, k;
    var d = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    c.width = Math.round(w * d); c.height = Math.round(300 * d);
    g.scale(d * z, d * z); g.lineCap = 'round';
    var W = w / z, swags = Math.max(1, Math.round((W - 500) / 460));
    // How far the greenery hangs down at x
    function depth(x) {
      var e = Math.max(0, 1 - Math.min(x, W - x) / 400);
      return 24 + 15 * Math.abs(Math.sin(x / W * Math.PI * swags)) + 118 * e * e;
    }
    function sprig(x, y, a, len, col, snow) {
      var bend = (rnd() - 0.5) * 0.5, n = Math.max(6, Math.round(len / 4)), st = len / n, px = x, py = y;
      g.strokeStyle = col; g.lineWidth = 1.4; g.beginPath();
      for (k = 0; k < n; k++) {
        var t = k / n, nl = 15 * (1 - t * 0.55);
        a += bend / n;
        g.moveTo(px, py); px += Math.cos(a) * st; py += Math.sin(a) * st; g.lineTo(px, py);
        [-0.65, 0.65].forEach(function (o) { var b = a + o + (rnd() - 0.5) * 0.2; g.moveTo(px, py); g.lineTo(px + Math.cos(b) * nl, py + Math.sin(b) * nl); });
      }
      g.stroke();
      if (snow) {
        g.strokeStyle = 'rgba(244, 249, 255, .9)'; g.lineWidth = 2.4; g.beginPath();
        g.moveTo(px - Math.cos(a) * 11, py - Math.sin(a) * 11 - 1); g.lineTo(px, py - 1); g.stroke();
      }
    }
    function thread(x, y, rad) {
      g.strokeStyle = '#C9A24A'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, 6); g.lineTo(x, y - rad - 4); g.stroke();
    }
    function ball(x, y, rad, tone) {
      var col = { red: ['#FF9C94', '#C81E1E', '#5F0B0B'], gold: ['#FFF3CF', '#DDAA3C', '#80560F'], green: ['#8FD9AE', '#14683A', '#052E17'] }[tone];
      var gr = g.createRadialGradient(x - rad * 0.35, y - rad * 0.4, rad * 0.05, x, y, rad);
      gr.addColorStop(0, col[0]); gr.addColorStop(0.42, col[1]); gr.addColorStop(1, col[2]);
      g.save(); g.shadowColor = 'rgba(30, 41, 59, .28)'; g.shadowBlur = 14 * d * z; g.shadowOffsetY = 7 * d * z;
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 6.3); g.fill(); g.restore();
      g.fillStyle = '#C9A24A'; g.fillRect(x - rad * 0.2, y - rad - 4, rad * 0.4, 6);
      g.fillStyle = 'rgba(255, 255, 255, .6)'; g.beginPath(); g.ellipse(x - rad * 0.38, y - rad * 0.45, rad * 0.13, rad * 0.24, 0.7, 0, 6.3); g.fill();
    }
    // Hanging baubles, measured from each side; the right side differs a little so it isn't a mirror image
    var hang = [[46, 226, 21, 'red'], [104, 172, 15, 'gold'], [160, 198, 17, 'green'], [220, 134, 18, 'red'], [284, 110, 12, 'gold'],
      [W - 40, 208, 18, 'gold'], [W - 96, 232, 21, 'red'], [W - 156, 160, 15, 'green'], [W - 214, 150, 18, 'red'], [W - 280, 104, 12, 'gold']];
    if (w < 561) hang = hang.filter(function (b) { return Math.min(b[0], W - b[0]) < 165; });   // phones: keep clear of the title
    if (home && w > 980) {
      // Keep the baubles clear of the headline and the cards: hang them shorter, or leave them out
      var box = garland.getBoundingClientRect(), k1 = w / box.width, keep = [];
      [['h1 .line-lets', 120], ['h1 .line:nth-child(2)', 640], ['.hero-vis', 0]].forEach(function (o) {
        var el = hero.querySelector(o[0]); if (!el) return;
        var e = el.getBoundingClientRect(), left = (e.left - box.left) * k1;
        keep.push({ l: left, r: o[1] ? left + o[1] : (e.right - box.left) * k1, t: (e.top - box.top) * k1 });
      });
      hang = hang.filter(function (b) {
        keep.forEach(function (o) { if (b[0] + b[2] + 16 > o.l && b[0] - b[2] - 16 < o.r) b[1] = Math.min(b[1], o.t - b[2] - 14); });
        return b[1] - b[2] > depth(b[0]) - 14;
      });
    }
    hang.forEach(function (b) { thread(b[0], b[1], b[2]); });
    var layers = [['#0A3319', '#0C3B1E'], ['#0F4A28', '#13572F'], ['#1A6B3B', '#237C48']];
    layers.forEach(function (cols, L) {
      for (var x = -10; x < W + 10; x += 9) {
        var x1 = x + (rnd() - 0.5) * 12, dep = depth(Math.min(W, Math.max(0, x1))), reach = dep * [1, 0.8, 0.56][L] * (0.8 + rnd() * 0.3);
        // Sprigs start along the hanging depth, so the corners fill up instead of showing long bare stems
        for (var y = -8; y < reach - 14; y += 24) {
          sprig(x1, y, Math.PI / 2 + (rnd() - 0.5) * 1.9, Math.min(46, Math.max(16, reach - y)), cols[rnd() < 0.5 ? 0 : 1], L > 0 && rnd() < 0.1);
        }
      }
    });
    hang.forEach(function (b) { ball(b[0], b[1], b[2], b[3]); });
    // Small baubles tucked into the greenery at the low point of each swag
    for (i = 0; i < swags; i++) {
      var sx = (i + 0.5) / swags * W;
      if (sx > 340 && sx < W - 340) { ball(sx - 13, 36, 9, 'gold'); ball(sx + 9, 41, 11, 'red'); }
    }
    var dots = '';
    for (var lx = 14; lx < W; lx += 30) {
      var dp = depth(lx), rows = dp > 95 ? 3 : dp > 60 ? 2 : 1;
      for (i = 0; i < rows; i++) {
        var at = 'cx="' + (lx + (rnd() - 0.5) * 16).toFixed(1) + '" cy="' + (dp * (i + 0.45 + rnd() * 0.4) / rows).toFixed(1) + '"';
        dots += '<g class="b"><circle ' + at + ' r="8" fill="#FFD36B" opacity=".3"/><circle ' + at + ' r="2.600" fill="#FFF6D6"/></g>';
      }
    }
    garland.querySelector('svg').innerHTML = '<g transform="scale(' + z + ')">' + dots + '</g>';
  }

  // Snow: pale blue so it shows on the white page
  var cv = snow, ctx = cv.getContext('2d'), W, H, flakes = [], raf = 0, last = 0, seen = true;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  function size() {
    var d = Math.min(window.devicePixelRatio || 1, 2);
    var w = cv.clientWidth, h = cv.clientHeight, n = Math.round(Math.min(140, Math.max(40, w / 14)));
    // Keep flakes where they are when only the height changes (phone address bar)
    if (w !== W) {
      flakes = [];
      for (var i = 0; i < n; i++) flakes.push({ x: Math.random() * w, y: Math.random() * h, r: 1.5 + Math.random() * 3, p: Math.random() * 6.28, a: 0.45 + Math.random() * 0.45 });
    }
    W = w; H = h;
    cv.width = W * d; cv.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    paint();
  }
  function paint() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#A9C8EE';
    flakes.forEach(function (f) {
      ctx.globalAlpha = f.a;
      ctx.beginPath(); ctx.arc(f.x + Math.sin(f.p) * 14, f.y, f.r, 0, 6.2832); ctx.fill();
    });
  }
  function tick(now) {
    var dt = Math.min((now - last) / 1000, 0.05); last = now;
    flakes.forEach(function (f) {
      f.y += (14 + f.r * 11) * dt; f.p += 0.7 * dt;
      if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
    });
    paint();
    raf = requestAnimationFrame(tick);
  }
  function run() {
    cancelAnimationFrame(raf);
    if (!still.matches && !document.hidden && seen) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function layout() { drawGarland(); size(); }
  layout(); run();
  addEventListener('resize', layout);
  document.addEventListener('visibilitychange', run);
  // Home page: the snow lives in the first screen only, so it rests once that is scrolled away
  if (home && window.IntersectionObserver) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; run(); }).observe(hero);
  if (still.addEventListener) still.addEventListener('change', run);
})();
