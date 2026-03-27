// ─── Chidori & Rasengan — Dramatic Anime-Style Effects ───
// Inspired by hovering video overlay approach: large, screen-blended, scale-up animation

import { randRange } from './utils.js';

// ─── CHIDORI (Lightning Blade) — Purple/Violet ───

export class ChidoriEffect {
    constructor() {
        this.active = false;
        this.scale = 0;       // grows from 0 → 1 over time
        this.arcs = [];
        this.sparks = [];
        this.frameCount = 0;
        this.palmX = 0;
        this.palmY = 0;
    }

    activate() {
        if (!this.active) {
            this.active = true;
            this.scale = 0.3;  // start visible
        }
    }

    deactivate() {
        this.active = false;
    }

    update(palmX, palmY) {
        this.palmX = palmX;
        this.palmY = palmY;

        if (!this.active) {
            this.scale = Math.max(0, this.scale - 0.04);
            if (this.scale <= 0) {
                this.arcs = [];
                this.sparks = [];
            }
            return;
        }

        // Scale up like the reference: gradual growth
        this.scale = Math.min(1, this.scale + 0.012);
        this.frameCount++;

        const radius = this._currentRadius();

        // Regenerate arcs every 2 frames for crackling effect
        if (this.frameCount % 2 === 0) {
            this.arcs = [];
            const numArcs = Math.floor(10 + this.scale * 10);
            for (let i = 0; i < numArcs; i++) {
                const angle = (Math.PI * 2 * i) / numArcs + randRange(-0.5, 0.5);
                const length = radius * randRange(0.5, 1.2);
                this.arcs.push(this._generateArc(palmX, palmY, angle, length));

                // Branching arcs — 40% chance for realism
                if (Math.random() < 0.4 && this.scale > 0.4) {
                    const arc = this.arcs[this.arcs.length - 1];
                    const branchIdx = Math.floor(randRange(2, 5));
                    if (arc[branchIdx]) {
                        const bAngle = angle + randRange(-1, 1);
                        this.arcs.push(this._generateArc(
                            arc[branchIdx].x, arc[branchIdx].y,
                            bAngle, length * 0.5
                        ));
                    }
                }
            }
        }

        // Sparks flying off
        if (this.scale > 0.3) {
            const sparkCount = Math.floor(2 + this.scale * 3);
            for (let i = 0; i < sparkCount; i++) {
                const angle = Math.random() * Math.PI * 2;
                const dist = randRange(5, radius * 0.5);
                this.sparks.push({
                    x: palmX + Math.cos(angle) * dist,
                    y: palmY + Math.sin(angle) * dist,
                    vx: Math.cos(angle) * randRange(2, 6),
                    vy: Math.sin(angle) * randRange(2, 6),
                    life: randRange(10, 25),
                    maxLife: 25,
                    size: randRange(0.8, 2.5),
                });
            }
        }

        this.sparks = this.sparks.filter(s => {
            s.x += s.vx;
            s.y += s.vy;
            s.vx *= 0.94;
            s.vy *= 0.94;
            s.life--;
            return s.life > 0;
        });
    }

    _currentRadius() {
        return 40 + this.scale * 80; // grows up to 120px
    }

    _generateArc(sx, sy, angle, length) {
        const points = [{ x: sx, y: sy }];
        const segments = 10;
        const segLen = length / segments;
        let cx = sx, cy = sy;

        for (let i = 0; i < segments; i++) {
            const midFactor = 1 - Math.abs(i / segments - 0.5) * 1.5;
            const jitter = randRange(-14, 14) * (0.4 + midFactor * 0.6);
            cx += Math.cos(angle) * segLen + Math.cos(angle + Math.PI / 2) * jitter;
            cy += Math.sin(angle) * segLen + Math.sin(angle + Math.PI / 2) * jitter;
            points.push({ x: cx, y: cy });
        }
        return points;
    }

    draw(ctx) {
        if (this.scale <= 0) return;
        const s = this.scale;
        const px = this.palmX;
        const py = this.palmY;
        const radius = this._currentRadius();

        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        // === Large ambient glow (purple) ===
        const ambientR = radius * 2.5;
        const ambient = ctx.createRadialGradient(px, py, 0, px, py, ambientR);
        ambient.addColorStop(0, `rgba(180, 40, 255, ${0.2 * s})`);
        ambient.addColorStop(0.3, `rgba(140, 20, 200, ${0.12 * s})`);
        ambient.addColorStop(0.6, `rgba(100, 0, 160, ${0.05 * s})`);
        ambient.addColorStop(1, 'rgba(60, 0, 100, 0)');
        ctx.beginPath();
        ctx.arc(px, py, ambientR, 0, Math.PI * 2);
        ctx.fillStyle = ambient;
        ctx.fill();

        // === Core energy ball (bright purple-white) ===
        const coreR = 15 + s * 20;
        const core = ctx.createRadialGradient(px, py, 0, px, py, coreR);
        core.addColorStop(0, `rgba(240, 220, 255, ${0.85 * s})`);
        core.addColorStop(0.3, `rgba(200, 120, 255, ${0.6 * s})`);
        core.addColorStop(0.6, `rgba(150, 40, 255, ${0.35 * s})`);
        core.addColorStop(1, `rgba(100, 0, 200, ${0.1 * s})`);
        ctx.beginPath();
        ctx.arc(px, py, coreR, 0, Math.PI * 2);
        ctx.fillStyle = core;
        ctx.fill();

        // === Second glow layer for intensity ===
        const midGlow = ctx.createRadialGradient(px, py, 0, px, py, coreR * 1.8);
        midGlow.addColorStop(0, `rgba(224, 36, 255, ${0.3 * s})`);
        midGlow.addColorStop(0.5, `rgba(184, 36, 255, ${0.15 * s})`);
        midGlow.addColorStop(1, 'rgba(100, 0, 180, 0)');
        ctx.beginPath();
        ctx.arc(px, py, coreR * 1.8, 0, Math.PI * 2);
        ctx.fillStyle = midGlow;
        ctx.fill();

        // === Lightning arcs ===
        for (const arc of this.arcs) {
            // Wide glow stroke (purple)
            ctx.beginPath();
            ctx.moveTo(arc[0].x, arc[0].y);
            for (let i = 1; i < arc.length; i++) ctx.lineTo(arc[i].x, arc[i].y);
            ctx.strokeStyle = `rgba(180, 60, 255, ${0.4 * s})`;
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();

            // Bright white-purple core
            ctx.beginPath();
            ctx.moveTo(arc[0].x, arc[0].y);
            for (let i = 1; i < arc.length; i++) ctx.lineTo(arc[i].x, arc[i].y);
            ctx.strokeStyle = `rgba(230, 200, 255, ${0.75 * s})`;
            ctx.lineWidth = 1.2;
            ctx.stroke();
        }

        // === Sparks ===
        for (const sp of this.sparks) {
            const a = (sp.life / sp.maxLife) * s;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(220, 180, 255, ${a * 0.8})`;
            ctx.fill();
        }

        // === Hot white center ===
        const hotR = 5 + s * 6;
        ctx.beginPath();
        ctx.arc(px, py, hotR, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 245, 255, ${0.9 * s})`;
        ctx.fill();

        ctx.restore();
    }
}

// ─── RASENGAN (Spiraling Sphere) — Orange/Gold ───

export class RasenganEffect {
    constructor() {
        this.active = false;
        this.scale = 0;
        this.rotation = 0;
        this.innerParticles = [];
        this.orbitParticles = [];
        this.windStreaks = [];
        this.frameCount = 0;
        this.palmX = 0;
        this.palmY = 0;
    }

    activate() {
        if (!this.active) {
            this.active = true;
            this.scale = 0.3;
        }
    }

    deactivate() {
        this.active = false;
    }

    update(palmX, palmY) {
        // Hover above the palm (like the reference's -220px offset)
        this.palmX = palmX;
        this.palmY = palmY - 40 * this.scale; // floats upward as it grows

        if (!this.active) {
            this.scale = Math.max(0, this.scale - 0.035);
            this.rotation += 0.03 * this.scale;
            return;
        }

        this.scale = Math.min(1, this.scale + 0.012);
        this.frameCount++;
        this.rotation += 0.08 + 0.15 * this.scale; // accelerates

        const radius = this._currentRadius();
        const cx = this.palmX;
        const cy = this.palmY;

        // Inner swirl particles
        if (this.scale > 0.2 && this.frameCount % 2 === 0) {
            const angle = Math.random() * Math.PI * 2;
            const r = Math.random() * radius * 0.7;
            this.innerParticles.push({
                baseAngle: angle,
                baseR: r,
                life: randRange(15, 35),
                maxLife: 35,
                size: randRange(1, 3),
                cx, cy,
            });
        }

        // Orbit ring
        if (this.scale > 0.3 && this.frameCount % 2 === 0) {
            this.orbitParticles.push({
                angle: Math.random() * Math.PI * 2,
                radius: radius + randRange(5, 18),
                life: randRange(15, 35),
                maxLife: 35,
                size: randRange(1, 3),
                speed: randRange(0.06, 0.14),
                cx, cy,
            });
        }

        // Wind streaks radiating outward
        if (this.scale > 0.5 && this.frameCount % 4 === 0) {
            const angle = Math.random() * Math.PI * 2;
            this.windStreaks.push({
                angle,
                innerR: radius * 0.8,
                outerR: radius * 0.8,
                targetOuterR: radius * randRange(1.5, 2.5),
                life: randRange(12, 22),
                maxLife: 22,
                cx, cy,
            });
        }

        // Update inner particles
        this.innerParticles = this.innerParticles.filter(p => {
            p.life--;
            p.baseAngle += 0.18;
            p.baseR *= 0.95;
            p.cx = cx;
            p.cy = cy;
            return p.life > 0;
        });

        this.orbitParticles = this.orbitParticles.filter(p => {
            p.life--;
            p.angle += p.speed;
            p.cx = cx;
            p.cy = cy;
            return p.life > 0;
        });

        this.windStreaks = this.windStreaks.filter(w => {
            w.life--;
            w.outerR += (w.targetOuterR - w.outerR) * 0.15;
            w.innerR += 2;
            w.cx = cx;
            w.cy = cy;
            return w.life > 0;
        });
    }

    _currentRadius() {
        return 35 + this.scale * 70; // grows up to ~105px
    }

    draw(ctx) {
        if (this.scale <= 0) return;
        const s = this.scale;
        const px = this.palmX;
        const py = this.palmY;
        const radius = this._currentRadius();

        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        // === Large ambient glow (orange/gold) ===
        const ambientR = radius * 2.8;
        const ambient = ctx.createRadialGradient(px, py, 0, px, py, ambientR);
        ambient.addColorStop(0, `rgba(255, 160, 40, ${0.18 * s})`);
        ambient.addColorStop(0.3, `rgba(255, 120, 0, ${0.1 * s})`);
        ambient.addColorStop(0.6, `rgba(200, 80, 0, ${0.04 * s})`);
        ambient.addColorStop(1, 'rgba(150, 50, 0, 0)');
        ctx.beginPath();
        ctx.arc(px, py, ambientR, 0, Math.PI * 2);
        ctx.fillStyle = ambient;
        ctx.fill();

        // === Core sphere (golden-white center fading to orange) ===
        const coreGrad = ctx.createRadialGradient(px, py, 0, px, py, radius);
        coreGrad.addColorStop(0, `rgba(255, 245, 220, ${0.55 * s})`);
        coreGrad.addColorStop(0.2, `rgba(255, 200, 100, ${0.4 * s})`);
        coreGrad.addColorStop(0.5, `rgba(255, 140, 0, ${0.25 * s})`);
        coreGrad.addColorStop(0.8, `rgba(220, 100, 0, ${0.12 * s})`);
        coreGrad.addColorStop(1, `rgba(180, 60, 0, ${0.03 * s})`);
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle = coreGrad;
        ctx.fill();

        // === Mid intensity layer ===
        const midGlow = ctx.createRadialGradient(px, py, 0, px, py, radius * 1.5);
        midGlow.addColorStop(0, `rgba(255, 170, 50, ${0.2 * s})`);
        midGlow.addColorStop(0.4, `rgba(255, 136, 0, ${0.1 * s})`);
        midGlow.addColorStop(1, 'rgba(200, 80, 0, 0)');
        ctx.beginPath();
        ctx.arc(px, py, radius * 1.5, 0, Math.PI * 2);
        ctx.fillStyle = midGlow;
        ctx.fill();

        // === Spiral arms (3 arms, orange) ===
        const numSpirals = 3;
        for (let arm = 0; arm < numSpirals; arm++) {
            const baseAngle = this.rotation + (Math.PI * 2 * arm) / numSpirals;
            ctx.beginPath();
            for (let t = 0; t <= 1; t += 0.02) {
                const a = baseAngle + t * Math.PI * 2.8;
                const r = t * radius * 0.92;
                const x = px + Math.cos(a) * r;
                const y = py + Math.sin(a) * r;
                if (t === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = `rgba(255, 200, 120, ${0.5 * s})`;
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.stroke();

            // Bright core of spiral
            ctx.beginPath();
            for (let t = 0; t <= 1; t += 0.02) {
                const a = baseAngle + t * Math.PI * 2.8;
                const r = t * radius * 0.92;
                const x = px + Math.cos(a) * r;
                const y = py + Math.sin(a) * r;
                if (t === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = `rgba(255, 240, 200, ${0.3 * s})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
        }

        // === Wind streaks (energy radiating outward) ===
        for (const w of this.windStreaks) {
            const a = (w.life / w.maxLife) * s;
            const x1 = w.cx + Math.cos(w.angle) * w.innerR;
            const y1 = w.cy + Math.sin(w.angle) * w.innerR;
            const x2 = w.cx + Math.cos(w.angle) * w.outerR;
            const y2 = w.cy + Math.sin(w.angle) * w.outerR;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.strokeStyle = `rgba(255, 180, 80, ${a * 0.4})`;
            ctx.lineWidth = 1.5;
            ctx.lineCap = 'round';
            ctx.stroke();
        }

        // === Inner swirl particles ===
        for (const p of this.innerParticles) {
            const pa = (p.life / p.maxLife) * s;
            const x = p.cx + Math.cos(p.baseAngle) * p.baseR;
            const y = p.cy + Math.sin(p.baseAngle) * p.baseR;
            ctx.beginPath();
            ctx.arc(x, y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 220, 150, ${pa * 0.6})`;
            ctx.fill();
        }

        // === Orbit ring particles ===
        for (const p of this.orbitParticles) {
            const pa = (p.life / p.maxLife) * s;
            const ox = p.cx + Math.cos(p.angle) * p.radius;
            const oy = p.cy + Math.sin(p.angle) * p.radius;
            ctx.beginPath();
            ctx.arc(ox, oy, p.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 180, 60, ${pa * 0.5})`;
            ctx.fill();
        }

        // === Hot white center ===
        const hotR = 6 + s * 8;
        const hotGrad = ctx.createRadialGradient(px, py, 0, px, py, hotR);
        hotGrad.addColorStop(0, `rgba(255, 255, 240, ${0.85 * s})`);
        hotGrad.addColorStop(0.5, `rgba(255, 220, 150, ${0.4 * s})`);
        hotGrad.addColorStop(1, `rgba(255, 170, 50, ${0.1 * s})`);
        ctx.beginPath();
        ctx.arc(px, py, hotR, 0, Math.PI * 2);
        ctx.fillStyle = hotGrad;
        ctx.fill();

        ctx.restore();
    }
}
