// The server side: serves the Sessions selection. No store, no notifications, no state of its own.

import { defineFacet } from "@earendil-works/pi-roam/v1";
import { serveSelections } from "@earendil-works/pi-roam/v1/server";
import { Sessions } from "./contract.ts";

export default defineFacet((host) => {
	serveSelections(host, [Sessions]);
});
