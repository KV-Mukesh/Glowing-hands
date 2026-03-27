// ─── Light Painting ───

export class LightPainter {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.active = false;
        this.prevPoints = {}; // per-finger previous positions
    }

    resize(w, h) {
        // Preserve existing painting on resize
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        this.canvas.width = w;
        this.canvas.height = h;
        this.ctx.putImageData(imageData, 0, 0);
    }

    toggle() {
        this.active = !this.active;
        if (!this.active) this.prevPoints = {};
        return this.active;
    }

    setActive(val) {
        this.active = val;
        if (!val) this.prevPoints = {};
    }

    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.prevPoints = {};
    }

    paint(fingerId, x, y, color, hue) {
        if (!this.active) return;
        const ctx = this.ctx;
        const prev = this.prevPoints[fingerId];

        if (prev) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';

            // Glow layer
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(x, y);
            ctx.strokeStyle = `hsla(${hue}, 100%, 60%, 0.6)`;
            ctx.lineWidth = 6;
            ctx.shadowBlur = 20;
            ctx.shadowColor = `hsla(${hue}, 100%, 50%, 0.8)`;
            ctx.lineCap = 'round';
            ctx.stroke();

            // Bright core
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(x, y);
            ctx.strokeStyle = `hsla(${hue}, 100%, 90%, 0.9)`;
            ctx.lineWidth = 2;
            ctx.shadowBlur = 0;
            ctx.stroke();

            ctx.restore();
        }

        this.prevPoints[fingerId] = { x, y };
    }

    // Slowly fade the painting
    fade(amount = 0.003) {
        const ctx = this.ctx;
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = `rgba(0, 0, 0, ${amount})`;
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        ctx.restore();
    }
}
