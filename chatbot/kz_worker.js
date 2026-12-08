/* Kompaz Lite · the meaning models, in a Web Worker so the chat never freezes while they load or run.
 * Loads potion (small, ~8 MB) first, then MiniLM (~23 MB) when the page asks for it. Both are cached by the browser after the
 * first visit. Messages: {type:'load', tier:'potion'|'all'} → {type:'ready', models:[…]} · {type:'encode', id, text} →
 * {type:'vecs', id, potion, minilm} (only the models that are ready; never waits for a model still loading). */
import './kz_match.js';
const KZMatch = self.KZMatch;
const BASE = new URL('./', self.location.href).href;
const CACHE = 'kzl-models-v1';
let potion = null, minilm = null, loading = {};

async function cachedFetch(url) {
  try {
    const c = await caches.open(CACHE);
    const hit = await c.match(url);
    if (hit) return hit;
    const r = await fetch(url);
    if (r.ok) await c.put(url, r.clone());
    return r;
  } catch (e) { return fetch(url); }
}

async function loadPotion() {
  const [meta, emb, scale] = await Promise.all([
    cachedFetch(BASE + 'models/potion/vocab.json').then(r => r.json()),
    cachedFetch(BASE + 'models/potion/emb.i8').then(r => r.arrayBuffer()),
    cachedFetch(BASE + 'models/potion/scale.f32').then(r => r.arrayBuffer())
  ]);
  potion = KZMatch.makePotion(meta, new Int8Array(emb), new Float32Array(scale));
}

async function loadMiniLM() {
  const T = await import('./lib/transformers.min.js');
  // The models are served by THIS website (site/models), presented to the library as its "model hub". (Its "local model"
  // setting skips the tokenizer files in the browser in transformers.js 4.3.) No other site is asked for a model.
  T.env.allowLocalModels = false;
  T.env.allowRemoteModels = true;
  T.env.remoteHost = BASE + 'models/';
  T.env.remotePathTemplate = '{model}/';
  T.env.useBrowserCache = true;
  if (T.env.backends && T.env.backends.onnx && T.env.backends.onnx.wasm) T.env.backends.onnx.wasm.numThreads = 1;
  const ex = await T.pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', { dtype: 'q8', device: 'wasm' });
  await ex('warm up', { pooling: 'mean', normalize: true });
  minilm = async text => Float32Array.from((await ex(text, { pooling: 'mean', normalize: true })).data);
}

function ready() { self.postMessage({ type: 'ready', models: [potion && 'potion', minilm && 'minilm'].filter(Boolean) }); }

self.onmessage = async (e) => {
  const m = e.data || {};
  if (m.type === 'load') {
    if (!loading.potion) loading.potion = loadPotion().then(ready, err => self.postMessage({ type: 'error', model: 'potion', error: String(err) }));
    if (m.tier === 'all' && !loading.minilm) {
      loading.minilm = loading.potion.then(loadMiniLM).then(ready, err => self.postMessage({ type: 'error', model: 'minilm', error: String(err) + ' | ' + (err && err.stack || '').slice(0, 900) }));
    }
  } else if (m.type === 'encode') {
    const t0 = performance.now(), out = { type: 'vecs', id: m.id, potion: null, minilm: null };
    try { if (potion) out.potion = potion.encode(m.text); } catch (err) { }
    try { if (minilm) out.minilm = await minilm(m.text); } catch (err) { }
    out.ms = Math.round(performance.now() - t0);
    self.postMessage(out);
  }
};
