// What plays the tones: render the FM piano samples and play them as one AudioBuffer.

import { renderTone } from "./fm.ts";
import { chimePlugin } from "./plugin.ts";
import { SOUNDS, type Sound } from "./sounds.ts";

/** Plays a sound in one of the open tabs: the first to take the lock keeps it until the others have looked. */
export function playSound(sound: Sound): void {
	void navigator.locks.request(chimePlugin.id("play"), { ifAvailable: true }, async (lock) => {
		if (lock === null) {
			return;
		}
		const audio = new AudioContext();
		if (audio.state === "suspended") {
			await audio.resume();
		}
		const data = renderTone(SOUNDS[sound], audio.sampleRate);
		const buffer = audio.createBuffer(1, data.length, audio.sampleRate);
		buffer.getChannelData(0).set(data);
		const source = audio.createBufferSource();
		source.buffer = buffer;
		source.connect(audio.destination);
		source.start();
		await new Promise((done) => setTimeout(done, (data.length / audio.sampleRate) * 1000 + 100));
		await audio.close();
	});
}
