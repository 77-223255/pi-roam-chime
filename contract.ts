// What the server and the page share: the selection of sessions the page watches for its tones.

import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { chimePlugin } from "./plugin.ts";

/** Every session below Pi, the newest activity first, as markOf reads its rows. */
export const Sessions = chimePlugin.selection("sessions", {
	kinds: [SessionWorkspace],
	depth: "below",
	sort: [{ by: "touchedAt", dir: "desc" }],
});
