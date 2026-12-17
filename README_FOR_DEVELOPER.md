# Kompaz Help: website help chat (for the website developer)

A static chat widget that answers visitors' questions about Kompetenzen. **No backend, no API keys, no database.** All
matching runs in the visitor's browser; nothing the visitor types is sent anywhere (the conversation is kept only in the
tab's `sessionStorage`). The `site/` folder is the complete, tested build: deploy it as is.

## 1. Deploy (recommended: its own Cloudflare Pages project)

1. Cloudflare dashboard → Workers & Pages → Create → Pages → **Upload assets**. Project name e.g. `kompaz-help`.
2. Upload the **`site` folder** (the folder itself, not a zip; Cloudflare's per-file limit is 25 MiB and the largest file is 22 MB).
3. Optional: add a custom domain, e.g. `help.kompetenzen.in`.
4. Open `https://<address>/` and ask a question to check it works.

`site/_headers` sets the security headers (CSP) and caching. Cloudflare Pages applies it automatically **only when
`_headers` is at the root of the deployment**, which it is in a separate project. Keep this file.

## 2. Add the button to the website

Add one line to every page (or the shared layout), before `</body>`:

```html
<script src="https://<address>/embed.js" defer></script>
```

| Option (attribute on the script tag) | Default | Effect |
| :--- | :--- | :--- |
| `data-label="…"` | `Questions? Ask us` | Button text |
| `data-position="left"` | right | Which bottom corner |
| `data-open="1"` | off | Open the chat on page load |

- The button opens the chat in an iframe panel (full screen on phones). Nothing is loaded until it is first opened, so page
  speed is unaffected. Escape closes it.
- z-index is about 2147483000, so it sits above everything. If the **Kompaz Lite** career-chat button (`.kzl-btn`) is on the
  same page and side, this button moves itself just above it.
- **If the main website sends a Content-Security-Policy**, allow the chat's address in `script-src` (for embed.js) and
  `frame-src` (for the iframe). The chat page itself allows framing by any `https:` site (`frame-ancestors 'self' https:`).

## 3. Settings you may edit: `site/config.js`

- `whatsapp`: number with country code, digits only (`917994433342`). It's shown as a button when the chat can't answer.
- `bookingUrl`: `https://www.kompetenzen.in/career-consultation`. It's also shown when the chat can't answer.
- `models`: `'auto'` (default), `'potion'` (small model only) or `'off'` (keywords only, no model download).

**Do not edit** `kb.js` or `vectors.bin`. They're generated from the Kompetenzen team's master document, and they must
match each other (version check). When the answers change, the team sends a new `site` folder: re-upload it as a new
deployment of the same project. Usually only `kb.js` and `vectors.bin` differ.

## 4. What the browser downloads

| When | What | Size |
| :--- | :--- | :--- |
| Page load (button only) | `embed.js` | 4 KB |
| Chat opened | page, styles, answers (`kb.js`), font, logo | ~0.2 MB |
| In the background | small meaning model (`models/potion`) + `vectors.bin` | ~7.9 MB |
| In the background, good connections only | larger model (`models/Xenova/…`, transformers.js) | ~23 MB |
| With the larger model | ONNX Runtime WebAssembly from **cdn.jsdelivr.net** (version pinned by the bundled library) | ~27 MB (compressed in transfer) |

- Models are cached by the browser (`Cache-Control: immutable` plus the Cache API), so repeat visits download almost nothing.
- On 2G or with Data Saver on, no model is downloaded and the chat answers from keywords only (tested).
- jsDelivr is the only outside address used (allowed in the CSP). The runtime file is larger than Cloudflare's 25 MiB
  per-file limit, so it can't be self-hosted on Pages. If jsDelivr is unreachable, the chat carries on with the small
  model and keywords.
- **Browsers:** current Chrome, Edge, Safari 15+ and Firefox 114+ (module Web Workers). Older browsers fall back to keywords only.

## 5. Hosting it inside the main site instead (only if needed)

You can serve it from a sub-path (e.g. `kompetenzen.in/help/`); all paths are relative. Then:
- Merge the rules from `site/_headers` into the main site's headers for that path. The chat needs `script-src 'self'
  'wasm-unsafe-eval' https://cdn.jsdelivr.net blob:`, `worker-src 'self' blob:` and `connect-src 'self' https://cdn.jsdelivr.net`.
- Keep `kb.js`, `vectors.bin`, `config.js` and `help.js` at `no-cache`, and `models/`, `lib/` and `fonts/` long-cached.

## 6. Checklist after deploying

- [ ] `https://<address>/`: the welcome message and 4 suggested questions appear.
- [ ] Type "fees ethra aanu" → you get the fees answer. Type "what is the capital of France" → "Sorry, I don't have an answer…" with WhatsApp and booking buttons.
- [ ] "Need to talk to someone?" (top of the chat) shows the consultant numbers (+91 80894 94994, +91 85908 49708) to schedule a call.
- [ ] A website page with the embed line: the button appears bottom right and opens the chat; it's full screen on a phone.
- [ ] The browser console shows no red errors (in particular no "Content Security Policy" errors).

## 7. Files

| File | What it is |
| :--- | :--- |
| `index.html`, `help.js`, `help.css` | The chat page |
| `embed.js` | The website button (the only file the main site loads) |
| `config.js` | Settings (section 3) |
| `kb.js`, `vectors.bin` | Answers and meaning vectors (generated, don't edit) |
| `kz_match.js`, `kz_worker.js`, `lib/`, `models/` | Matching engine and models (shared with Kompaz Lite) |
| `fonts/`, `media/` | Lexend font, logo |
| `_headers` | Security and cache headers for Cloudflare Pages |

Third-party components: all-MiniLM-L6-v2 (Apache-2.0), Model2Vec potion-base-8M (MIT), transformers.js (Apache-2.0),
ONNX Runtime Web (MIT), Lexend font (SIL Open Font License).
