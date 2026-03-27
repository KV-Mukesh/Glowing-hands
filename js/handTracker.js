// ─── MediaPipe Hands Setup & Camera ───

import { LandmarkSmoother, SpeedTracker } from './utils.js';

export class HandTracker {
    constructor(videoEl, onResults) {
        this.video = videoEl;
        this.onResults = onResults;
        this.smoothers = [new LandmarkSmoother(), new LandmarkSmoother()];
        this.speedTrackers = [new SpeedTracker(), new SpeedTracker()];
        this.hands = null;
        this.running = false;
        this._busy = false; // prevent queuing frames while ML is processing
    }

    async init() {
        this.hands = new window.Hands({
            locateFile: (file) =>
                `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
        });

        this.hands.setOptions({
            maxNumHands: 2,
            modelComplexity: 0,          // 0 = lite model, much faster
            minDetectionConfidence: 0.6,
            minTrackingConfidence: 0.5,
        });

        this.hands.onResults((results) => {
            this._busy = false;
            this._processResults(results);
        });

        // Start camera
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 1280, height: 720, facingMode: 'user' },
        });
        this.video.srcObject = stream;
        await this.video.play();
        this.running = true;
        this._tick();
    }

    _tick() {
        if (!this.running) return;
        // Only send a new frame if the previous one is done processing
        if (!this._busy) {
            this._busy = true;
            this.hands.send({ image: this.video });
        }
        requestAnimationFrame(() => this._tick());
    }

    _processResults(results) {
        const processed = [];
        if (results.multiHandLandmarks) {
            results.multiHandLandmarks.forEach((landmarks, i) => {
                const handedness = results.multiHandedness[i]?.label || 'Right';
                // Mirror X so landmarks align with the CSS-mirrored video
                const mirrored = landmarks.map(l => ({ ...l, x: 1 - l.x }));
                const smoothed = this.smoothers[i].smooth(mirrored);
                processed.push({
                    landmarks: smoothed,
                    handedness,
                    index: i,
                });
            });
        }
        // Reset unused smoothers
        for (let i = processed.length; i < 2; i++) {
            this.smoothers[i].reset();
            this.speedTrackers[i].reset();
        }
        this.onResults(processed);
    }

    stop() {
        this.running = false;
        if (this.video.srcObject) {
            this.video.srcObject.getTracks().forEach(t => t.stop());
        }
    }
}
