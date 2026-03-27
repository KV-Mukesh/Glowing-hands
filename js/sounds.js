// ─── Web Audio Synthesizer & Sound Effects ───

export class SoundEngine {
    constructor() {
        this.ctx = null;
        this.enabled = false;
        this.thereminOsc = null;
        this.thereminGain = null;
        this.chidoriNodes = null;
        this.rasenganNodes = null;
    }

    init() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this._setupTheremin();
    }

    async toggle() {
        if (!this.ctx) this.init();
        // Resume AudioContext (browsers block autoplay until user gesture)
        if (this.ctx.state === 'suspended') {
            await this.ctx.resume();
        }
        this.enabled = !this.enabled;
        if (!this.enabled) {
            this.thereminGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
            this.stopChidori();
            this.stopRasengan();
        }
        return this.enabled;
    }

    _setupTheremin() {
        this.thereminOsc = this.ctx.createOscillator();
        this.thereminOsc.type = 'sine';
        this.thereminOsc.frequency.value = 440;

        this.thereminGain = this.ctx.createGain();
        this.thereminGain.gain.value = 0;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 2000;

        this.thereminOsc.connect(filter);
        filter.connect(this.thereminGain);
        this.thereminGain.connect(this.ctx.destination);
        this.thereminOsc.start();
    }

    updateTheremin(pitch, volume) {
        if (!this.enabled || !this.ctx) return;
        // pitch: 0-1, volume: 0-1
        const freq = 100 + pitch * 800; // 100-900 Hz
        const vol = volume * 0.15;
        this.thereminOsc.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.05);
        this.thereminGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.05);
    }

    silenceTheremin() {
        if (this.thereminGain) {
            this.thereminGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
        }
    }

    // ─── Gesture SFX ───

    playZap() {
        if (!this.enabled) return;
        this._playNoise(0.08, 3000, 800, 0.06);
    }

    playThud() {
        if (!this.enabled) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 60;
        osc.frequency.setTargetAtTime(30, this.ctx.currentTime, 0.1);
        gain.gain.value = 0.3;
        gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.3);
    }

    playWhoosh() {
        if (!this.enabled) return;
        this._playNoise(0.15, 1000, 200, 0.04);
    }

    playChime() {
        if (!this.enabled) return;
        const freqs = [880, 1100, 1320];
        freqs.forEach((f, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = f;
            gain.gain.value = 0;
            gain.gain.setTargetAtTime(0.08, this.ctx.currentTime + i * 0.05, 0.01);
            gain.gain.setTargetAtTime(0, this.ctx.currentTime + i * 0.05 + 0.1, 0.1);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(this.ctx.currentTime + i * 0.05);
            osc.stop(this.ctx.currentTime + 0.5);
        });
    }

    _playNoise(duration, freqStart, freqEnd, volume) {
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1);
        }
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = freqStart;
        filter.frequency.setTargetAtTime(freqEnd, this.ctx.currentTime, duration * 0.3);
        filter.Q.value = 2;
        const gain = this.ctx.createGain();
        gain.gain.value = volume;
        gain.gain.setTargetAtTime(0, this.ctx.currentTime, duration * 0.5);
        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        source.start();
    }

    // ─── Chidori Sound (sustained crackling) ───

    startChidori() {
        if (!this.enabled || this.chidoriNodes) return;
        const ctx = this.ctx;

        // Multiple detuned oscillators for chirping
        const oscs = [];
        const masterGain = ctx.createGain();
        masterGain.gain.value = 0;
        masterGain.connect(ctx.destination);

        [2200, 2800, 3400, 4100].forEach(freq => {
            const osc = ctx.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.value = freq;
            // Rapid frequency modulation for chirping
            const lfo = ctx.createOscillator();
            lfo.frequency.value = 30 + Math.random() * 20;
            const lfoGain = ctx.createGain();
            lfoGain.gain.value = freq * 0.15;
            lfo.connect(lfoGain);
            lfoGain.connect(osc.frequency);
            lfo.start();

            const gain = ctx.createGain();
            gain.gain.value = 0.02;
            osc.connect(gain);
            gain.connect(masterGain);
            osc.start();
            oscs.push({ osc, lfo, gain });
        });

        // Noise layer
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;
        const noiseFilter = ctx.createBiquadFilter();
        noiseFilter.type = 'highpass';
        noiseFilter.frequency.value = 3000;
        const noiseGain = ctx.createGain();
        noiseGain.gain.value = 0.03;
        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(masterGain);
        noise.start();

        masterGain.gain.setTargetAtTime(0.12, ctx.currentTime, 0.3);

        this.chidoriNodes = { oscs, noise, noiseFilter, noiseGain, masterGain };
    }

    stopChidori() {
        if (!this.chidoriNodes) return;
        const { oscs, noise, masterGain } = this.chidoriNodes;
        masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
        setTimeout(() => {
            oscs.forEach(o => { o.osc.stop(); o.lfo.stop(); });
            noise.stop();
        }, 500);
        this.chidoriNodes = null;
    }

    // ─── Rasengan Sound (resonant hum) ───

    startRasengan() {
        if (!this.enabled || this.rasenganNodes) return;
        const ctx = this.ctx;

        const masterGain = ctx.createGain();
        masterGain.gain.value = 0;
        masterGain.connect(ctx.destination);

        // Deep hum
        const hum = ctx.createOscillator();
        hum.type = 'sine';
        hum.frequency.value = 80;
        const humGain = ctx.createGain();
        humGain.gain.value = 0.1;
        hum.connect(humGain);
        humGain.connect(masterGain);
        hum.start();

        // Spinning whoosh — filtered noise with LFO
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 400;
        filter.Q.value = 5;
        // LFO sweeps the filter
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 3;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 300;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();

        const noiseGain = ctx.createGain();
        noiseGain.gain.value = 0.04;
        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(masterGain);
        noise.start();

        // Higher harmonic
        const harm = ctx.createOscillator();
        harm.type = 'triangle';
        harm.frequency.value = 240;
        const harmGain = ctx.createGain();
        harmGain.gain.value = 0.04;
        harm.connect(harmGain);
        harmGain.connect(masterGain);
        harm.start();

        masterGain.gain.setTargetAtTime(0.15, ctx.currentTime, 0.4);

        this.rasenganNodes = { hum, humGain, noise, filter, lfo, lfoGain, noiseGain, harm, harmGain, masterGain };
    }

    updateRasenganSpeed(intensity) {
        if (!this.rasenganNodes) return;
        // Speed up the LFO as intensity grows
        const speed = 3 + intensity * 8;
        this.rasenganNodes.lfo.frequency.setTargetAtTime(speed, this.ctx.currentTime, 0.1);
    }

    stopRasengan() {
        if (!this.rasenganNodes) return;
        const { hum, noise, lfo, harm, masterGain } = this.rasenganNodes;
        masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.3);
        setTimeout(() => {
            hum.stop(); noise.stop(); lfo.stop(); harm.stop();
        }, 600);
        this.rasenganNodes = null;
    }
}
