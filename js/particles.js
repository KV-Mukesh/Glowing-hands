// ─── Particle System (cinematic — smaller, subtler) ───

import { randRange } from './utils.js';

class Particle {
    constructor() {
        this.alive = false;
        this.x = 0;
        this.y = 0;
        this.vx = 0;
        this.vy = 0;
        this.life = 0;
        this.maxLife = 0;
        this.size = 0;
        this.hue = 0;
        this.gravity = 0;
    }

    spawn(x, y, color, hue, opts = {}) {
        this.alive = true;
        this.x = x;
        this.y = y;
        this.vx = opts.vx ?? randRange(-1, 1);
        this.vy = opts.vy ?? randRange(-1, 1);
        this.life = opts.life ?? randRange(20, 50);
        this.maxLife = this.life;
        this.size = opts.size ?? randRange(1, 2.5);
        this.hue = hue;
        this.gravity = opts.gravity ?? 0;
    }

    update() {
        if (!this.alive) return;
        this.x += this.vx;
        this.y += this.vy;
        this.vy += this.gravity;
        this.vx *= 0.98; // subtle drag
        this.vy *= 0.98;
        this.life--;
        if (this.life <= 0) this.alive = false;
    }
}

export class ParticleSystem {
    constructor(maxParticles = 400) {
        this.pool = Array.from({ length: maxParticles }, () => new Particle());
        this.poolIndex = 0;
    }

    emit(x, y, color, hue, count = 1, opts = {}) {
        for (let i = 0; i < count; i++) {
            const p = this.pool[this.poolIndex];
            p.spawn(x, y, color, hue, opts);
            this.poolIndex = (this.poolIndex + 1) % this.pool.length;
        }
    }

    update() {
        for (const p of this.pool) {
            p.update();
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        // Batch particles by drawing without shadowBlur (major perf win)
        for (const p of this.pool) {
            if (!p.alive) continue;
            const t = p.life / p.maxLife;
            const alpha = t * 0.85;
            const size = p.size * (0.4 + t * 0.6);

            ctx.beginPath();
            ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
            ctx.fillStyle = `hsla(${p.hue}, 80%, 75%, ${alpha})`;
            ctx.fill();
        }

        ctx.restore();
    }
}
