/*!
 * KOMPAZ chatbot window: the Kompetenzen pixel lion inside a floating
 * liquid-glass window. No dependencies.
 *
 * Needs, in the same folder (or pass `base`):
 *   kompaz-window-data.js     frame data (loaded automatically if missing)
 *   kompaz-window-sheet.png   all frames, 1x pixels
 *
 *   <div id="komp"></div>
 *   <script src="/kompaz/kompaz-window.js"></script>
 *   <script>
 *     KompazWindow.mount(document.getElementById('komp'), { scale: 2 }).then(function (k) {
 *       k.open();                // pops in and waves
 *       k.setExpression('happy');
 *       k.play('thumbsUp');      // one-shot, then back to idle
 *       k.think(true);           // hand-on-chin loop while waiting for a reply
 *       k.say('Hello there!');   // talks for as long as the text takes to read
 *     });
 *   </script>
 *
 * Or add data-kompaz-window to an element to auto-mount it (attributes:
 * data-scale, data-facing, data-name, data-role, data-open).
 */
(function () {
  'use strict';
  var SCRIPT = document.currentScript;
  var DEFAULT_BASE = SCRIPT && SCRIPT.src ? SCRIPT.src.replace(/[^/]*$/, '') : '';

  // ---------------------------------------------------------------- styles
  var CSS =
    '.kzw{position:relative;display:inline-block;vertical-align:bottom;--s:2;width:calc(124px*var(--s));height:calc(100px*var(--s));user-select:none;-webkit-user-select:none}' +
    '.kzw-glass{position:absolute;left:0;right:0;bottom:0;height:calc(84px*var(--s));border-radius:calc(14.6px*var(--s));overflow:hidden;' +
    'background:linear-gradient(155deg,rgba(255,255,255,.66) 0%,rgba(232,240,255,.42) 48%,rgba(255,255,255,.24) 100%);' +
    'backdrop-filter:blur(18px) saturate(185%);-webkit-backdrop-filter:blur(18px) saturate(185%);border:2px solid #fff;box-sizing:border-box;' +
    'box-shadow:0 0 0 1px rgba(10,22,40,.07),0 calc(8.7px*var(--s)) calc(20px*var(--s)) rgba(10,22,40,.16),0 3px 8px rgba(10,22,40,.06),inset 0 2px 1px rgba(255,255,255,.95),inset 0 -2px 2px rgba(255,255,255,.55),inset 0 calc(-10px*var(--s)) calc(16px*var(--s)) rgba(80,139,251,.12),inset 0 0 0 1px rgba(5,89,249,.06);' +
    'transform-origin:50% 70%}' +
    '.kzw-glass:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 70% 80% at 50% 85%,rgba(232,240,255,.95),transparent 70%)}' +
    '.kzw-glass:after{content:"";position:absolute;inset:4px;border-radius:inherit;border:1px solid rgba(255,255,255,.55)}' +
    '.kzw-glint{position:absolute;top:-20%;bottom:-20%;left:-40%;width:calc(23px*var(--s));transform:skewX(-18deg);background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);animation:kzw-glint 7s ease-in-out 1.2s infinite}' +
    '.kzw canvas{position:absolute;left:0;top:0;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges}' +
    '.kzw.kzw-left canvas{transform:scaleX(-1)}' +
    '.kzw-lip{position:absolute;left:0;right:0;bottom:-2px;height:calc(5.3px*var(--s));border-radius:0 0 calc(14.6px*var(--s)) calc(14.6px*var(--s));background:linear-gradient(180deg,rgba(255,255,255,.35),rgba(255,255,255,.85));border-bottom:1.5px solid rgba(255,255,255,.95);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}' +
    '.kzw-plate{position:absolute;left:calc(2.7px*var(--s));top:calc(100% + 6px*var(--s));display:flex;align-items:baseline;gap:calc(3.3px*var(--s));white-space:nowrap;transition:opacity .3s}' +
    '.kzw-name{font:700 calc(9.3px*var(--s))/1 var(--kzw-sans,Poppins,"Inter Tight",system-ui,sans-serif);color:#0A1628;letter-spacing:-.01em}' +
    '.kzw-role{font:italic 400 calc(10px*var(--s))/1 var(--kzw-serif,"Instrument Serif","DM Serif Display",Georgia,serif);color:#7A869C}' +
    '.kzw.kzw-closed .kzw-glass,.kzw.kzw-closed .kzw-lip,.kzw.kzw-closed canvas,.kzw.kzw-closed .kzw-plate{opacity:0}' +
    '.kzw.kzw-opening .kzw-glass,.kzw.kzw-opening .kzw-lip{animation:kzw-open .62s cubic-bezier(.3,1.4,.5,1) both}' +
    '.kzw.kzw-opening .kzw-plate{animation:kzw-fade .4s .45s both}' +
    '.kzw.kzw-closing .kzw-glass,.kzw.kzw-closing .kzw-lip{animation:kzw-close .5s cubic-bezier(.6,0,.4,1) .35s both}' +
    '.kzw.kzw-closing .kzw-plate{opacity:0}' +
    '@keyframes kzw-open{0%{transform:scale(.12,.08);border-radius:50%;opacity:0}35%{transform:scale(1.08,.78);opacity:1}60%{transform:scale(.96,1.06)}80%{transform:scale(1.02,.98)}100%{transform:none}}' +
    '@keyframes kzw-close{0%{transform:none}25%{transform:scale(1.06,.94)}100%{transform:scale(.1,.06);opacity:0}}' +
    '@keyframes kzw-fade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
    '@keyframes kzw-glint{0%{left:-40%}35%,100%{left:140%}}' +
    '@media (prefers-reduced-motion:reduce){.kzw-glint{display:none}.kzw *{animation-duration:.01s!important;animation-delay:0s!important}}';

  function injectCss() {
    if (document.getElementById('kzw-css')) return;
    var s = document.createElement('style');
    s.id = 'kzw-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  // ---------------------------------------------------------------- assets
  var assetCache = {};
  function loadAssets(base) {
    if (assetCache[base]) return assetCache[base];
    var dataP = window.KOMPAZ_WINDOW_DATA
      ? Promise.resolve(window.KOMPAZ_WINDOW_DATA)
      : new Promise(function (res, rej) {
          var s = document.createElement('script');
          s.src = base + 'kompaz-window-data.js';
          s.onload = function () { window.KOMPAZ_WINDOW_DATA ? res(window.KOMPAZ_WINDOW_DATA) : rej(new Error('KOMPAZ: no frame data')); };
          s.onerror = function () { rej(new Error('KOMPAZ: could not load ' + s.src)); };
          document.head.appendChild(s);
        });
    assetCache[base] = dataP.then(function (data) {
      return new Promise(function (res, rej) {
        var img = new Image();
        img.onload = function () { res({ data: data, img: img }); };
        img.onerror = function () { rej(new Error('KOMPAZ: could not load ' + base + data.image)); };
        img.src = base + data.image;
      });
    });
    return assetCache[base];
  }

  // ------------------------------------------------------------- vocabulary
  /** Short names for the clips. Any full name (e.g. 'gesture.wave') works too. */
  var ALIASES = {
    wave: 'gesture.wave', waveLoop: 'gesture.waveLoop', thumbsUp: 'gesture.thumbsUp', point: 'gesture.point',
    present: 'gesture.present', clap: 'gesture.clap', fistPump: 'gesture.fistPump', nod: 'gesture.nod',
    headShake: 'gesture.headShake', shrug: 'gesture.shrug', think: 'gesture.think', highFive: 'gesture.highFive',
    handshake: 'gesture.handshake', checkWatch: 'gesture.checkWatch', bow: 'gesture.bow', lookAround: 'idle.lookAround',
    laugh: 'emotion.laugh', cheer: 'emotion.cheer', surprised: 'emotion.surprised', sigh: 'emotion.sigh',
    nervous: 'emotion.nervous', excited: 'emotion.excited', idea: 'emotion.idea', popIn: 'in.pop', poofOut: 'out.poof',
  };
  /** Faces without their own talking frames borrow the closest talking face. */
  var TALK_FACE = {
    wink: 'happy', laughing: 'happy', cheeky: 'happy', relieved: 'happy', proud: 'confident', determined: 'confident',
    focused: 'confident', starstruck: 'excited', surprised: 'curious', thinking: 'curious', shy: 'empathetic', sorry: 'concerned',
  };
  var CHATTER = ['talkA', 'talkHalf', 'talkE', 'smile', 'talkO', 'talkHalf', 'talkA', 'talkE', 'smile'];
  var CPS = 14; // characters per second for say()

  // ----------------------------------------------------------------- player
  function Komp(el, assets, opts) {
    this.el = el;
    this.data = assets.data;
    this.img = assets.img;
    this.expression = 'default';
    this.mode = 'idle'; // idle | clip | talk
    this.clip = null;
    this.step = 0;
    this.clipStep = 0;
    this.blinkAt = 0;
    this.blinkSeq = null;
    this.talkUntil = 0;
    this.mouth = 'smile';
    this.lastFrame = -1;
    this.reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.visible = true;
    this._build(opts);
    this._loop();
  }

  Komp.prototype._build = function (opts) {
    var el = this.el;
    el.classList.add('kzw');
    el.style.setProperty('--s', String(opts.scale));
    if (opts.facing === 'left') el.classList.add('kzw-left');
    if (!el.hasAttribute('role')) el.setAttribute('role', 'img');
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', (opts.name || 'KOMPAZ') + ', the Kompetenzen career guide');
    el.innerHTML =
      '<div class="kzw-glass"><div class="kzw-glint"></div></div><canvas></canvas><div class="kzw-lip"></div>' +
      (opts.name === false ? '' : '<div class="kzw-plate"><span class="kzw-name"></span><span class="kzw-role"></span></div>');
    if (opts.name !== false) {
      el.querySelector('.kzw-name').textContent = opts.name || 'KOMPAZ';
      el.querySelector('.kzw-role').textContent = opts.role == null ? 'career guide' : opts.role;
    }
    this.canvas = el.querySelector('canvas');
    this.ctx = this.canvas.getContext('2d');
    if (opts.open === false) { el.classList.add('kzw-closed'); this.hidden = true; }
    this._size();
    var self = this;
    if (window.ResizeObserver) {
      this._ro = new ResizeObserver(function () { self._size(); });
      this._ro.observe(el);
    }
    if (window.IntersectionObserver) {
      this._io = new IntersectionObserver(function (e) { self.visible = e[0].isIntersecting; });
      this._io.observe(el);
    }
  };

  /** Backing store at an integer multiple of the 1x frame, so pixels stay square. */
  Komp.prototype._size = function () {
    var f = this.data.frame;
    var css = this.canvas.getBoundingClientRect().width || f.w * 2;
    var k = Math.max(1, Math.round((css * (window.devicePixelRatio || 1)) / f.w));
    if (this.canvas.width !== f.w * k) {
      this.canvas.width = f.w * k;
      this.canvas.height = f.h * k;
      this.lastFrame = -1;
      this._draw(this._frame());
    }
  };

  Komp.prototype._draw = function (i) {
    if (this.hidden) {
      if (this.lastFrame !== -2) { this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); this.lastFrame = -2; }
      return;
    }
    if (i === this.lastFrame || i == null) return;
    this.lastFrame = i;
    var d = this.data, f = d.frame, c = this.canvas;
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.clearRect(0, 0, c.width, c.height);
    this.ctx.drawImage(this.img, (i % d.cols) * f.w, Math.floor(i / d.cols) * f.h, f.w, f.h, 0, 0, c.width, c.height);
  };

  /** Which frame to show right now. */
  Komp.prototype._frame = function () {
    var d = this.data, s = this.step % d.loop;
    if (this.mode === 'clip' && this.clip) {
      var fr = this.clip.def.frames;
      var at = this.clip.def.loop ? this.clipStep % fr.length : Math.min(this.clipStep, fr.length - 1);
      return fr[at];
    }
    if (this.mode === 'talk') {
      var face = d.talk[this.expression] ? this.expression : TALK_FACE[this.expression] || 'default';
      return d.talk[face][this.mouth][s];
    }
    var row = d.idle[this.expression] || d.idle['default'];
    var b = this.blinkSeq ? this.blinkSeq[0] : 0;
    return (b === 2 ? row.closed : b === 1 ? row.half : row.open)[s];
  };

  Komp.prototype._tick = function (now) {
    this.step++;
    if (this.talkUntil && now >= this.talkUntil) this._endTalk();
    if (this.mode === 'clip' && this.clip) {
      this.clipStep++;
      var c = this.clip;
      if (!c.def.loop && this.clipStep >= c.def.frames.length) this._endClip();
      else if (c.def.loop && c.until && now >= c.until) this._endClip();
    } else if (this.mode === 'talk') {
      if (this.step % 2 === 0) this.mouth = Math.random() < 0.12 ? 'smile' : CHATTER[(Math.random() * CHATTER.length) | 0];
    } else {
      // natural blink: half -> closed -> half every 2-5 s, sometimes twice
      if (this.blinkSeq) {
        this.blinkSeq.shift();
        if (!this.blinkSeq.length) this.blinkSeq = null;
      } else if (now >= this.blinkAt) {
        this.blinkSeq = Math.random() < 0.2 ? [1, 2, 1, 0, 1, 2, 1] : [1, 2, 1];
        this.blinkAt = now + 2000 + Math.random() * 3000;
      }
    }
  };

  Komp.prototype._loop = function () {
    var self = this, last = 0, ms = 1000 / this.data.fps;
    this.blinkAt = performance.now() + 1500;
    function raf(now) {
      if (self.destroyed) return;
      self._raf = requestAnimationFrame(raf);
      if (!self.visible || document.hidden) { last = now; return; }
      if (self.reduce) {
        if (self.clip && self.clip.until && now >= self.clip.until) self._endClip();
        self._draw(self._frame());
        return;
      }
      if (!last) last = now;
      var n = 0;
      while (now - last >= ms && n < 4) { last += ms; self._tick(now); n++; }
      if (now - last > ms * 4) last = now;
      self._draw(self._frame());
    }
    this._raf = requestAnimationFrame(raf);
  };

  Komp.prototype._endClip = function () {
    var c = this.clip;
    this.clip = null;
    this.mode = this.talkUntil === Infinity || this.talkUntil > performance.now() ? 'talk' : 'idle';
    if (c && c.resolve) c.resolve();
  };

  Komp.prototype._endTalk = function () {
    this.talkUntil = 0;
    if (this.mode === 'talk') this.mode = 'idle';
    var r = this._talkResolve;
    this._talkResolve = null;
    if (r) r();
  };

  // ------------------------------------------------------------- public API
  /** Clip names you can play (short aliases). */
  Komp.prototype.clips = function () { return Object.keys(ALIASES); };
  /** Face names for setExpression(). */
  Komp.prototype.expressions = function () { return this.data.expressions.slice(); };

  /** Change the resting face. It stays until you change it again. */
  Komp.prototype.setExpression = function (name) {
    if (!this.data.idle[name]) throw new Error('KOMPAZ: unknown expression "' + name + '"');
    this.expression = name;
    return this;
  };

  /**
   * Play a gesture / emotion. One-shots return to idle by themselves; loops
   * run for `opts.duration` ms or until stop(). Resolves when it ends.
   */
  Komp.prototype.play = function (name, opts) {
    opts = opts || {};
    var full = ALIASES[name] || name;
    var def = this.data.clips[full];
    if (!def) return Promise.reject(new Error('KOMPAZ: unknown clip "' + name + '"'));
    if (this.clip && this.clip.resolve) this.clip.resolve();
    var self = this;
    return new Promise(function (resolve) {
      var now = performance.now();
      var until = def.loop ? now + (opts.duration || (opts.loop ? Infinity : 2400)) : 0;
      // reduced motion: no animation, just hold the gesture's key pose for a moment
      // (the middle of a gesture is its key pose; pop / poof just jump to their end)
      var trans = /^(in|out)\./.test(full);
      if (self.reduce) until = def.loop && opts.loop ? Infinity : now + (trans ? 1 : opts.duration || 1500);
      self.clip = { name: full, def: def, resolve: resolve, until: until };
      self.clipStep = self.reduce ? (trans ? def.frames.length - 1 : Math.floor(def.frames.length / 2)) : 0;
      self.mode = 'clip';
    });
  };

  /** Stop the current gesture and go back to idle (or talking). */
  Komp.prototype.stop = function () {
    if (this.clip) this._endClip();
    return this;
  };

  /** Talking on / off (e.g. while a reply streams in). talk(ms) talks for that long. */
  Komp.prototype.talk = function (on) {
    var self = this;
    if (on === false) { this._endTalk(); return Promise.resolve(); }
    if (this.clip && this.clip.name === 'gesture.think') this._endClip();
    if (this.reduce) return Promise.resolve();
    this.talkUntil = typeof on === 'number' ? performance.now() + on : Infinity;
    if (this.mode !== 'clip') this.mode = 'talk';
    if (this._talkResolve) this._talkResolve();
    return new Promise(function (r) { self._talkResolve = r; });
  };

  /** Talk for as long as `text` takes to read (about 14 characters a second). */
  Komp.prototype.say = function (text) {
    return this.talk(Math.max(600, (String(text).length / CPS) * 1000));
  };

  /** Hand-on-chin "thinking" loop while waiting for an answer. think(false) ends it. */
  Komp.prototype.think = function (on) {
    if (on === false) { if (this.clip && this.clip.name === 'gesture.think') this._endClip(); return Promise.resolve(); }
    return this.play('think', { loop: true });
  };

  /** Mirror him: 'right' (default) or 'left'. Pointing follows his facing. */
  Komp.prototype.setFacing = function (side) {
    this.el.classList.toggle('kzw-left', side === 'left');
    return this;
  };

  /** Liquid "jelly" open, pop in, then a wave (pass {wave:false} to skip). */
  Komp.prototype.open = function (opts) {
    opts = opts || {};
    var el = this.el, self = this;
    el.classList.remove('kzw-closed', 'kzw-closing');
    this.hidden = false;
    this.lastFrame = -1;
    void el.offsetWidth;
    el.classList.add('kzw-opening');
    setTimeout(function () { el.classList.remove('kzw-opening'); }, 1000);
    return this.play('popIn').then(function () { return opts.wave === false ? null : self.play('wave'); });
  };

  /** Poof out, then the window collapses. */
  Komp.prototype.close = function () {
    var el = this.el, self = this;
    this.talk(false);
    el.classList.add('kzw-closing');
    return this.play('poofOut').then(function () {
      self.hidden = true; // he is gone; the glass finishes collapsing
      self._draw();
      return new Promise(function (r) {
        setTimeout(function () { el.classList.remove('kzw-closing'); el.classList.add('kzw-closed'); r(); }, self.reduce ? 0 : 450);
      });
    });
  };

  Komp.prototype.destroy = function () {
    this.destroyed = true;
    cancelAnimationFrame(this._raf);
    if (this._ro) this._ro.disconnect();
    if (this._io) this._io.disconnect();
    this.el.innerHTML = '';
    this.el.classList.remove('kzw', 'kzw-left', 'kzw-closed', 'kzw-opening', 'kzw-closing');
  };

  // ------------------------------------------------------------------ mount
  /**
   * mount(el, { base, scale = 2, facing = 'right', name = 'KOMPAZ' | false, role = 'career guide', open = true })
   * Resolves with the player. `scale` = CSS px per art pixel (the window is 124 x 84 art px;
   * he needs 16 art px of headroom above it).
   */
  function mount(el, opts) {
    opts = opts || {};
    var base = opts.base || el.getAttribute('data-base') || DEFAULT_BASE;
    if (base && !/\/$/.test(base)) base += '/';
    opts.scale = Number(opts.scale || el.getAttribute('data-scale') || 2);
    opts.facing = opts.facing || el.getAttribute('data-facing') || 'right';
    if (opts.name === undefined && el.hasAttribute('data-name')) opts.name = el.getAttribute('data-name') === 'false' ? false : el.getAttribute('data-name');
    if (opts.role === undefined && el.hasAttribute('data-role')) opts.role = el.getAttribute('data-role');
    if (opts.open === undefined && el.getAttribute('data-open') === 'false') opts.open = false;
    injectCss();
    return loadAssets(base).then(function (assets) {
      var k = new Komp(el, assets, opts);
      el.kompaz = k;
      return k;
    });
  }

  window.KompazWindow = { mount: mount, aliases: ALIASES };

  function auto() {
    var els = document.querySelectorAll('[data-kompaz-window]');
    for (var i = 0; i < els.length; i++) if (!els[i].kompaz) mount(els[i]);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto);
  else auto();
})();
