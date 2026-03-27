# Glowing Hands

**Your webcam. Your hands. Anime superpowers.**

Move your hands in front of the camera and watch them transform into neon-glowing cyberpunk weapons — complete with Chidori lightning, Rasengan energy spheres, and a jutsu clash detector. No downloads, no installs, just open and go.

---

## What does it do?

It tracks your hands in real-time using AI (MediaPipe) and overlays insane visual effects on top of your camera feed. Think Iron Man's HUD meets Naruto.

### The Jutsu

| Gesture | Hand | What Happens |
|---------|------|-------------|
| Make a fist (hold) | Left | **CHIDORI** — Purple lightning crackles around your palm |
| Open palm (hold) | Right | **RASENGAN** — Orange energy sphere spirals above your hand |
| Both at once | Both | **JUTSU CLASH** — Screen shakes. Things get intense. |

### Other Tricks

| Gesture | Effect |
|---------|--------|
| Pinch (thumb + index) | Lightning sparks between your fingers |
| Point (index finger) | Laser beam shoots from your fingertip |
| Peace sign | Chime sound + visual feedback |
| Open palm (quick) | Pulse wave radiates from your hand |
| Fist (quick) | Energy implosion |

### More Features

- **Neon hand skeleton** — Glowing lines track all 21 joints per hand
- **Speed-reactive colors** — Move slow = cool blue/purple. Move fast = hot pink/orange
- **Particle trails** — Every fingertip leaves a trail of sparks
- **Light painting** — Draw in the air with your index finger (toggle with button)
- **Theremin** — Two hands control pitch and volume of a synth (toggle sound first)
- **Combat log** — Top-right HUD shows active jutsu status in real-time

---

## Try It

1. Open `index.html` in **Chrome** or **Edge**
2. Allow camera access
3. Hold your hands up
4. Go full Naruto

> Needs a webcam. Works on desktop and laptop. Best in a well-lit room.

### Run locally

```bash
# Any simple HTTP server works (ES modules need one)
python3 -m http.server 8080
# Then open http://localhost:8080
```

---

## Tech Stack

Zero dependencies. Zero build tools. Just vanilla web tech.

- **MediaPipe Hands** — Google's hand tracking ML model (runs in browser)
- **HTML5 Canvas 2D** — All rendering via canvas composite operations
- **Web Audio API** — Synthesized sounds for jutsu and theremin
- **Vanilla JS (ES Modules)** — ~2100 lines across 9 files

---

## Project Structure

```
├── index.html          # Entry point
├── css/style.css       # Cyberpunk UI theme
├── js/
│   ├── app.js          # Main loop — ties everything together
│   ├── handTracker.js  # MediaPipe setup + landmark smoothing
│   ├── renderer.js     # Neon skeleton drawing
│   ├── particles.js    # Fingertip particle system
│   ├── jutsu.js        # Chidori & Rasengan effects
│   ├── gestures.js     # Gesture detection engine
│   ├── lightPainter.js # Air-drawing mode
│   ├── sounds.js       # Web Audio synth + SFX
│   └── utils.js        # Math helpers, color system, constants
```

---

## Behind the Scenes

**How does it track hands with no special hardware?**

MediaPipe Hands uses two neural networks:
1. A **palm detector** finds the hand in the video frame
2. A **landmark model** predicts 21 3D points (wrist, knuckles, fingertips) per hand

All inference runs client-side in your browser using WebAssembly + GPU. Nothing is sent to any server.

**How are the effects rendered?**

No WebGL, no Three.js — just Canvas 2D with tricks:
- `globalCompositeOperation: 'screen'` makes effects blend with the camera like real light
- Multi-pass drawing (wide dim stroke + thin bright stroke) fakes glow without expensive `shadowBlur`
- Radial gradients create the energy ball cores
- Fractal midpoint displacement generates the lightning arcs

---

## License

MIT — do whatever you want with it.

---

*Built with mass amounts of chakra and mass amounts of Claude.*
