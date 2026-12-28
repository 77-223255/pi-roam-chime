// The page side: listens to the sessions and the Inbox and plays a short tone when something changed. Nothing is
// drawn; there is no store, no desktop notification and nothing to click.

import { defineFacet, PI_WORKSPACE, RequestInbox } from "@earendil-works/pi-roam/v1";
import { pageHold, useAction, useHeld, useSelection } from "@earendil-works/pi-roam/v1/web";
import { markOf } from "@earendil-works/pi-roam/v1/web/sessions";
import { useEffect, useMemo, useRef, useState } from "react";
import { playSound } from "./audio.ts";
import { Sessions } from "./contract.ts";
import { chimePlugin } from "./plugin.ts";
import { absorbWorking, type Heard, type Status, soundOf } from "./sounds.ts";

/** How long a change must hold: a failed run a fallback takes over within it makes no sound. */
const SETTLED = 1500;

const INBOX = ["revision"] as const;

function Chime() {
	const list = useSelection(Sessions, { workspace: PI_WORKSPACE, screen: chimePlugin.id("sessions") });
	const waiting = useWaiting();
	const ready = list.kind === "ready" && waiting !== undefined;
	const sessions = useMemo<readonly Heard[]>(
		() =>
			list.kind === "ready" && waiting !== undefined
				? [
						...list.rows.map((row) => ({ session: row.row, status: markOf(row) })),
						// Any waiting request in the Inbox, wherever it lives (a session, a project, Global), needs the person.
						{ session: "inbox", status: waiting ? "needs" : "idle" },
					]
				: [],
		[list, waiting],
	);
	const newest = useRef(sessions);
	const heard = useRef<Map<string, Status>>(new Map());
	const started = useRef(false);
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	useEffect(() => {
		newest.current = sessions;
		if (!ready) {
			return;
		}
		if (!started.current) {
			// The first look only sets where things stand, so opening a page is silent.
			started.current = true;
			heard.current = new Map(sessions.map(({ session, status }) => [session, status]));
		} else {
			// A working look counts at once: a run may answer before the wait is over.
			absorbWorking(heard.current, sessions);
		}
		// One look per wait, however often a busy session's row changes meanwhile.
		timer.current ??= setTimeout(() => {
			timer.current = undefined;
			const was = [...heard.current].map(([session, status]) => ({ session, status }));
			const sound = soundOf({ was, now: newest.current });
			heard.current = new Map(newest.current.map(({ session, status }) => [session, status]));
			if (sound !== undefined) {
				playSound(sound);
			}
		}, SETTLED);
	}, [ready, sessions]);
	useEffect(() => () => clearTimeout(timer.current), []);
	return null;
}

/** Whether a request waits for the person in the Inbox, read again whenever the Inbox changes. */
function useWaiting(): boolean | undefined {
	const hold = useHeld(RequestInbox, {}, INBOX);
	const held = hold.kind === "ready" ? hold.held : undefined;
	const revision = held?.data.revision;
	const { overlap } = useAction(held);
	const [waiting, setWaiting] = useState<boolean>();
	// biome-ignore lint/correctness/useExhaustiveDependencies: the revision is what says there is something new to read.
	useEffect(() => {
		if (held === undefined) {
			return;
		}
		let current = true;
		void overlap((ctx) => held.plain.actionablePage({ limit: 1 }, ctx)).then((reply) => {
			if (current && reply.kind === "done") {
				setWaiting(reply.value.rows.length > 0);
			}
		});
		return () => {
			current = false;
		};
	}, [held, revision, overlap]);
	return waiting;
}

export default defineFacet((_host, self) => {
	pageHold(self, Chime);
});
