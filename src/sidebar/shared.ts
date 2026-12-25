// The sidebar's parts stand apart in Pi's page (a section of the list, the foot, the window's top) with no parent of the
// plugin's own: what one of them is given and another needs goes through a `Shared`.

import { useLayoutEffect, useSyncExternalStore } from "react";

/** One value between two parts. */
export class Shared<T> {
	#value: T | undefined;
	readonly #readers = new Set<() => void>();

	readonly read = (): T | undefined => this.#value;

	readonly say = (value: T | undefined): void => {
		this.#value = value;
		for (const changed of this.#readers) changed();
	};

	readonly watch = (changed: () => void): (() => void) => {
		this.#readers.add(changed);
		return () => this.#readers.delete(changed);
	};
}

/** Says `value` in `shared` while the calling part is drawn. */
export function useShare<T>(shared: Shared<T>, value: T | undefined): void {
	useLayoutEffect(() => shared.say(value), [shared, value]);
	useLayoutEffect(() => () => shared.say(undefined), [shared]);
}

/** What was said last in `shared`. */
export function useShared<T>(shared: Shared<T>): T | undefined {
	return useSyncExternalStore(shared.watch, shared.read);
}
