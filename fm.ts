// The FM piano voice: a small two-modulator voice (body ratio 1:1, tine ratio 14:1) rendered to samples, so the chime
// in the page and the exported audio files use the exact same synthesis.

import type { Note } from "./sounds.ts";

const TINE_RATIO = 14;
const ATTACK = 0.003;
const RELEASE = 0.08;

/** The frequency of a MIDI note (69 = A4 = 440 Hz). */
function frequencyOf(midi: number): number {
	return 440 * 2 ** ((midi - 69) / 12);
}

/** Renders notes into mono samples at sampleRate, peak-normalised to 0.92. */
export function renderTone(notes: readonly Note[], sampleRate = 44100): Float32Array {
	let total = 0;
	for (const note of notes) {
		total = Math.max(total, note.at + note.seconds);
	}
	const samples = new Float32Array(Math.ceil(total * sampleRate));
	for (const note of notes) {
		const f = frequencyOf(note.midi);
		const start = Math.round(note.at * sampleRate);
		const count = Math.min(Math.round(note.seconds * sampleRate), samples.length - start);
		// Low notes ring a little longer than high ones.
		const decayTau = Math.min(0.75, Math.max(0.4, 0.72 - 0.004 * Math.max(0, note.midi - 48)));
		for (let i = 0; i < count; i++) {
			const t = i / sampleRate;
			const base = 2 * Math.PI * f * t;
			// The body's bark softens into a round tone; the tine layer is a short metallic ping on the attack.
			const bodyIndex = 0.25 + 2.15 * Math.exp(-t / 0.16);
			const tineIndex = 1.4 * Math.exp(-t / 0.028);
			const body = Math.sin(base + bodyIndex * Math.sin(base));
			const tine = Math.sin(base + tineIndex * Math.sin(TINE_RATIO * base));
			const env =
				(t < ATTACK ? t / ATTACK : Math.exp(-(t - ATTACK) / decayTau)) * Math.min(1, (note.seconds - t) / RELEASE);
			samples[start + i] =
				samples[start + i]! + env * note.volume * 0.5 * (body + 0.35 * Math.exp(-t / 0.12) * tine);
		}
	}
	let peak = 0;
	for (let i = 0; i < samples.length; i++) {
		peak = Math.max(peak, Math.abs(samples[i]!));
	}
	if (peak > 0) {
		const scale = 0.92 / peak;
		for (let i = 0; i < samples.length; i++) {
			samples[i] = samples[i]! * scale;
		}
	}
	return samples;
}
