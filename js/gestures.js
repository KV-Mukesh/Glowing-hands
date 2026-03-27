// ─── Gesture Detection ───

import { dist } from './utils.js';

// Check if a finger is extended by comparing tip-to-wrist vs pip-to-wrist distances
function isFingerExtended(landmarks, tipId, pipId, mcpId) {
    const wrist = landmarks[0];
    const tip = landmarks[tipId];
    const pip = landmarks[pipId];
    const mcp = landmarks[mcpId];

    const tipDist = dist(tip.x, tip.y, wrist.x, wrist.y);
    const pipDist = dist(pip.x, pip.y, wrist.x, wrist.y);
    const mcpDist = dist(mcp.x, mcp.y, wrist.x, wrist.y);

    return tipDist > pipDist && tipDist > mcpDist;
}

function isThumbExtended(landmarks) {
    const tip = landmarks[4];
    const ip = landmarks[3];
    const mcp = landmarks[2];
    // Thumb: check if tip is farther from palm center than ip
    const palmX = (landmarks[0].x + landmarks[9].x) / 2;
    const palmY = (landmarks[0].y + landmarks[9].y) / 2;
    const tipDist = dist(tip.x, tip.y, palmX, palmY);
    const ipDist = dist(ip.x, ip.y, palmX, palmY);
    return tipDist > ipDist * 1.1;
}

function getFingerStates(landmarks) {
    return {
        thumb: isThumbExtended(landmarks),
        index: isFingerExtended(landmarks, 8, 6, 5),
        middle: isFingerExtended(landmarks, 12, 10, 9),
        ring: isFingerExtended(landmarks, 16, 14, 13),
        pinky: isFingerExtended(landmarks, 20, 18, 17),
    };
}

function getPinchDistance(landmarks) {
    return dist(landmarks[4].x, landmarks[4].y, landmarks[8].x, landmarks[8].y);
}

export function detectGesture(landmarks, handedness) {
    const fingers = getFingerStates(landmarks);
    const allExtended = fingers.thumb && fingers.index && fingers.middle && fingers.ring && fingers.pinky;
    const allCurled = !fingers.index && !fingers.middle && !fingers.ring && !fingers.pinky;
    const pinchDist = getPinchDistance(landmarks);

    // Pinch: thumb and index very close
    if (pinchDist < 0.05) {
        return { name: 'pinch', confidence: 1 - pinchDist / 0.05 };
    }

    // Open palm
    if (allExtended) {
        return { name: 'palm', confidence: 0.9 };
    }

    // Fist
    if (allCurled && !fingers.thumb) {
        return { name: 'fist', confidence: 0.9 };
    }

    // Peace sign
    if (fingers.index && fingers.middle && !fingers.ring && !fingers.pinky) {
        return { name: 'peace', confidence: 0.85 };
    }

    // Point
    if (fingers.index && !fingers.middle && !fingers.ring && !fingers.pinky) {
        return { name: 'point', confidence: 0.85 };
    }

    return { name: 'none', confidence: 0 };
}

// Gesture hold tracker — fires after holding a gesture for a duration
export class GestureHoldTracker {
    constructor() {
        this.states = {}; // per-hand gesture hold state
    }

    update(handIndex, gesture, now) {
        if (!this.states[handIndex]) {
            this.states[handIndex] = { gesture: 'none', startTime: 0, active: false };
        }
        const state = this.states[handIndex];

        if (gesture.name !== state.gesture) {
            state.gesture = gesture.name;
            state.startTime = now;
            state.active = false;
        }

        const holdDuration = now - state.startTime;
        return {
            gesture: gesture.name,
            holdDuration,
            justActivated: !state.active && holdDuration > 500,
            isHeld: holdDuration > 500,
        };
    }

    markActive(handIndex) {
        if (this.states[handIndex]) {
            this.states[handIndex].active = true;
        }
    }
}
