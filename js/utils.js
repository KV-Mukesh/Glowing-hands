// ─── Math & Color Utilities ───

export function lerp(a, b, t) {
    return a + (b - a) * t;
}

export function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}

export function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
}

export function randRange(min, max) {
    return Math.random() * (max - min) + min;
}

export function randInt(min, max) {
    return Math.floor(randRange(min, max + 1));
}

// HSL to CSS string
export function hsl(h, s, l, a = 1) {
    return `hsla(${h}, ${s}%, ${l}%, ${a})`;
}

// Interpolate between two hex colors
export function lerpColor(hex1, hex2, t) {
    const r1 = parseInt(hex1.slice(1, 3), 16);
    const g1 = parseInt(hex1.slice(3, 5), 16);
    const b1 = parseInt(hex1.slice(5, 7), 16);
    const r2 = parseInt(hex2.slice(1, 3), 16);
    const g2 = parseInt(hex2.slice(3, 5), 16);
    const b2 = parseInt(hex2.slice(5, 7), 16);
    const r = Math.round(lerp(r1, r2, t));
    const g = Math.round(lerp(g1, g2, t));
    const b = Math.round(lerp(b1, b2, t));
    return `rgb(${r}, ${g}, ${b})`;
}

// Exponential moving average smoother for landmark positions
export class LandmarkSmoother {
    constructor(numLandmarks = 21, alpha = 0.45) {
        this.alpha = alpha;
        this.prev = null;
    }

    smooth(landmarks) {
        if (!this.prev) {
            this.prev = landmarks.map(l => ({ ...l }));
            return landmarks;
        }
        const smoothed = landmarks.map((l, i) => ({
            x: lerp(this.prev[i].x, l.x, this.alpha),
            y: lerp(this.prev[i].y, l.y, this.alpha),
            z: lerp(this.prev[i].z || 0, l.z || 0, this.alpha),
        }));
        this.prev = smoothed.map(l => ({ ...l }));
        return smoothed;
    }

    reset() {
        this.prev = null;
    }
}

// Speed tracker for a hand
export class SpeedTracker {
    constructor(smoothing = 0.3) {
        this.smoothing = smoothing;
        this.prevCenter = null;
        this.speed = 0;
    }

    update(landmarks, canvasW, canvasH) {
        const cx = landmarks.reduce((s, l) => s + l.x, 0) / landmarks.length * canvasW;
        const cy = landmarks.reduce((s, l) => s + l.y, 0) / landmarks.length * canvasH;
        if (this.prevCenter) {
            const rawSpeed = dist(cx, cy, this.prevCenter.x, this.prevCenter.y);
            this.speed = lerp(this.speed, rawSpeed, this.smoothing);
        }
        this.prevCenter = { x: cx, y: cy };
        return this.speed;
    }

    reset() {
        this.prevCenter = null;
        this.speed = 0;
    }
}

// Map speed to a color gradient: slow=cool blue/purple, fast=hot pink/orange
export function speedToColor(speed) {
    const t = clamp(speed / 40, 0, 1); // normalize: 0-40px/frame
    if (t < 0.33) {
        return lerpColor('#00f0ff', '#b400ff', t / 0.33);
    } else if (t < 0.66) {
        return lerpColor('#b400ff', '#ff00ff', (t - 0.33) / 0.33);
    } else {
        return lerpColor('#ff00ff', '#ff6600', (t - 0.66) / 0.34);
    }
}

export function speedToHue(speed) {
    const t = clamp(speed / 40, 0, 1);
    // 190 (cyan) → 280 (purple) → 320 (pink) → 20 (orange)
    if (t < 0.5) return lerp(190, 300, t / 0.5);
    return lerp(300, 380, (t - 0.5) / 0.5) % 360;
}

// MediaPipe hand connection topology
export const HAND_CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4],       // thumb
    [0, 5], [5, 6], [6, 7], [7, 8],       // index
    [0, 9], [9, 10], [10, 11], [11, 12],  // middle
    [0, 13], [13, 14], [14, 15], [15, 16],// ring
    [0, 17], [17, 18], [18, 19], [19, 20],// pinky
    [5, 9], [9, 13], [13, 17],            // palm
];

export const FINGERTIP_IDS = [4, 8, 12, 16, 20];
export const FINGER_MCP_IDS = [2, 5, 9, 13, 17]; // base joints
export const FINGER_PIP_IDS = [3, 6, 10, 14, 18]; // middle joints
export const FINGER_TIP_IDS = [4, 8, 12, 16, 20]; // tips
