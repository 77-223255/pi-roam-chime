// What sounds.ts says about the difference between two looks at the sessions.

import assert from "node:assert/strict";
import { it } from "node:test";
import { absorbWorking, type Heard, soundOf } from "../sounds.ts";

const heard = (session: string, status: Heard["status"]): Heard => ({ session, status });

it("says nothing when nothing changed or a session is first seen", () => {
	const was = [heard("a", "working"), heard("b", "idle")];
	assert.equal(soundOf({ was, now: was }), undefined);
	assert.equal(soundOf({ was, now: [...was, heard("c", "needs")] }), undefined);
});

it("sounds done when a working session answers or goes quiet", () => {
	assert.equal(soundOf({ was: [heard("a", "working")], now: [heard("a", "unread")] }), "done");
	assert.equal(soundOf({ was: [heard("a", "working")], now: [heard("a", "idle")] }), "done");
});

it("sounds failed and needs, needs first when both change together", () => {
	assert.equal(soundOf({ was: [heard("a", "working")], now: [heard("a", "failed")] }), "failed");
	assert.equal(soundOf({ was: [heard("a", "working")], now: [heard("a", "needs")] }), "needs");
	assert.equal(
		soundOf({
			was: [heard("a", "working"), heard("b", "working")],
			now: [heard("a", "unread"), heard("b", "needs")],
		}),
		"needs",
	);
	assert.equal(
		soundOf({
			was: [heard("a", "working"), heard("b", "working")],
			now: [heard("a", "unread"), heard("b", "failed")],
		}),
		"failed",
	);
});

it("says nothing for a session that was not working or is only read", () => {
	assert.equal(soundOf({ was: [heard("a", "idle")], now: [heard("a", "unread")] }), undefined);
	assert.equal(soundOf({ was: [heard("a", "unread")], now: [heard("a", "idle")] }), undefined);
});

it("hears a working look at once, so a run shorter than the wait still sounds done", () => {
	const seen = new Map<string, Heard["status"]>([["a", "idle"]]);
	absorbWorking(seen, [heard("a", "working")]);
	const was = [...seen].map(([session, status]) => ({ session, status }));
	assert.equal(soundOf({ was, now: [heard("a", "unread")] }), "done");
});
