// The person's favorite models on the page (`favorites.ts`): live, a star shown at once and taken back when refused.

import { useAction } from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useLayoutEffect, useRef, useState } from "react";
import { type Favorite, Favorites, toggled } from "./favorites.ts";

export type FavoritesHold = {
	readonly all: readonly Favorite[];
	/** Stars `model`, or takes its star away. */
	readonly toggle: (model: Favorite) => void;
	/** Why the last star wasn't saved. */
	readonly error: string | undefined;
};

export function useFavorites(): FavoritesHold {
	const [saved, save] = usePreference(Favorites);
	const action = useAction();
	// While a write is out, what it writes is shown.
	const [writing, setWriting] = useState(saved);
	const all = action.pending ? writing : saved;
	// A write replaces the whole value: a second star right after the first builds on it, not on what is saved yet.
	const latest = useRef(all);
	useLayoutEffect(() => {
		latest.current = all;
	});
	const toggle = (model: Favorite) => {
		const next = toggled(latest.current, model);
		latest.current = next;
		setWriting(next);
		void action.overlap((ctx) => save(next, ctx));
	};
	return { all, toggle, error: action.error };
}
