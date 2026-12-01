// Company logo picker, shared by the job form in admin.html and the employer portal (employer.html).
//
// Logos are shown as circles across the site. When a logo is picked, a window opens to crop it: the logo
// can be dragged and zoomed inside a circle, and its background chosen. It opens already trimmed and
// centred, so most logos only need "Use this logo". The result is a small 256 x 256 square, saved as WebP
// (PNG in browsers that cannot write WebP); the pages round it with CSS.
//
// CompanyLogo.mount(element, options) draws the picker and returns { path, blob, set(path), redraw }:
//   options.path         the logo already saved (a path in the company-logos bucket), or ''
//   options.name()       the company name, for the initials shown when there is no logo
//   options.title        heading above the buttons (default "Company logo")
//   options.hint         one line under it
//   options.buttonClass  the page's own button classes
//   options.save(blob)   uploads and saves the new logo, returning its path; returning null keeps the
//                        image in the picker (picker.blob) for the page to save later, e.g. after signing up
//   options.remove(path) forgets the current logo (optional)
(function (root) {
  'use strict';

  const BUCKET = 'company-logos';
  const SIZE = 256;
  const MAX_SOURCE = 1024;
  const MAX_FILE = 5 * 1024 * 1024;
  const TYPES = /^image\/(png|jpeg|webp|gif|svg\+xml)$/;
  const WHITE = '#FFFFFF';
  const DARK = '#0B1226';
  const REOPEN_FAILED = 'This logo could not be opened again. Choose the file with Change logo instead.';

  function node(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function button(cls, text) {
    const b = node('button', cls, text);
    b.type = 'button';
    return b;
  }
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function loadImage(src, cors) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      if (cors) img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('This file could not be opened as an image. Try a PNG or JPG.'));
      img.src = src;
    });
  }
  const hex = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();

  // The part of the picture that differs from its top-left corner (the background), and a background
  // colour to put behind it: the picture's own when it has one, dark for a white logo on a transparent
  // background, otherwise white.
  function contentBox(ctx, w, h) {
    const d = ctx.getImageData(0, 0, w, h).data;
    const bg = [d[0], d[1], d[2], d[3]];
    const clear = bg[3] < 16;
    let x0 = w, y0 = h, x1 = -1, y1 = -1, solid = 0, light = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const background = clear ? d[i + 3] < 16
          : Math.abs(d[i] - bg[0]) < 24 && Math.abs(d[i + 1] - bg[1]) < 24 && Math.abs(d[i + 2] - bg[2]) < 24 && Math.abs(d[i + 3] - bg[3]) < 24;
        if (background) continue;
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (d[i + 3] > 128) {
          solid++;
          if (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2] > 215) light++;
        }
      }
    }
    const isLight = clear && solid > 0 && light / solid > 0.85;
    const colour = clear ? (isLight ? DARK : WHITE)
      : bg[0] > 244 && bg[1] > 244 && bg[2] > 244 ? WHITE : hex(bg[0], bg[1], bg[2]);
    if (x1 < 0) return { x: 0, y: 0, w, h, colour };
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, colour };
  }

  // Where the picture sits in the 256 square: drawn at view.s times its size with its top-left corner at
  // (view.x, view.y). This one centres the logo's box, its longer side at most 80% of the square and its
  // corners inside the circle.
  function fitView(box) {
    const s = Math.min(SIZE * 0.8 / Math.max(box.w, box.h), SIZE * 0.94 / Math.hypot(box.w, box.h));
    return { s, x: SIZE / 2 - (box.x + box.w / 2) * s, y: SIZE / 2 - (box.y + box.h / 2) * s };
  }

  // A loaded picture -> what the crop window works on: the picture (at most 1024 px across), a starting
  // view and a background colour.
  function sourceFrom(img) {
    const w = img.naturalWidth || 512, h = img.naturalHeight || 512;
    const scale = Math.min(1, MAX_SOURCE / Math.max(w, h));
    const sw = Math.max(1, Math.round(w * scale)), sh = Math.max(1, Math.round(h * scale));
    const c = canvas(sw, sh);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, sw, sh);
    const box = contentBox(ctx, sw, sh);
    return { canvas: c, w: sw, h: sh, background: box.colour, fit: fitView(box) };
  }

  // A picked file. Throws an Error with a message fit to show.
  async function prepare(file) {
    if (!file) throw new Error('Choose an image.');
    if (!TYPES.test(file.type)) throw new Error('Choose a PNG, JPG, WebP or SVG image.');
    if (file.size > MAX_FILE) throw new Error('Choose an image under 5 MB.');
    const address = URL.createObjectURL(file);
    try {
      return sourceFrom(await loadImage(address));
    } catch (e) {
      // Some browsers refuse to read back an SVG drawn on a canvas.
      if (e && e.name === 'SecurityError') throw new Error('This browser cannot read that SVG. Save the logo as a PNG and try again.');
      throw e;
    } finally {
      URL.revokeObjectURL(address);
    }
  }

  // A logo saved earlier, to adjust it again. It already is the finished square, so it starts as it is.
  async function prepareSaved(address) {
    if (!address) throw new Error(REOPEN_FAILED);
    let src;
    try {
      // A fresh copy, since one shown on the page may be cached without the headers a canvas needs.
      src = sourceFrom(await loadImage(address + (address.includes('?') ? '&' : '?') + 'edit=' + Date.now(), true));
    } catch (e) {
      throw new Error(REOPEN_FAILED);
    }
    const s = SIZE / Math.max(src.w, src.h);
    src.fit = { s, x: (SIZE - src.w * s) / 2, y: (SIZE - src.h * s) / 2 };
    return src;
  }

  // Draws the logo as it is saved: the background, then the picture where the view puts it.
  function paint(ctx, src, view, background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src.canvas, view.x, view.y, src.w * view.s, src.h * view.s);
  }

  function toBlob(c, type, quality) {
    return new Promise(resolve => c.toBlob(resolve, type, quality));
  }

  async function render(src, view, background) {
    const out = canvas(SIZE, SIZE);
    paint(out.getContext('2d'), src, view, background);
    let blob = await toBlob(out, 'image/webp', 0.9);
    if (!blob || blob.type !== 'image/webp') blob = await toBlob(out, 'image/png');
    if (!blob) throw new Error('The logo could not be processed. Try a PNG or JPG.');
    return blob;
  }

  // File -> finished logo without the crop window.
  async function make(file) {
    const src = await prepare(file);
    return render(src, src.fit, src.background);
  }

  // ---------- crop window ----------
  const PAD = 0.1; // share of the crop area outside the circle, on each side
  let windows = 0;

  // Opens the crop window on a prepared picture. Resolves with { view, background } when the logo is
  // used, or null when the window is closed.
  function edit(src, start) {
    addStyle();
    return new Promise(resolve => {
      const n = ++windows;
      const fit = src.fit;
      let view = Object.assign({}, (start && start.view) || fit);
      let background = (start && start.background) || src.background;
      const minS = Math.min(fit.s, view.s, SIZE / Math.hypot(src.w, src.h)) / 2;
      const maxS = Math.max(fit.s * 4, view.s, 4 * SIZE / Math.min(src.w, src.h));
      const span = Math.log(maxS / minS);

      const dialog = node('dialog', 'logo-crop');
      dialog.setAttribute('aria-labelledby', 'logo-crop-title-' + n);
      dialog.setAttribute('aria-describedby', 'logo-crop-hint-' + n);
      const heading = node('h2', null, 'Crop and adjust your logo');
      heading.id = 'logo-crop-title-' + n;
      const hint = node('p', 'logo-crop-hint', 'Drag the logo, or use the arrow keys, to move it. Zoom with the slider. Only what is inside the circle is shown.');
      hint.id = 'logo-crop-hint-' + n;

      const stage = node('div', 'logo-crop-stage');
      stage.tabIndex = 0;
      stage.setAttribute('role', 'application');
      stage.setAttribute('aria-roledescription', 'crop area');
      stage.setAttribute('aria-label', 'Logo position. Arrow keys move the logo, plus and minus zoom.');
      const screen = node('canvas');
      stage.append(screen);

      const zoomRow = node('div', 'logo-crop-zoom');
      const zoomOut = button('logo-crop-round', '−');
      zoomOut.setAttribute('aria-label', 'Zoom out');
      const slider = node('input');
      slider.type = 'range'; slider.min = '0'; slider.max = '1000'; slider.step = '1';
      slider.setAttribute('aria-label', 'Zoom');
      const zoomIn = button('logo-crop-round', '+');
      zoomIn.setAttribute('aria-label', 'Zoom in');
      zoomRow.append(zoomOut, slider, zoomIn);

      // Background, for any space the picture does not cover: the picture's own colour when it has one,
      // white, dark, or any other colour.
      const field = node('fieldset', 'logo-crop-bg');
      const legend = node('legend', null, 'Background');
      legend.append(node('span', 'logo-crop-note', 'Fills any space your picture does not cover.'));
      field.append(legend);
      const swatches = node('div', 'logo-crop-swatches');
      field.append(swatches);
      const group = 'logo-crop-bg-' + n;
      const picker = node('input');
      picker.type = 'color';
      picker.setAttribute('aria-label', 'Other background colour');
      function swatch(label, colour) {
        const wrap = node('label', 'logo-crop-swatch');
        const radio = node('input');
        radio.type = 'radio'; radio.name = group; radio.value = colour || 'other';
        const dot = node('span', 'logo-crop-dot');
        if (colour) dot.style.background = colour;
        wrap.append(radio, dot, document.createTextNode(label));
        swatches.append(wrap);
        radio.addEventListener('change', () => { if (radio.checked) { background = colour || picker.value; schedule(); } });
        return radio;
      }
      const options = [];
      if (src.background !== WHITE && src.background !== DARK) options.push(['Match picture', src.background]);
      options.push(['White', WHITE], ['Dark', DARK]);
      const radios = options.map(([label, colour]) => swatch(label, colour));
      const other = swatch('Other', null);
      other.parentNode.querySelector('.logo-crop-dot').remove();
      other.parentNode.append(picker);
      picker.value = '#2563eb';
      picker.addEventListener('input', () => { other.checked = true; background = picker.value; schedule(); });
      function choose(colour) {
        background = colour;
        const match = radios.find(r => r.value.toUpperCase() === colour.toUpperCase());
        if (match) match.checked = true;
        else { picker.value = colour.toLowerCase(); other.checked = true; }
      }

      // How it looks at the sizes listings use.
      const preview = node('div', 'logo-crop-preview');
      preview.setAttribute('aria-hidden', 'true');
      preview.append(node('span', 'logo-crop-preview-label', 'Preview'));
      const previews = ['light', 'dark'].map(tone => {
        const tile = node('span', 'logo-crop-tile ' + tone);
        const c = node('canvas');
        tile.append(c);
        preview.append(tile);
        return c;
      });

      const actions = node('div', 'logo-crop-actions');
      const reset = button('logo-crop-btn quiet', 'Start again');
      const cancel = button('logo-crop-btn', 'Cancel');
      const use = button('logo-crop-btn primary', 'Use this logo');
      preview.append(reset);
      actions.append(cancel, use);

      dialog.append(heading, hint, stage, zoomRow, field, preview, actions);

      // ----- drawing -----
      const finished = canvas(SIZE, SIZE);
      let frame = 0;
      function schedule() { if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); }); }
      function draw() {
        const css = stage.clientWidth;
        if (!css) return;
        const ratio = Math.min(root.devicePixelRatio || 1, 3);
        const px = Math.round(css * ratio);
        if (screen.width !== px) { screen.width = px; screen.height = px; }
        const ctx = screen.getContext('2d');
        const pad = px * PAD, k = (px - 2 * pad) / SIZE, r = (px - 2 * pad) / 2;
        // The whole picture on its background, dimmed outside the circle.
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, px, px);
        ctx.setTransform(k, 0, 0, k, pad, pad);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(src.canvas, view.x, view.y, src.w * view.s, src.h * view.s);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = 'rgba(11, 18, 38, .62)';
        ctx.beginPath();
        ctx.rect(0, 0, px, px);
        ctx.arc(px / 2, px / 2, r, 0, Math.PI * 2);
        ctx.fill('evenodd');
        ctx.strokeStyle = 'rgba(255, 255, 255, .95)';
        ctx.lineWidth = 2 * ratio;
        ctx.beginPath();
        ctx.arc(px / 2, px / 2, r, 0, Math.PI * 2);
        ctx.stroke();

        paint(finished.getContext('2d'), src, view, background);
        for (const c of previews) {
          const size = Math.round(c.clientWidth * ratio) || 88;
          if (c.width !== size) { c.width = size; c.height = size; }
          const pctx = c.getContext('2d');
          pctx.imageSmoothingQuality = 'high';
          pctx.clearRect(0, 0, size, size);
          pctx.drawImage(finished, 0, 0, size, size);
        }
      }

      // ----- moving and zooming -----
      // Keeps the middle of the picture inside the square, so it cannot be lost off the edge.
      function keepInside() {
        const w = src.w * view.s, h = src.h * view.s;
        view.x = Math.min(SIZE - w / 2, Math.max(-w / 2, view.x));
        view.y = Math.min(SIZE - h / 2, Math.max(-h / 2, view.y));
      }
      function syncSlider() {
        slider.value = String(Math.round(1000 * Math.log(view.s / minS) / span));
        slider.setAttribute('aria-valuetext', Math.round(view.s / fit.s * 100) + '%');
      }
      // Zooms to scale s, keeping the point `at` (square coordinates, default the middle) where it is.
      function zoomTo(s, at) {
        s = Math.min(maxS, Math.max(minS, s));
        const a = at || { x: SIZE / 2, y: SIZE / 2 };
        view.x = a.x - (a.x - view.x) * s / view.s;
        view.y = a.y - (a.y - view.y) * s / view.s;
        view.s = s;
        keepInside(); syncSlider(); schedule();
      }
      // A point on the screen in square coordinates, and screen pixels per square unit.
      function toSquare(clientX, clientY) {
        const box = stage.getBoundingClientRect();
        const pad = box.width * PAD, k = (box.width - 2 * pad) / SIZE;
        return { x: (clientX - box.left - pad) / k, y: (clientY - box.top - pad) / k, k };
      }

      slider.addEventListener('input', () => zoomTo(minS * Math.exp(span * Number(slider.value) / 1000)));
      zoomOut.addEventListener('click', () => zoomTo(view.s / 1.15));
      zoomIn.addEventListener('click', () => zoomTo(view.s * 1.15));

      // Drag with a mouse or one finger; pinch with two.
      const pointers = new Map();
      let pinch = null;
      const pair = () => [...pointers.values()];
      const spread = () => { const [a, b] = pair(); return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
      stage.addEventListener('pointerdown', e => {
        if (e.button > 0) return;
        stage.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 2) pinch = { spread: spread(), s: view.s };
        stage.classList.add('dragging');
      });
      stage.addEventListener('pointermove', e => {
        const p = pointers.get(e.pointerId);
        if (!p) return;
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        p.x = e.clientX; p.y = e.clientY;
        if (pointers.size === 1) {
          const { k } = toSquare(0, 0);
          view.x += dx / k; view.y += dy / k;
          keepInside(); schedule();
        } else if (pinch && pointers.size === 2) {
          const [a, b] = pair();
          zoomTo(pinch.s * spread() / pinch.spread, toSquare((a.x + b.x) / 2, (a.y + b.y) / 2));
        }
      });
      const lift = e => {
        pointers.delete(e.pointerId);
        if (pointers.size < 2) pinch = null;
        if (!pointers.size) stage.classList.remove('dragging');
      };
      stage.addEventListener('pointerup', lift);
      stage.addEventListener('pointercancel', lift);
      stage.addEventListener('wheel', e => {
        e.preventDefault();
        zoomTo(view.s * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)), toSquare(e.clientX, e.clientY));
      }, { passive: false });
      stage.addEventListener('keydown', e => {
        const step = e.shiftKey ? 16 : 4;
        const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
        if (moves[e.key]) { view.x += moves[e.key][0]; view.y += moves[e.key][1]; keepInside(); schedule(); }
        else if (e.key === '+' || e.key === '=') zoomTo(view.s * 1.1);
        else if (e.key === '-' || e.key === '_') zoomTo(view.s / 1.1);
        else return;
        e.preventDefault();
      });

      reset.addEventListener('click', () => {
        view = Object.assign({}, fit);
        choose(src.background);
        keepInside(); syncSlider(); schedule();
      });

      // ----- open and close -----
      let result = null;
      const resize = 'ResizeObserver' in root ? new ResizeObserver(schedule) : null;
      dialog.addEventListener('close', () => {
        if (resize) resize.disconnect();
        if (frame) cancelAnimationFrame(frame);
        dialog.remove();
        resolve(result);
      });
      cancel.addEventListener('click', () => dialog.close());
      use.addEventListener('click', () => {
        result = { view: Object.assign({}, view), background };
        dialog.close();
      });

      choose(background);
      keepInside();
      syncSlider();
      document.body.append(dialog);
      dialog.showModal();
      if (resize) resize.observe(stage);
      draw();
    });
  }

  // ---------- storage ----------
  // Uploads a logo into folder/ of the bucket and returns its path.
  async function upload(client, folder, blob) {
    const ext = blob.type === 'image/png' ? 'png' : 'webp';
    const path = folder + '/' + crypto.randomUUID() + '.' + ext;
    const { error } = await client.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false });
    if (error) throw error;
    return path;
  }

  async function removeFile(client, path) {
    if (path) await client.storage.from(BUCKET).remove([path]).catch(() => {});
  }

  function url(path) {
    return typeof root.companyLogoUrl === 'function' ? root.companyLogoUrl(path) : '';
  }

  function initials(name) {
    const words = String(name || '').replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).filter(Boolean);
    return ((words[0] || '').charAt(0) + (words[1] ? words[1].charAt(0) : '')).toUpperCase();
  }

  // ---------- styles ----------
  // Selectors start with two classes so they win over pages that style every input and label.
  const STYLE = `
    .logo-pick { display: flex; align-items: center; gap: 16px; }
    .logo-pick [hidden] { display: none !important; }
    .logo-pick-tile { width: 72px; height: 72px; flex: none; display: grid; place-items: center; overflow: hidden; border-radius: 50%; border: 1px solid rgba(15, 23, 42, .14); background: #fff; color: #64748B; font-size: 20px; font-weight: 800; letter-spacing: .02em; }
    .logo-pick-tile.empty { background: #F1F5FB; border-style: dashed; }
    .logo-pick-tile img { width: 100%; height: 100%; object-fit: contain; display: block; }
    .logo-pick-body { display: grid; gap: 6px; min-width: 0; }
    .logo-pick-title { font-size: 13.5px; font-weight: 700; }
    .logo-pick-hint { font-size: 12.5px; color: #64748B; font-weight: 400; line-height: 1.4; }
    .logo-pick-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .logo-pick-status { font-size: 12.5px; font-weight: 600; color: #64748B; }
    .logo-pick-status:empty { display: none; }
    .logo-pick-status.err { color: #B91C1C; }
    .logo-pick-status.ok { color: #15803D; }
    @media (max-width: 420px) { .logo-pick { align-items: flex-start; } .logo-pick-tile { width: 60px; height: 60px; } }

    .logo-crop { box-sizing: border-box; width: min(440px, calc(100vw - 32px)); max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); overflow: auto; margin: auto; padding: 22px; border: 0; border-radius: 20px; background: #fff; color: #0B1226; font-family: inherit; box-shadow: 0 30px 80px -24px rgba(2, 6, 23, .6); }
    .logo-crop::backdrop { background: rgba(11, 18, 38, .6); }
    .logo-crop *, .logo-crop *::before, .logo-crop *::after { box-sizing: border-box; }
    .logo-crop h2 { margin: 0 0 4px; padding: 0; font-size: 19px; line-height: 1.25; font-weight: 800; letter-spacing: -.01em; color: inherit; }
    .logo-crop .logo-crop-hint { margin: 0 0 14px; font-size: 13.5px; line-height: 1.45; color: #64748B; }
    .logo-crop .logo-crop-stage { width: min(100%, clamp(200px, 36vh, 320px)); width: min(100%, clamp(200px, 36dvh, 320px)); aspect-ratio: 1; margin: 0 auto; border-radius: 16px; overflow: hidden; background: #1E293B; touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; }
    .logo-crop .logo-crop-stage.dragging { cursor: grabbing; }
    .logo-crop .logo-crop-stage:focus-visible { outline: 3px solid #2563EB; outline-offset: 3px; }
    .logo-crop .logo-crop-stage canvas { display: block; width: 100%; height: 100%; }
    .logo-crop .logo-crop-zoom { display: flex; align-items: center; gap: 10px; max-width: 320px; margin: 14px auto 0; }
    .logo-crop .logo-crop-zoom input[type=range] { flex: 1; width: auto; min-width: 0; height: 28px; margin: 0; padding: 0; border: 0; background: none; accent-color: #0B1226; outline-offset: 2px; }
    .logo-crop .logo-crop-round { width: 36px; height: 36px; flex: none; display: grid; place-items: center; margin: 0; padding: 0; border: 1px solid rgba(15, 23, 42, .2); border-radius: 50%; background: #fff; color: inherit; font: inherit; font-size: 19px; font-weight: 700; line-height: 1; cursor: pointer; }
    .logo-crop .logo-crop-round:hover { border-color: #0B1226; }
    .logo-crop .logo-crop-bg { margin: 18px 0 0; padding: 0; border: 0; min-width: 0; }
    .logo-crop .logo-crop-bg legend { margin: 0 0 8px; padding: 0; font-size: 13px; font-weight: 700; }
    .logo-crop .logo-crop-note { display: block; margin-top: 2px; font-size: 12.5px; font-weight: 400; color: #64748B; }
    .logo-crop .logo-crop-swatches { display: flex; flex-wrap: wrap; gap: 6px; }
    .logo-crop .logo-crop-swatch { position: relative; display: inline-flex; align-items: center; gap: 7px; min-height: 36px; margin: 0; padding: 5px 11px 5px 6px; border: 1px solid rgba(15, 23, 42, .16); border-radius: 99px; background: #fff; font-size: 13px; font-weight: 600; color: inherit; cursor: pointer; }
    .logo-crop .logo-crop-swatch:has(input:checked) { border-color: #0B1226; box-shadow: inset 0 0 0 1px #0B1226; }
    .logo-crop .logo-crop-swatch:has(input[type=radio]:focus-visible) { outline: 3px solid #2563EB; outline-offset: 2px; }
    .logo-crop .logo-crop-swatch input[type=radio] { position: absolute; width: 1px; height: 1px; margin: 0; opacity: 0; pointer-events: none; }
    .logo-crop .logo-crop-dot { width: 22px; height: 22px; flex: none; border-radius: 50%; border: 1px solid rgba(15, 23, 42, .22); }
    .logo-crop .logo-crop-swatch input[type=color] { order: -1; width: 24px; height: 24px; flex: none; margin: 0; padding: 0; border: 1px solid rgba(15, 23, 42, .22); border-radius: 50%; background: none; overflow: hidden; cursor: pointer; }
    .logo-crop .logo-crop-swatch input[type=color]::-webkit-color-swatch-wrapper { padding: 0; }
    .logo-crop .logo-crop-swatch input[type=color]::-webkit-color-swatch { border: 0; border-radius: 50%; }
    .logo-crop .logo-crop-swatch input[type=color]::-moz-color-swatch { border: 0; border-radius: 50%; }
    .logo-crop .logo-crop-preview { display: flex; align-items: center; gap: 10px; margin-top: 18px; }
    .logo-crop .logo-crop-preview-label { font-size: 13px; font-weight: 700; margin-right: 4px; }
    .logo-crop .logo-crop-tile { display: grid; place-items: center; width: 64px; height: 64px; border-radius: 14px; }
    .logo-crop .logo-crop-tile.light { background: #F1F5FB; }
    .logo-crop .logo-crop-tile.dark { background: #0B1226; }
    .logo-crop .logo-crop-tile canvas { display: block; width: 44px; height: 44px; border-radius: 50%; box-shadow: 0 0 0 1px rgba(15, 23, 42, .12); }
    .logo-crop .logo-crop-tile.dark canvas { box-shadow: 0 0 0 1px rgba(255, 255, 255, .18); }
    .logo-crop .logo-crop-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px; }
    .logo-crop .logo-crop-btn { min-height: 42px; margin: 0; padding: 0 18px; border: 1px solid rgba(15, 23, 42, .2); border-radius: 99px; background: #fff; color: #0B1226; font: inherit; font-size: 14px; font-weight: 700; cursor: pointer; }
    .logo-crop .logo-crop-btn:hover { border-color: #0B1226; }
    .logo-crop .logo-crop-btn.primary { background: #0B1226; border-color: #0B1226; color: #fff; }
    .logo-crop .logo-crop-btn.primary:hover { background: #1C2A52; }
    .logo-crop .logo-crop-btn.quiet { min-height: 36px; margin-left: auto; padding: 0 8px; border-color: transparent; color: #475569; font-size: 13.5px; text-decoration: underline; text-underline-offset: 3px; }
    .logo-crop .logo-crop-btn:focus-visible, .logo-crop .logo-crop-round:focus-visible { outline: 3px solid #2563EB; outline-offset: 2px; }
    @media (max-width: 420px) {
      .logo-crop { padding: 18px 16px; }
      .logo-crop .logo-crop-hint { font-size: 13px; margin-bottom: 12px; }
      .logo-crop .logo-crop-bg, .logo-crop .logo-crop-preview { margin-top: 14px; }
      .logo-crop .logo-crop-swatches { gap: 6px; }
      .logo-crop .logo-crop-swatch { min-height: 34px; padding: 4px 10px 4px 5px; font-size: 12.5px; }
      .logo-crop .logo-crop-tile { width: 54px; height: 54px; border-radius: 12px; }
      .logo-crop .logo-crop-tile canvas { width: 38px; height: 38px; }
      .logo-crop .logo-crop-actions { margin-top: 16px; }
      .logo-crop .logo-crop-actions .logo-crop-btn { flex: 1; }
    }
    /* Short screens (small phones, laptops with little height): a smaller crop area and tighter spacing,
       so the buttons stay in view. */
    @media (max-height: 720px) {
      .logo-crop { padding: 16px; }
      .logo-crop .logo-crop-hint { margin-bottom: 10px; }
      .logo-crop .logo-crop-stage { width: min(100%, clamp(180px, calc(100vh - 460px), 320px)); width: min(100%, clamp(180px, calc(100dvh - 460px), 320px)); }
      .logo-crop .logo-crop-zoom { margin-top: 10px; }
      .logo-crop .logo-crop-bg, .logo-crop .logo-crop-preview { margin-top: 12px; }
      .logo-crop .logo-crop-tile { width: 50px; height: 50px; border-radius: 12px; }
      .logo-crop .logo-crop-tile canvas { width: 36px; height: 36px; }
      .logo-crop .logo-crop-actions { margin-top: 14px; }
    }
  `;
  function addStyle() {
    if (document.getElementById('logo-pick-style')) return;
    const style = document.createElement('style');
    style.id = 'logo-pick-style';
    style.textContent = STYLE;
    document.head.appendChild(style);
  }

  // ---------- picker ----------
  let mounted = 0;
  function mount(el, options = {}) {
    addStyle();
    const opts = Object.assign({ title: 'Company logo', hint: 'PNG, JPG, WebP or SVG, up to 5 MB. You can crop it after choosing.', buttonClass: '' }, options);
    let path = opts.path || '', blob = null, preview = '', busy = false;
    // The picture picked during this visit and how it was cropped, so "Crop & adjust" starts from the
    // full-size picture rather than the small saved one.
    let original = null;

    el.classList.add('logo-pick');
    // The buttons say only "Upload logo", "Change logo", "Crop & adjust" and "Remove"; the group's name
    // says whose logo it is.
    el.setAttribute('role', 'group');
    const tile = node('span', 'logo-pick-tile');
    tile.setAttribute('aria-hidden', 'true');
    const body = node('div', 'logo-pick-body');
    const title = node('span', 'logo-pick-title', opts.title);
    title.id = 'logo-pick-title-' + (++mounted);
    el.setAttribute('aria-labelledby', title.id);
    const hint = node('span', 'logo-pick-hint', opts.hint);
    const actions = node('div', 'logo-pick-actions');
    const pick = button(opts.buttonClass);
    const adjust = button(opts.buttonClass, 'Crop & adjust');
    const clear = button(opts.buttonClass, 'Remove');
    const status = node('span', 'logo-pick-status');
    status.setAttribute('role', 'status');
    const input = node('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp,image/svg+xml,image/gif';
    input.hidden = true;
    input.tabIndex = -1;
    actions.append(pick, adjust, clear);
    body.append(title, hint, actions, status);
    el.replaceChildren(tile, body, input);

    function say(text, kind) { status.textContent = text || ''; status.className = 'logo-pick-status' + (kind ? ' ' + kind : ''); }
    function setPreview(next) { if (preview) URL.revokeObjectURL(preview); preview = next || ''; }

    function draw() {
      const src = preview || url(path);
      tile.replaceChildren();
      tile.classList.toggle('empty', !src);
      if (src) {
        const img = document.createElement('img');
        img.alt = '';
        img.src = src;
        img.addEventListener('error', () => { tile.classList.add('empty'); tile.textContent = initials(opts.name && opts.name()); });
        tile.append(img);
      } else tile.textContent = initials(opts.name && opts.name());
      const has = !!src;
      pick.textContent = has ? 'Change logo' : 'Upload logo';
      adjust.hidden = clear.hidden = !has;
      pick.disabled = adjust.disabled = clear.disabled = busy;
    }

    // Runs one action with the buttons disabled, then puts focus back on `back`.
    async function run(task, back) {
      busy = true; draw();
      try {
        await task();
      } catch (e) {
        say((e && e.message) || 'The logo could not be saved.', 'err');
      } finally {
        busy = false; draw();
        const active = document.activeElement;
        if (!active || active === document.body || el.contains(active)) (back.hidden ? pick : back).focus();
      }
    }

    // Opens the crop window and saves what comes back.
    async function crop(src, start) {
      say('');
      const chosen = await edit(src, start);
      if (!chosen) return;
      const next = await render(src, chosen.view, chosen.background);
      say('Saving…');
      const saved = opts.save ? await opts.save(next) : null;
      original = { src, view: chosen.view, background: chosen.background };
      if (saved) { path = saved; blob = null; setPreview(''); say('Logo saved.', 'ok'); }
      else { blob = next; setPreview(URL.createObjectURL(next)); say('Logo ready.', 'ok'); }
    }

    pick.addEventListener('click', () => { input.value = ''; input.click(); });
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      if (!file || busy) return;
      run(async () => {
        say('Preparing the logo…');
        await crop(await prepare(file), null);
      }, pick);
    });
    adjust.addEventListener('click', () => run(async () => {
      if (original) return crop(original.src, original);
      say('Opening the logo…');
      await crop(await prepareSaved(url(path)), null);
    }, adjust));
    clear.addEventListener('click', () => run(async () => {
      say('');
      if (path && opts.remove) await opts.remove(path);
      path = ''; blob = null; original = null; setPreview('');
      say('Logo removed.', 'ok');
    }, pick));

    draw();
    return {
      get path() { return path; },
      get blob() { return blob; },
      // Show a saved logo (or none) without saving anything, e.g. when a different listing opens in the form.
      set(next, message) { path = next || ''; blob = null; original = null; setPreview(''); say(message || '', message ? 'ok' : ''); draw(); },
      redraw: draw
    };
  }

  root.CompanyLogo = { make, prepare, edit, render, upload, removeFile, mount, url, initials, BUCKET };
})(typeof window !== 'undefined' ? window : globalThis);
