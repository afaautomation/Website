/* Kompaz Help · the website help chat. Answers only from the master document (kb.js), on the visitor's device: no AI service.
 * Every typed question: (1) safety check (Kompaz Lite's words, examples and messages), (2) the hybrid matcher (kz_match.js),
 * then one of: the answer (+ related questions) · "Did you mean" with the two closest · "not sure" + suggestions + contact. */
(function () {
  'use strict';
  var KB = window.KZH_KB, KM = window.KZMatch, CFG = window.KZH_CONFIG || {}, S = KB.settings;
  var qs = new URLSearchParams(location.search);
  var $ = function (id) { return document.getElementById(id); };
  var log = $('log'), input = $('q'), form = $('dock'), sendBtn = $('send');
  var STORE = 'kzh-chat-' + KB.version, events = [], busy = false;
  if (qs.get('embed') === '1') document.documentElement.classList.add('embed');
  $('name').textContent = S['Bot name'];
  input.placeholder = S['Input placeholder'];
  if (S.Status === 'SAMPLE') $('sample').hidden = false;

  // ------------------------------------------------------------ text: escape, then a small, safe subset of markdown
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function inline(s) {
    return esc(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\(((?:https:\/\/|mailto:|tel:)[^)\s]+)\)/g,
      function (m, t, u) { return '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + t + '</a>'; });
  }
  function md(text) {   // paragraphs, and "- " lines as a list (a lead-in line followed by bullets works too)
    return String(text).split(/\n\s*\n/).map(function (block) {
      var out = '', para = [], items = [];
      function flush() {
        if (para.length) { out += '<p>' + para.map(inline).join('<br>') + '</p>'; para = []; }
        if (items.length) { out += '<ul>' + items.map(function (l) { return '<li>' + inline(l) + '</li>'; }).join('') + '</ul>'; items = []; }
      }
      block.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).forEach(function (l) {
        if (/^- /.test(l)) { if (para.length) flush(); items.push(l.slice(2)); }
        else { if (items.length) flush(); para.push(l); }
      });
      flush();
      return out;
    }).join('');
  }

  // ------------------------------------------------------------ drawing
  function scroll() { log.scrollTop = log.scrollHeight; }
  function bubble(cls, html) { var d = document.createElement('div'); d.className = 'msg ' + cls; d.innerHTML = html; log.appendChild(d); scroll(); return d; }
  function label(text) { var d = document.createElement('div'); d.className = 'label'; d.textContent = text; log.appendChild(d); }
  function chips(list) {   // list: [{text, id} | {text, href} | {text, act}]
    if (!list.length) return;
    var box = document.createElement('div'); box.className = 'chips';
    list.forEach(function (c) {
      var el;
      if (c.href) { el = document.createElement('a'); el.href = c.href; el.target = '_blank'; el.rel = 'noopener noreferrer'; el.className = 'chip solid'; }
      else { el = document.createElement('button'); el.type = 'button'; el.className = 'chip'; el.addEventListener('click', function () { pick(c); }); }
      el.textContent = c.text; box.appendChild(el);
    });
    log.appendChild(box); scroll();
  }
  function qChips(ids) { return ids.filter(function (id) { return KB.entries[id]; }).map(function (id) { return { text: KB.entries[id].q, id: id }; }); }
  function contactChips() {
    var out = [];
    if (/^\d{8,15}$/.test(CFG.whatsapp || '')) out.push({ text: 'Message us on WhatsApp', href: 'https://wa.me/' + CFG.whatsapp });
    if (/^https:\/\//.test(CFG.bookingUrl || '')) out.push({ text: 'Book a consultation', href: CFG.bookingUrl });
    return out;
  }
  function suggested() { return S['Suggested questions'].split(',').map(function (x) { return x.trim(); }); }

  /** Each event is drawn the same way live and when the chat is restored after a refresh. */
  function draw(ev) {
    switch (ev.k) {
      case 'welcome': bubble('bot', md(S.Welcome)); chips(qChips(suggested())); break;
      case 'me': bubble('me', esc(ev.text)); break;
      case 'answer':
        var e = KB.entries[ev.id]; bubble('bot', md(e.answer));
        if (e.related.length) { label(S['Related heading']); chips(qChips(e.related)); }
        break;
      case 'ask': bubble('bot', md(S['Did you mean'])); chips(qChips(ev.ids).concat([{ text: S['Something else'], act: 'else' }])); break;
      case 'none': bubble('bot', md(S['Not sure'])); chips(qChips(suggested()).concat(contactChips())); break;
      case 'care': bubble('bot', md(KB.safety.l1.message)); break;
      case 'consult': bubble('bot', '<p>Happy to help. You can talk to our career consultant directly, or schedule a call at a time that suits you:</p>' +
        '<p><a href="tel:+918089494994">+91 80894 94994</a><br><a href="tel:+918590849708">+91 85908 49708</a></p>' +
        '<p>Call or message either number to schedule a call. Our team will be glad to guide you.</p>'); break;
      case 'crisis': bubble('bot crisis', md(KB.safety.l2.message) + (KB.safety.l2.after ? '<p>' + inline(KB.safety.l2.after) + '</p>' : '')); break;
    }
  }
  function add(ev) { events.push(ev); draw(ev); react(ev); try { sessionStorage.setItem(STORE, JSON.stringify(events.slice(-60))); } catch (e) { } }

  // ------------------------------------------------------------ KOMPAZ, the lion in the header (kompaz/kompaz-window.js)
  // Pure decoration: if he can't load, the header just shows the logo and the chat works the same.
  var lion = null, lionReady = null;
  if (window.KompazWindow && $('mascot')) {
    lionReady = window.KompazWindow.mount($('mascot'), { scale: 1, name: false, open: false, base: 'kompaz/' })
      .then(function (k) { lion = k; return k.open(); })   // jelly-opens, pops in, waves
      .catch(function () { $('mascot').innerHTML = ''; $('mascot').hidden = true; });
  }
  /** Face + optional gesture, then his mouth moves for a moment (capped, so long answers don't keep him talking). */
  function speak(text, face, move) {
    if (!lion) return;
    lion.think(false);
    lion.setExpression(face);
    var talk = function () { return lion.talk(Math.min(4500, Math.max(900, String(text).length / 14 * 1000))); };
    (move ? lion.play(move).then(talk) : talk()).then(function () { if (!busy) lion.setExpression('default'); });
  }
  /** How he reacts to each new message (not to messages restored after a refresh). */
  function react(ev) {
    if (!lion) { if (lionReady && ev.k === 'welcome') lionReady.then(function () { react(ev); }); return; }
    switch (ev.k) {
      case 'welcome': speak(S.Welcome, 'happy'); break;
      case 'me': lion.setExpression('focused'); lion.think(true); break;   // hand on chin while the answer is found
      case 'answer': speak(KB.entries[ev.id].answer, 'happy', 'present'); break;
      case 'ask': speak(S['Did you mean'], 'curious', 'nod'); break;
      case 'none': speak(S['Not sure'], 'sorry', 'shrug'); break;
      case 'consult': speak('Happy to help. Call our career consultant to schedule a call.', 'happy', 'nod'); break;
      case 'care': case 'crisis': speak(ev.k === 'care' ? KB.safety.l1.message : KB.safety.l2.message, 'empathetic'); break;
    }
  }
  input.addEventListener('input', function () { if (lion && !busy) lion.setExpression(input.value ? 'curious' : 'default'); });
  // the website's chat button was clicked again: say hello
  window.addEventListener('message', function (e) {
    if (e.origin === location.origin && e.data && e.data.kzh === 'open' && lion) lion.play('wave');
  });

  // ------------------------------------------------------------ the meaning models (Kompaz Lite's Web Worker), loaded on open
  var worker = null, ready = { potion: false, minilm: false }, failed = {}, tier = 'off', pending = {}, encId = 0, waiters = [];
  function chooseTier() {
    var c = navigator.connection || {}, mode = qs.get('models') || CFG.models || 'auto';
    if (mode === 'off' || c.saveData || /(^|-)2g$/.test(c.effectiveType || '')) return 'off';
    if (mode === 'potion' || c.effectiveType === '3g') return 'potion';
    return 'all';
  }
  function allReady() { return tier === 'off' || ((ready.potion || failed.potion) && (tier !== 'all' || ready.minilm || failed.minilm)); }
  function startModels() {
    tier = chooseTier();
    if (tier === 'off') return;
    try { worker = new Worker('kz_worker.js', { type: 'module' }); } catch (e) { tier = 'off'; return; }
    worker.onmessage = function (e) {
      var m = e.data || {};
      if (m.type === 'ready') (m.models || []).forEach(function (k) { ready[k] = true; });
      else if (m.type === 'error') failed[m.model] = true;
      else if (m.type === 'vecs' && pending[m.id]) { pending[m.id](m); delete pending[m.id]; }
      if (m.type !== 'vecs') waiters.splice(0).forEach(function (f) { f(); });
    };
    worker.onerror = function () { failed.potion = failed.minilm = true; waiters.splice(0).forEach(function (f) { f(); }); };
    worker.postMessage({ type: 'load', tier: tier });
  }
  function waitModels(ms) {   // the first question may arrive while the models load: wait a little, never long
    return new Promise(function (res) {
      if (allReady()) return res();
      var done = false, t = setTimeout(function () { done = true; res(); }, ms);
      waiters.push(function check() { if (done) return; if (allReady()) { done = true; clearTimeout(t); res(); } else waiters.push(check); });
    });
  }
  function encode(text) {
    if (!worker || !(ready.potion || ready.minilm)) return Promise.resolve({});
    return new Promise(function (res) {
      var id = ++encId, t = setTimeout(function () { delete pending[id]; res({}); }, 8000);
      pending[id] = function (m) { clearTimeout(t); res({ potion: m.potion || null, minilm: m.minilm || null }); };
      worker.postMessage({ type: 'encode', id: id, text: text });
    });
  }
  var matcher = null;
  function getMatcher() {
    if (matcher) return Promise.resolve(matcher);
    var p = tier === 'off' ? Promise.resolve(null) :
      fetch('vectors.bin').then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(function (b) { var x = KM.readBanks(b); return x.version === KB.version ? x : null; }).catch(function () { return null; });
    return p.then(function (banks) { matcher = KM.create(KB, banks || {}, KB.match); return matcher; });
  }

  // ------------------------------------------------------------ answering
  var lastDecision = null;
  function typing() { var d = bubble('bot typing', '<i></i><i></i><i></i>'); d.setAttribute('aria-label', 'Typing'); return d; }
  function answerTyped(text) {
    busy = true; sendBtn.disabled = true;
    add({ k: 'me', text: text });
    var dots = typing(), t0 = Date.now();
    return Promise.all([getMatcher(), waitModels(6000)]).then(function (r) {
      var m = r[0];
      return encode(text).then(function (vecs) {
        var sig = m.signals(vecs), level = m.safety(text, vecs, sig), res = m.rank(text, vecs, {}, sig);
        return new Promise(function (ok) { setTimeout(ok, Math.max(0, 450 - (Date.now() - t0))); }).then(function () {
          dots.remove();
          lastDecision = { level: level, decision: res.decision, top: res.top && res.top.id, second: res.second && res.second.id, used: res.used };
          if (level === 2) return add({ k: 'crisis' });
          if (level === 1) add({ k: 'care' });
          if (res.decision === 'confident') add({ k: 'answer', id: res.top.id });
          else if (res.decision === 'ask') add({ k: 'ask', ids: [res.top.id, res.second.id] });
          else add({ k: 'none' });
        });
      });
    }).catch(function () { dots.remove(); add({ k: 'none' }); })
      .then(function () { busy = false; sendBtn.disabled = false; });
  }
  function pick(c) {
    if (busy) return;
    if (c.act === 'else') { add({ k: 'me', text: c.text }); add({ k: 'none' }); return; }
    add({ k: 'me', text: c.text }); add({ k: 'answer', id: c.id });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var t = input.value.trim(); if (!t || busy) return;
    input.value = ''; answerTyped(t);
  });
  $('helpme').addEventListener('click', function () { add({ k: 'consult' }); });
  $('restart').addEventListener('click', function () {
    events = []; log.innerHTML = ''; try { sessionStorage.removeItem(STORE); } catch (e) { }
    if (lion) lion.play('wave');
    add({ k: 'welcome' }); input.focus();
  });

  // ------------------------------------------------------------ start: restore the chat after a refresh, or welcome
  var saved = null; try { saved = JSON.parse(sessionStorage.getItem(STORE) || 'null'); } catch (e) { }
  if (saved && saved.length) {   // redrawn at once, without the fade-in, and opened at the latest message
    events = saved; log.style.scrollBehavior = 'auto'; log.classList.add('restored'); saved.forEach(draw);
    scroll(); log.style.scrollBehavior = ''; setTimeout(function () { log.classList.remove('restored'); }, 50);
  } else add({ k: 'welcome' });
  startModels();

  // for the browser test
  window.__kzh = { ask: answerTyped, state: function () { return { ready: ready, tier: tier, last: lastDecision, events: events.slice() }; } };
})();
