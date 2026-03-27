// ─── Cinematic Hand Skeleton Renderer ───

import { HAND_CONNECTIONS, FINGERTIP_IDS } from './utils.js';

export class HandRenderer {
    constructor(ctx, width, height) {
        this.ctx = ctx;
        this.w = width;
        this.h = height;
    }

    resize(w, h) {
        this.w = w;
        this.h = h;
    }

    toCanvas(landmark) {
        return {
            x: landmark.x * this.w,
            y: landmark.y * this.h,
        };
    }

    drawSkeleton(landmarks, color, hue, opts = {}) {
        const ctx = this.ctx;
        const baseHue = opts.overrideHue ?? hue;
        const baseColor = opts.overrideColor || color;

        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        // Single pass for connections — soft glow via lineWidth + low opacity
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Wide glow pass
        ctx.lineWidth = 6;
        ctx.strokeStyle = `hsla(${baseHue}, 80%, 55%, 0.4)`;
        ctx.beginPath();
        for (const [a, b] of HAND_CONNECTIONS) {
            const pa = this.toCanvas(landmarks[a]);
            const pb = this.toCanvas(landmarks[b]);
            ctx.moveTo(pa.x, pa.y);
            ctx.lineTo(pb.x, pb.y);
        }
        ctx.stroke();

        // Mid glow pass
        ctx.lineWidth = 3;
        ctx.strokeStyle = `hsla(${baseHue}, 75%, 65%, 0.6)`;
        ctx.beginPath();
        for (const [a, b] of HAND_CONNECTIONS) {
            const pa = this.toCanvas(landmarks[a]);
            const pb = this.toCanvas(landmarks[b]);
            ctx.moveTo(pa.x, pa.y);
            ctx.lineTo(pb.x, pb.y);
        }
        ctx.stroke();

        // Core pass (thin, bright)
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = `hsla(${baseHue}, 50%, 90%, 0.9)`;
        ctx.beginPath();
        for (const [a, b] of HAND_CONNECTIONS) {
            const pa = this.toCanvas(landmarks[a]);
            const pb = this.toCanvas(landmarks[b]);
            ctx.moveTo(pa.x, pa.y);
            ctx.lineTo(pb.x, pb.y);
        }
        ctx.stroke();

        // Regular joints
        ctx.fillStyle = `hsla(${baseHue}, 60%, 80%, 0.7)`;
        for (let i = 0; i < landmarks.length; i++) {
            if (FINGERTIP_IDS.includes(i)) continue;
            const p = this.toCanvas(landmarks[i]);
            ctx.beginPath();
            ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
            ctx.fill();
        }

        // Fingertips — bright and prominent
        ctx.fillStyle = `hsla(${baseHue}, 70%, 92%, 0.95)`;
        for (const id of FINGERTIP_IDS) {
            const p = this.toCanvas(landmarks[id]);
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    drawPulseWave(x, y, radius, color, alpha) {
        const ctx = this.ctx;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(150, 220, 255, ${alpha * 0.4})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
    }

    drawLaser(x, y, angle, length, color, hue) {
        const ctx = this.ctx;
        const ex = x + Math.cos(angle) * length;
        const ey = y + Math.sin(angle) * length;

        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        // Create a gradient that fades along the beam
        const grad = ctx.createLinearGradient(x, y, ex, ey);
        grad.addColorStop(0, `hsla(${hue}, 70%, 80%, 0.7)`);
        grad.addColorStop(0.6, `hsla(${hue}, 70%, 70%, 0.3)`);
        grad.addColorStop(1, `hsla(${hue}, 70%, 60%, 0)`);

        // Glow
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(ex, ey);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3;
        ctx.stroke();

        // Core
        const coreGrad = ctx.createLinearGradient(x, y, ex, ey);
        coreGrad.addColorStop(0, `hsla(${hue}, 50%, 95%, 0.8)`);
        coreGrad.addColorStop(0.5, `hsla(${hue}, 50%, 90%, 0.3)`);
        coreGrad.addColorStop(1, `hsla(${hue}, 50%, 85%, 0)`);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(ex, ey);
        ctx.strokeStyle = coreGrad;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.restore();
    }

    drawSpark(x1, y1, x2, y2, hue) {
        const ctx = this.ctx;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        // Draw 2-3 forked lightning paths for realism
        for (let f = 0; f < 2; f++) {
            const segments = 10;
            const dx = (x2 - x1) / segments;
            const dy = (y2 - y1) / segments;
            const jitterScale = 8 + f * 6;

            ctx.beginPath();
            ctx.moveTo(x1, y1);
            for (let i = 1; i < segments; i++) {
                const jitterX = (Math.random() - 0.5) * jitterScale;
                const jitterY = (Math.random() - 0.5) * jitterScale;
                ctx.lineTo(x1 + dx * i + jitterX, y1 + dy * i + jitterY);
            }
            ctx.lineTo(x2, y2);

            // Outer
            ctx.strokeStyle = `hsla(${hue}, 60%, 70%, ${0.4 - f * 0.15})`;
            ctx.lineWidth = 2 - f * 0.5;
            ctx.stroke();

            // Core
            ctx.strokeStyle = `hsla(${hue}, 30%, 92%, ${0.6 - f * 0.2})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
        }

        ctx.restore();
    }
}
