// The person's favorite models: a preference, so it follows them to every browser they sign in on. Data only: the
// server declares it, the page reads and writes it (`use-favorites.ts`).

import { arr, obj, type Static, str } from "@earendil-works/pi-roam/v1";
import { softComposer } from "../plugin.ts";

/** One favorite: a provider's one model, by their ids. */
const Favorite = obj({ provider: str({ min: 1, max: 200 }), model: str({ min: 1, max: 500 }) });
export type Favorite = Static<typeof Favorite>;

/**
 * The favorites, in the order they were starred. One whose provider is gone or offers it no longer stays stored, and
 * shows again once it is back.
 */
export const Favorites = softComposer.preference<Favorite[]>("favorite-models", {
	version: 1,
	schema: arr(Favorite, { max: 200 }),
	default: [],
});

/** `favorites` with `model` added at the end, or without it where it was one. */
export function toggled(favorites: readonly Favorite[], model: Favorite): Favorite[] {
	return isFavorite(favorites, model)
		? favorites.filter((each) => !same(each, model))
		: [...favorites, { provider: model.provider, model: model.model }];
}

/** Whether `model` is among `favorites`. */
export function isFavorite(favorites: readonly Favorite[], model: Favorite): boolean {
	return favorites.some((each) => same(each, model));
}

function same(a: Favorite, b: Favorite): boolean {
	return a.provider === b.provider && a.model === b.model;
}
