// The plugin's voice: what changed between two looks at the sessions, as one of three short tones. Plain data, no
// page code, so the tests run without a browser.

/** What a session asks of the person, for the tones. */
export type Status = "needs" | "failed" | "working" | "unread" | "idle";

/** One struck piano note: a MIDI note (69 = A4), when it starts, how long it rings, and its velocity. */
export type Note = {
	readonly midi: number;
	readonly at: number;
	readonly seconds: number;
	readonly volume: number;
};

export type Sound = "needs" | "failed" | "done";

/**
 * The three FM piano motifs: needs you rises a fifth (A3, E4); failed falls through A minor (E4, C4, A3 with a low A2);
 * done rolls a warm F major chord up (F3, A3, C4, F4).
 */
export const SOUNDS: Record<Sound, readonly Note[]> = {
	needs: [
		{ midi: 57, at: 0, seconds: 0.85, volume: 0.8 },
		{ midi: 64, at: 0.16, seconds: 1.0, volume: 0.9 },
	],
	failed: [
		{ midi: 64, at: 0, seconds: 0.7, volume: 0.8 },
		{ midi: 60, at: 0.14, seconds: 0.8, volume: 0.8 },
		{ midi: 57, at: 0.3, seconds: 1.0, volume: 0.85 },
		{ midi: 45, at: 0.3, seconds: 1.1, volume: 0.5 },
	],
	done: [
		{ midi: 53, at: 0, seconds: 0.9, volume: 0.75 },
		{ midi: 57, at: 0.07, seconds: 0.9, volume: 0.75 },
		{ midi: 60, at: 0.14, seconds: 1.0, volume: 0.8 },
		{ midi: 65, at: 0.21, seconds: 1.1, volume: 0.85 },
	],
};

/** One session as the tones hear it: its id and its status. */
export type Heard = { readonly session: string; readonly status: Status };

/**
 * Records the working sessions of a look at once, so a run shorter than the wait still sounds when it ends: the
 * wait may hear the end without ever having heard the working look before it.
 */
export function absorbWorking(heard: Map<string, Status>, now: readonly Heard[]): void {
	for (const { session, status } of now) {
		if (status === "working") {
			heard.set(session, status);
		}
	}
}

/**
 * The sound of what changed between two looks at the sessions, the most important when several did: needs you, then
 * failed, then done. A session first seen, one whose status did not change, and one read or gone say nothing.
 */
export function soundOf({ was, now }: { was: readonly Heard[]; now: readonly Heard[] }): Sound | undefined {
	const before = new Map(was.map(({ session, status }) => [session, status]));
	const sounds = now.flatMap(({ session, status }): Sound[] => {
		const last = before.get(session);
		if (last === undefined || last === status) {
			return [];
		}
		if (status === "needs") {
			return ["needs"];
		}
		if (status === "failed") {
			return ["failed"];
		}
		return last === "working" && (status === "unread" || status === "idle") ? ["done"] : [];
	});
	return (["needs", "failed", "done"] as const).find((sound) => sounds.includes(sound));
}
