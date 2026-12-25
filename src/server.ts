// The server's side: it declares the favorites, which the preferences plugin stores and checks per person.

import { defineFacet } from "@earendil-works/pi-roam/v1";
import { Preferences } from "@earendil-works/pi-roam/v1/server/preferences";
import { Favorites } from "./favorites/favorites.ts";

export default defineFacet((_host, self) => {
	self.contribute(Preferences, [Favorites]);
});
