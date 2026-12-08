# KOMPAZ chatbot window kit

KOMPAZ is the Kompetenzen pixel-art lion. This kit puts him in his floating "liquid glass" window for the website chatbot. It includes only the part of him that shows inside the window, with his faces and hand gestures.

- No dependencies or build step, and it works in plain HTML, React, Vue and so on.
- About 230 KB in total. The sprite sheet is a 190 KB indexed PNG.
- The pixels stay crisp at any size, because frames are drawn on a canvas with smoothing off.

**Start here:** open `demo.html` in a browser. Double-clicking works, and you don't need a server. The demo has every face and gesture as a button, and a working mock chat in the bottom-right corner.

## Files

| File | What it is |
|---|---|
| `kompaz-window.js` | The player: window, glass, animation clock and API (about 18 KB, not minified). |
| `kompaz-window-data.js` | Frame data, generated. Don't edit it. |
| `kompaz-window-sheet.png` | All 756 frames at 1× (124 × 100 px each). |
| `kompaz-still-x4.png` | One static image (default face, transparent). Use it as a no-JS fallback or for social previews. |
| `demo.html` | A playground and a chatbot example. |

Upload the first three files to the **same folder**, for example `/kompaz/`.

## Embed

```html
<div id="kompaz"></div>
<script src="/kompaz/kompaz-window.js"></script>
<script>
  KompazWindow.mount(document.getElementById('kompaz'), { scale: 2 }).then(function (k) {
    k.open(); // jelly-opens the window, pops him in, waves
  });
</script>
```

The player loads `kompaz-window-data.js` and the PNG from its own folder. If the files live somewhere else, pass `base: '/path/to/kompaz/'`.

You can also mount without code by adding `data-kompaz-window` to an element:

```html
<div data-kompaz-window data-scale="1" data-facing="left" data-name="false"></div>
```

### Options for `mount(el, options)`

| Option | Default | Notes |
|---|---|---|
| `scale` | `2` | CSS px per art pixel. The element is `124·scale × 100·scale` px: 1 → 124 × 100, 2 → 248 × 200, 3 → 372 × 300. Whole numbers look sharpest. |
| `facing` | `'right'` | `'left'` mirrors him. Point him toward the chat or content he's pointing at. |
| `name` | `'KOMPAZ'` | The name plate under the window. Pass `false` to hide it, for example on a small launcher. |
| `role` | `'career guide'` | Second, serif-italic part of the name plate. |
| `open` | `true` | `false` starts hidden. Call `k.open()` later. |
| `base` | the script's folder | Where the data file and PNG live. |

### Layout notes

- **Headroom above the glass.** The glass window is the bottom 84 of the 100 art px. The top 16 px are empty on purpose: his cap, the idea bulb and the sparkles pop out above the glass. Don't clip the element (`overflow: hidden`) on a parent that's tight around it.
- **Name plate.** It hangs below the element (about `10·scale` px). Leave room for it, or hide it with `name: false`.
- **Fonts.** The name plate uses `Poppins` / `Inter Tight` with a serif-italic accent (`Instrument Serif`) when the site has them, and system fonts otherwise. To override, set CSS variables `--kzw-sans` and `--kzw-serif` on the element.

## API

`mount()` resolves with a player `k`. It's also available as `element.kompaz`.

```js
k.setExpression('happy');   // resting face; stays until changed
k.play('thumbsUp');         // one-shot gesture, then back to idle. Returns a Promise.
k.play('cheer', { duration: 2000 });  // a looping clip for 2 s
k.play('waveLoop', { loop: true });   // loops until k.stop()
k.stop();

k.think(true);              // hand-on-chin loop while you wait for the AI reply
k.think(false);

k.talk(true);               // mouth moves while the reply streams in
k.talk(false);
k.say(replyText);           // talks for as long as the text takes to read (~14 chars/s). Returns a Promise.

k.setFacing('left');        // or 'right'
k.open();  k.close();       // animated open (pop-in + wave) / close (poof + collapse)
k.destroy();
```

**Faces (19):** `default`, `happy`, `excited`, `wink`, `focused`, `thinking`, `surprised`, `confident`, `laughing`, `proud`, `curious`, `determined`, `empathetic`, `concerned`, `starstruck`, `cheeky`, `shy`, `sorry`, `relieved`.
He blinks on his own in every face.

**Gestures:** `wave`, `waveLoop`, `thumbsUp`, `point`, `present` (open hand toward something), `clap`, `fistPump`, `nod`, `headShake`, `shrug`, `think`, `highFive`, `handshake`, `checkWatch`, `bow`, `lookAround`.

**Emotions:** `laugh`, `cheer`, `surprised`, `sigh`, `nervous`, `excited`, `idea` (light bulb).

Loops (`waveLoop`, `clap`, `think`, `handshake`, `lookAround`, `laugh`, `cheer`, `nervous`, `excited`) run for 2.4 s unless you pass `duration` or `loop: true`. All the others are one-shots.

**Talking:** these faces have their own talking mouths: `default`, `happy`, `excited`, `confident`, `empathetic`, `concerned`, `curious`. Any other face talks with the closest of these. For example, `wink` talks as `happy`.

## Suggested chatbot wiring

| Moment | Call |
|---|---|
| Chat opens | `k.open()` (waves on arrival) |
| Greeting shown | `k.say(greeting)` |
| User is typing | `k.setExpression('curious')` |
| Waiting for the AI | `k.setExpression('focused'); k.think(true)` |
| Reply arrives | `k.think(false); k.say(reply)`, or `k.talk(true)` … `k.talk(false)` while streaming |
| Good news / done | `k.play('thumbsUp')` or `k.play('cheer')` |
| Explaining options | `k.play('present')` (face him toward the content) |
| Pointing at the input or a link | `k.setFacing(...)` then `k.play('point')` |
| Can't answer / error | `k.setExpression('sorry'); k.play('shrug')` |
| Chat closes | `k.close()` |

`demo.html` does exactly this. Copy from its bottom `<script>`.

## Behaviour

- **Timing.** Animation steps at 15 fps, the art's native rate. It pauses when the element is off screen or the tab is hidden.
- **Reduced motion.** With `prefers-reduced-motion: reduce` it shows still frames only (no blinking, talking or glint). Faces still change, and a gesture shows its key pose for 1.5 s.
- **Accessibility.** The element gets `role="img"` and an `aria-label`. You can override both.
- **Browser support.** All modern browsers. The glass blur uses `backdrop-filter`. Without it, the glass is still a soft white panel.

## Brand rules (please keep)

- Never stretch him to a different aspect ratio, rotate him or blur him. Use `scale` to resize.
- Keep the colours as they are. The art uses the Kompetenzen palette.
- Chatbot copy: don't promise jobs, placements, interviews or salaries.

## Regenerating

The frames come from the KOMPAZ mascot project (`Pixel Mascot video template`):

```bash
npx tsx scripts/chatbot-export.ts --out "../KOMPAZ Chatbot Window Kit"
python tools/index_png.py "../KOMPAZ Chatbot Window Kit/kompaz-window-sheet.png"
```
