// ─── Glowing Hands — Main Application ───

import { HandTracker } from './handTracker.js';
import { HandRenderer } from './renderer.js';
import { ParticleSystem } from './particles.js';
import { LightPainter } from './lightPainter.js';
import { detectGesture, GestureHoldTracker } from './gestures.js';
import { ChidoriEffect, RasenganEffect } from './jutsu.js';
import { SoundEngine } from './sounds.js';
import { SpeedTracker, speedToColor, speedToHue, FINGERTIP_IDS } from './utils.js';

// ─── DOM Elements ───
const canvas = document.getElementById('mainCanvas');
const paintCanvas = document.getElementById('paintCanvas');
const video = document.getElementById('video');
const ctx = canvas.getContext('2d');
const fpsEl = document.getElementById('fps');
const gestureLabel = document.getElementById('gestureLabel');
const combatLog = document.getElementById('combatLog');
const combatMsg = document.getElementById('combatMsg');
const soundBtn = document.getElementById('soundBtn');
const paintBtn = document.getElementById('paintBtn');
const loadingEl = document.getElementById('loading');

// ─── State ───
let W, H;
const renderer = new HandRenderer(ctx, 0, 0);
const particles = new ParticleSystem(400);
const lightPainter = new LightPainter(paintCanvas);
const gestureHold = new GestureHoldTracker();
const speedTrackers = [new SpeedTracker(), new SpeedTracker()];
const chidori = new ChidoriEffect();
const rasengan = new RasenganEffect();
const sound = new SoundEngine();

let currentHands = [];
let lastFrameTime = performance.now();
let frameCount = 0;
let fpsValue = 0;

const pulseWaves = [];
const gestureDisplay = { text: '', alpha: 0, targetAlpha: 0, hideTimer: null };

// ─── Resize ───
function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;
    paintCanvas.width = W;
    paintCanvas.height = H;
    renderer.resize(W, H);
}
window.addEventListener('resize', resize);
resize();

// ─── Hand Tracking Callback ───
function onHandResults(hands) {
    currentHands = hands;
}

// ─── UI Controls ───
soundBtn.addEventListener('click', () => {
    const on = sound.toggle();
    soundBtn.textContent = on ? '🔊 Sound' : '🔇 Sound';
    soundBtn.classList.toggle('active', on);
});

paintBtn.addEventListener('click', () => {
    const on = lightPainter.toggle();
    paintBtn.textContent = on ? '🎨 Paint ON' : '🎨 Paint';
    paintBtn.classList.toggle('active', on);
});

// ─── Gesture Label Display ───
function showGesture(text) {
    gestureDisplay.text = text;
    gestureDisplay.targetAlpha = 1;
    if (gestureDisplay.hideTimer) clearTimeout(gestureDisplay.hideTimer);
    gestureDisplay.hideTimer = setTimeout(() => {
        gestureDisplay.targetAlpha = 0;
    }, 1200);
}

// ─── Combat Log ───
function updateCombatLog(chidoriOn, rasenganOn) {
    if (chidoriOn && rasenganOn) {
        combatLog.className = 'combat-log state-clash';
        combatMsg.textContent = '⚠️ JUTSU CLASH DETECTED ⚠️';
    } else if (chidoriOn) {
        combatLog.className = 'combat-log state-chidori';
        combatMsg.textContent = '⚡ ACTIVATING CHIDORI ⚡';
    } else if (rasenganOn) {
        combatLog.className = 'combat-log state-rasengan';
        combatMsg.textContent = '🌪️ ACTIVATING RASENGAN 🌪️';
    } else {
        combatLog.className = 'combat-log state-idle';
        combatMsg.textContent = '// STANDBY';
    }
}

// ─── Main Render Loop ───
function render() {
    requestAnimationFrame(render);
    const now = performance.now();
    const dt = now - lastFrameTime;
    lastFrameTime = now;

    // FPS
    frameCount++;
    if (frameCount % 20 === 0) {
        fpsValue = Math.round(1000 / dt);
        fpsEl.textContent = `${fpsValue} FPS`;
    }

    // Clear transparent — camera shows through
    ctx.clearRect(0, 0, W, H);

    // Fade light painting
    lightPainter.fade(0.001);

    let chidoriActive = false;
    let rasenganActive = false;

    // Process each hand
    for (const hand of currentHands) {
        const { landmarks, handedness, index } = hand;
        const speed = speedTrackers[index].update(landmarks, W, H);
        const color = speedToColor(speed);
        const hue = speedToHue(speed);

        const gesture = detectGesture(landmarks, handedness);
        const hold = gestureHold.update(index, gesture, now);

        const palmX = ((landmarks[0].x + landmarks[9].x) / 2) * W;
        const palmY = ((landmarks[0].y + landmarks[9].y) / 2) * H;

        // MediaPipe labels are mirrored
        const isLeftHand = handedness === 'Right';
        const isRightHand = handedness === 'Left';

        // ─── Chidori: Left hand fist (held) ───
        if (isLeftHand && gesture.name === 'fist' && hold.isHeld) {
            chidori.activate();
            chidoriActive = true;
            sound.startChidori();
            gestureHold.markActive(index);

            // Purple skeleton when chidori active
            renderer.drawSkeleton(landmarks, color, hue, {
                overrideColor: 'rgba(184, 36, 255, 0.8)',
                overrideHue: 280,
            });
        }
        // ─── Rasengan: Right hand open palm (held) ───
        else if (isRightHand && gesture.name === 'palm' && hold.isHeld) {
            rasengan.activate();
            rasenganActive = true;
            sound.startRasengan();
            sound.updateRasenganSpeed(rasengan.scale);
            gestureHold.markActive(index);

            // Orange skeleton when rasengan active
            renderer.drawSkeleton(landmarks, color, hue, {
                overrideColor: 'rgba(255, 136, 0, 0.8)',
                overrideHue: 30,
            });
        }
        // ─── Other gestures ───
        else {
            renderer.drawSkeleton(landmarks, color, hue);

            if (hold.justActivated) {
                gestureHold.markActive(index);
                switch (gesture.name) {
                    case 'palm':
                        pulseWaves.push({ x: palmX, y: palmY, radius: 5, maxRadius: 180, color, alpha: 0.8 });
                        sound.playWhoosh();
                        showGesture('✋ PALM');
                        break;
                    case 'fist':
                        pulseWaves.push({ x: palmX, y: palmY, radius: 120, maxRadius: 5, color, alpha: 0.7 });
                        lightPainter.clear();
                        sound.playThud();
                        showGesture('✊ FIST');
                        break;
                    case 'peace':
                        sound.playChime();
                        showGesture('✌️ PEACE');
                        break;
                    case 'point':
                        showGesture('👆 POINT');
                        break;
                }
            }

            if (gesture.name === 'pinch') {
                const t1 = { x: landmarks[4].x * W, y: landmarks[4].y * H };
                const t2 = { x: landmarks[8].x * W, y: landmarks[8].y * H };
                renderer.drawSpark(t1.x, t1.y, t2.x, t2.y, hue);
                if (hold.justActivated) {
                    sound.playZap();
                    showGesture('🤏 PINCH');
                    gestureHold.markActive(index);
                }
            }

            if (gesture.name === 'point') {
                const tip = { x: landmarks[8].x * W, y: landmarks[8].y * H };
                const pip = { x: landmarks[6].x * W, y: landmarks[6].y * H };
                const angle = Math.atan2(tip.y - pip.y, tip.x - pip.x);
                renderer.drawLaser(tip.x, tip.y, angle, 250, color, hue);
            }
        }

        // ─── Fingertip particles ───
        for (const tipId of FINGERTIP_IDS) {
            const tip = landmarks[tipId];
            const tx = tip.x * W;
            const ty = tip.y * H;
            if (speed > 3) {
                const emitCount = Math.min(2, Math.max(1, Math.floor(speed / 12)));
                particles.emit(tx, ty, color, hue, emitCount, {
                    vx: (Math.random() - 0.5) * (0.5 + speed * 0.06),
                    vy: (Math.random() - 0.5) * (0.5 + speed * 0.06),
                    gravity: 0.02,
                });
            }

            if (tipId === 8) {
                lightPainter.paint(index, tx, ty, color, hue);
            }
        }

        // Theremin
        if (!chidoriActive && !rasenganActive && currentHands.length >= 2) {
            if (index === 0) {
                sound.updateTheremin(1 - landmarks[9].y, 0);
            } else {
                sound.updateTheremin(0, 1 - landmarks[9].y);
            }
        }
    }

    // Silence theremin
    if (currentHands.length < 2) {
        sound.silenceTheremin();
    } else if (!chidoriActive && !rasenganActive) {
        const h1y = 1 - currentHands[0].landmarks[9].y;
        const h2y = 1 - currentHands[1].landmarks[9].y;
        sound.updateTheremin(h1y, h2y);
    }

    // Deactivate jutsu
    if (!chidoriActive) {
        chidori.deactivate();
        sound.stopChidori();
    }
    if (!rasenganActive) {
        rasengan.deactivate();
        sound.stopRasengan();
    }

    // Update combat log
    updateCombatLog(chidoriActive, rasenganActive);

    // Update & draw jutsu
    if (currentHands.length > 0) {
        for (const hand of currentHands) {
            const palmX = ((hand.landmarks[0].x + hand.landmarks[9].x) / 2) * W;
            const palmY = ((hand.landmarks[0].y + hand.landmarks[9].y) / 2) * H;
            if (hand.handedness === 'Right') {
                chidori.update(palmX, palmY);
            }
            if (hand.handedness === 'Left') {
                rasengan.update(palmX, palmY);
                rasengan.draw(ctx, rasengan.palmX, rasengan.palmY);
            }
        }
    } else {
        chidori.update(W / 2, H / 2);
        rasengan.update(W / 2, H / 2);
    }
    chidori.draw(ctx);

    // Particles
    particles.update();
    particles.draw(ctx);

    // Pulse waves
    for (let i = pulseWaves.length - 1; i >= 0; i--) {
        const pw = pulseWaves[i];
        const expanding = pw.maxRadius > pw.radius;
        if (expanding) {
            pw.radius += 5;
            pw.alpha -= 0.012;
        } else {
            pw.radius -= 6;
            pw.alpha -= 0.015;
        }
        if (pw.alpha <= 0 || (expanding && pw.radius >= pw.maxRadius) || (!expanding && pw.radius <= pw.maxRadius)) {
            pulseWaves.splice(i, 1);
            continue;
        }
        renderer.drawPulseWave(pw.x, pw.y, pw.radius, pw.color, pw.alpha);
    }

    // Gesture label
    gestureDisplay.alpha += (gestureDisplay.targetAlpha - gestureDisplay.alpha) * 0.12;
    if (gestureDisplay.alpha > 0.01) {
        gestureLabel.textContent = gestureDisplay.text;
        gestureLabel.style.opacity = gestureDisplay.alpha;
    } else {
        gestureLabel.style.opacity = 0;
    }

    // Reset unused speed trackers
    for (let i = currentHands.length; i < 2; i++) {
        speedTrackers[i].reset();
    }
}

// ─── Init ───
async function init() {
    try {
        const tracker = new HandTracker(video, onHandResults);
        await tracker.init();
        loadingEl.style.display = 'none';
        render();
    } catch (err) {
        loadingEl.innerHTML = `
            <div class="loading-text">Camera access required</div>
            <div class="loading-sub">${err.message}</div>
        `;
        console.error(err);
    }
}

init();
