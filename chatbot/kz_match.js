/* Kompaz Lite · the matching core (no AI service: everything runs on the visitor's device).
 * Three signals are combined (the "hybrid" tested on 2 Dec 2026):
 *   1. keywords  — the cards' keyword and Manglish lists (exact words, fast, works with no download)
 *   2. potion    — Model2Vec potion-base-8M static embeddings (meaning, ~8 MB)
 *   3. minilm    — all-MiniLM-L6-v2 sentence embeddings (meaning, ~23 MB, computed in a Web Worker)
 * Each signal gives every card a score; scores are scaled 0..1 per message and added. Signals that are not loaded yet
 * (slow connection) are simply left out. The safety check runs first and separately.
 * Used by the website (window.KZMatch) and by the build tests in Node (module.exports), so both run the same code. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KZMatch = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ------------------------------------------------------------------ text helpers
  function norm(s) {
    return ' ' + String(s || '').toLowerCase()
      .replace(/[‘’ʼ`]/g, "'").replace(/[“”]/g, '"')
      .normalize('NFKD').replace(/[̀-ͯ]/g, '')
      .replace(/(\d)\s*%/g, '$1 %').replace(/'/g, '')
      .replace(/[^a-z0-9+% ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  }
  /** Phrase hits: a phrase counts once, weighted by its number of words (longer phrases are more specific). */
  function hits(n, phrases) {
    var s = 0;
    for (var i = 0; i < phrases.length; i++) {
      var p = phrases[i];
      if (p.n && n.indexOf(p.n) !== -1) s += p.w;
    }
    return s;
  }
  function prepPhrases(list) {
    return (list || []).map(function (k) { var n = norm(k); return { n: n.length > 2 ? n : '', w: n.trim().split(' ').length }; });
  }

  // ------------------------------------------------------------------ Model2Vec (potion) encoder: BERT WordPiece + mean
  var PUNCT = /[\p{P}\p{S}]/u;
  function isPunct(ch) {
    var c = ch.charCodeAt(0);
    return (c >= 33 && c <= 47) || (c >= 58 && c <= 64) || (c >= 91 && c <= 96) || (c >= 123 && c <= 126) || PUNCT.test(ch);
  }
  function isCJK(c) {
    return (c >= 0x4E00 && c <= 0x9FFF) || (c >= 0x3400 && c <= 0x4DBF) || (c >= 0x20000 && c <= 0x2A6DF) || (c >= 0x2A700 && c <= 0x2B73F) ||
      (c >= 0x2B740 && c <= 0x2B81F) || (c >= 0x2B820 && c <= 0x2CEAF) || (c >= 0xF900 && c <= 0xFAFF) || (c >= 0x2F800 && c <= 0x2FA1F);
  }
  /** The Hugging Face BertNormalizer + BertPreTokenizer: clean, lower case, strip accents, split on spaces and punctuation. */
  function basicTokens(text) {
    var out = '', s = String(text || '');
    for (var i = 0; i < s.length; i++) {
      var ch = s[i], c = s.codePointAt(i);
      if (c > 0xFFFF) { ch = String.fromCodePoint(c); i++; }
      if (c === 0 || c === 0xFFFD || (/[\p{Cc}\p{Cf}]/u.test(ch) && !/[\t\n\r]/.test(ch))) continue;
      if (/\s/.test(ch)) { out += ' '; continue; }
      if (isCJK(c)) { out += ' ' + ch + ' '; continue; }
      out += ch;
    }
    out = out.toLowerCase().normalize('NFD').replace(/\p{Mn}/gu, '');
    var words = out.split(/\s+/).filter(Boolean), toks = [];
    words.forEach(function (w) {
      var cur = '';
      for (var j = 0; j < w.length; j++) {
        var ch = w[j], cp = w.codePointAt(j);
        if (cp > 0xFFFF) { ch = String.fromCodePoint(cp); j++; }
        if (isPunct(ch)) { if (cur) toks.push(cur); toks.push(ch); cur = ''; } else cur += ch;
      }
      if (cur) toks.push(cur);
    });
    return toks;
  }
  function makePotion(meta, emb, scale) {
    var vocab = new Map(); meta.vocab.forEach(function (t, i) { vocab.set(t, i); });
    var dim = meta.dim, prefix = meta.prefix || '##', maxChars = meta.maxChars || 100;
    function wordpiece(word, ids) {
      if (Array.from(word).length > maxChars) return;   // [UNK]: dropped, as Model2Vec does
      var start = 0, pieces = [];
      while (start < word.length) {
        var end = word.length, found = -1;
        while (start < end) {
          var sub = word.slice(start, end); if (start > 0) sub = prefix + sub;
          if (vocab.has(sub)) { found = vocab.get(sub); break; }
          end--;
        }
        if (found < 0) return;   // the whole word becomes [UNK]: dropped
        pieces.push(found); start = end;
      }
      for (var i = 0; i < pieces.length; i++) ids.push(pieces[i]);
    }
    function ids(text) { var out = []; basicTokens(text).forEach(function (w) { wordpiece(w, out); }); return out.slice(0, 512); }
    function encode(text) {
      var t = ids(text); if (!t.length) return null;
      var v = new Float32Array(dim);
      for (var k = 0; k < t.length; k++) { var r = t[k], off = r * dim, sc = scale[r]; for (var d = 0; d < dim; d++) v[d] += emb[off + d] * sc; }
      var nrm = 0; for (var d2 = 0; d2 < dim; d2++) { v[d2] /= t.length; nrm += v[d2] * v[d2]; }
      nrm = Math.sqrt(nrm) || 1; for (var d3 = 0; d3 < dim; d3++) v[d3] /= nrm;
      return v;
    }
    return { encode: encode, ids: ids, dim: dim };
  }

  // ------------------------------------------------------------------ vector banks (the cards' example messages)
  /** bank = { dim, owners: [id per vector], data: Int8Array (vectors * 127) } → best cosine per owner id */
  function bestPerOwner(vec, bank) {
    var out = {}, dim = bank.dim, data = bank.data, n = bank.owners.length;
    for (var i = 0; i < n; i++) {
      var off = i * dim, s = 0;
      for (var d = 0; d < dim; d++) s += data[off + d] * vec[d];
      s /= 127;
      var o = bank.owners[i];
      if (out[o] === undefined || s > out[o]) out[o] = s;
    }
    return out;
  }

  // ------------------------------------------------------------------ the matcher
  var SETTINGS = {
    askMargin: 0.15,          // ask "X or Y?" when the top two are within 15 % of the top score
    groupBoost: 0.15,         // the visitor's group: a small lift for its cards
    boxBoost: 0.75,           // the problem box the visitor chose
    noMatch: { minilm: 0.30, potion: 0.30 },   // below these (and no keyword), Kompaz says it is not sure
    // safety: level 2 by meaning needs both models (each at least `both`) or one model very sure (`alone`); a message only
    // somewhat close to a crisis example (`zone`) gets level 1, which also shows the helpline number
    safety: { l2: { both: { minilm: 0.58, potion: 0.58 }, alone: { minilm: 0.72, potion: 0.75 } },
              zone: { minilm: 0.47, potion: 0.50 }, l1: { minilm: 0.55, potion: 0.60 } }
  };

  function create(kb, banks, settings) {
    var S = Object.assign({}, SETTINGS, settings || {});
    var ids = Object.keys(kb.cards);
    var kw = {}; ids.forEach(function (id) { var c = kb.cards[id]; kw[id] = prepPhrases((c.keywords || []).concat(c.manglish || [])); });
    var safeKw = { 2: prepPhrases(kb.safety.l2.words), 1: prepPhrases(kb.safety.l1.words) };

    function signals(vecs) {   // per-card best cosine for each loaded model
      var out = {};
      ['minilm', 'potion'].forEach(function (m) { if (vecs && vecs[m] && banks && banks[m]) out[m] = bestPerOwner(vecs[m], banks[m]); });
      return out;
    }

    /** 2 = crisis (stop and show the helpline), 1 = distress (a caring line, then carry on), 0 = none */
    function safety(text, vecs, sig) {
      var n = norm(text);
      if (hits(n, safeKw[2]) > 0) return 2;
      sig = sig || signals(vecs);
      var ms = Object.keys(sig), Z = S.safety, l1 = false;
      var s2 = {}; ms.forEach(function (m) { s2[m] = sig[m].SAFE2 || 0; });
      var both = ms.length === 2 && ms.every(function (m) { return s2[m] >= Z.l2.both[m]; });
      var alone = ms.some(function (m) { return s2[m] >= Z.l2.alone[m]; });
      if (both || alone) return 2;
      ms.forEach(function (m) {
        if (s2[m] >= Z.zone[m] || (sig[m].SAFE1 || 0) >= Z.l1[m]) l1 = true;
      });
      if (l1 || hits(n, safeKw[1]) > 0) return 1;
      return 0;
    }

    function scale01(obj) {
      var vals = ids.map(function (id) { return obj[id] || 0; });
      var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
      var out = {}; ids.forEach(function (id, i) { out[id] = hi > lo ? (vals[i] - lo) / (hi - lo) : 0; });
      return out;
    }

    /** ctx = { group, box }  →  { ranked, decision: 'confident' | 'ask' | 'none', top, second, used, raw } */
    function rank(text, vecs, ctx, sig) {
      ctx = ctx || {};
      var n = norm(text), used = [], total = {};
      ids.forEach(function (id) { total[id] = 0; });
      var k = {}; ids.forEach(function (id) { k[id] = hits(n, kw[id]); });
      var kmax = Math.max.apply(null, ids.map(function (id) { return k[id]; }));
      if (kmax > 0) { var ks = scale01(k), kwW = S.keywordWeight || 1; ids.forEach(function (id) { total[id] += ks[id] * kwW; }); used.push('keywords'); }
      sig = sig || signals(vecs);
      var best = {};
      Object.keys(sig).forEach(function (m) {
        var per = {}; ids.forEach(function (id) { per[id] = sig[m][id] || 0; });
        best[m] = Math.max.apply(null, ids.map(function (id) { return per[id]; }));
        var sc = scale01(per); ids.forEach(function (id) { total[id] += sc[id]; }); used.push(m);
      });
      var weak = kmax === 0 && Object.keys(best).every(function (m) { return best[m] < S.noMatch[m]; });
      var textless = !n.trim();
      if (ctx.group) ids.forEach(function (id) { if ((kb.cards[id].groups || []).indexOf(ctx.group) !== -1) total[id] += S.groupBoost; });
      if (ctx.box && total[ctx.box] !== undefined) total[ctx.box] += S.boxBoost;
      var ranked = ids.map(function (id) { return { id: id, score: total[id] }; }).sort(function (a, b) { return b.score - a.score; });
      var top = ranked[0], second = ranked[1], decision;
      if (textless || (used.length === 0)) decision = ctx.box ? 'confident' : 'none';
      else if (weak && !ctx.box) decision = 'none';
      else if (ctx.box && top.id !== ctx.box) { decision = 'ask'; second = { id: ctx.box, score: total[ctx.box] }; }
      else if (ctx.box) decision = 'confident';   // the words agree with the box the visitor chose
      else decision = (top.score - second.score) < S.askMargin * Math.max(top.score, 1e-9) ? 'ask' : 'confident';
      if (decision === 'confident' && ctx.box && (textless || used.length === 0)) top = { id: ctx.box, score: total[ctx.box] };
      return { ranked: ranked, decision: decision, top: top, second: second, used: used, weak: weak, raw: { keywords: k, best: best } };
    }

    return { rank: rank, safety: safety, signals: signals, settings: S };
  }

  /** Decode the vectors file written by the build: [header JSON length (uint32)][header JSON][int8 data per model] */
  function readBanks(buf) {
    var dv = new DataView(buf), len = dv.getUint32(0, true);
    var head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len)));
    var out = {}, off = 4 + len;
    Object.keys(head.models).forEach(function (m) {
      var h = head.models[m], size = h.dim * head.owners.length;
      out[m] = { dim: h.dim, owners: head.owners, data: new Int8Array(buf, off, size) };
      off += size;
    });
    out.version = head.version; out.sources = head.sources;
    return out;
  }

  /** A matcher for the goal areas (master document Part 10): the same hybrid, over the 'AREA:<name>' vectors. */
  function createAreas(kb, banks, settings) {
    var cards = {};
    Object.keys(kb.goalAreas || {}).forEach(function (n) { cards['AREA:' + n] = { keywords: kb.goalAreas[n].keywords, manglish: kb.goalAreas[n].manglish, groups: [] }; });
    var m = create({ cards: cards, safety: kb.safety }, banks, settings);
    return {
      rank: function (text, vecs) {
        var r = m.rank(text, vecs, {});
        var strip = function (x) { return x ? { id: x.id.replace(/^AREA:/, ''), score: x.score } : x; };
        return { decision: r.decision, top: strip(r.top), second: strip(r.second), ranked: r.ranked.map(strip), used: r.used };
      }
    };
  }

  return { norm: norm, hits: hits, basicTokens: basicTokens, makePotion: makePotion, bestPerOwner: bestPerOwner,
           create: create, createAreas: createAreas, readBanks: readBanks, SETTINGS: SETTINGS };
});
