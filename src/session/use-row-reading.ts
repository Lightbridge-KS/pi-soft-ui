// What a session composer's row says: how full the context is, the cache hit rate, why the last move was refused. A
// footer is handed the finished row, not its numbers, so the row is drawn once out of sight and read there, as assistive
// technology would read it.

import { type RefObject, useLayoutEffect, useRef, useState } from "react";

export type RowReading = {
	/** Whether the row has the meter it is read by: not after an update of Pi Roam that draws it another way. */
	readonly known: boolean;
	/** From 0 to 100; 0 while it isn't known. */
	readonly used: number;
	/** Near the window's end, as the meter judges it: `neutral`, `warning` or `negative`. */
	readonly state: string;
	/** The context in words, in the person's language ("Context: 766,012 of 1,000,000 tokens used"). */
	readonly words: string;
	/** The cache hit rate alone ("98%"), its words after their colon; `undefined` where they have none. */
	readonly cacheRate: string | undefined;
	/** Why the session wasn't moved to the folder last picked. */
	readonly refused: string | undefined;
};

const UNKNOWN: RowReading = {
	known: true,
	used: 0,
	state: "neutral",
	words: "",
	cacheRate: undefined,
	refused: undefined,
};

/** The reading, live, and the ref of the element the row is drawn in. */
export function useRowReading(): readonly [RowReading, RefObject<HTMLDivElement | null>] {
	const row = useRef<HTMLDivElement>(null);
	const [reading, setReading] = useState(UNKNOWN);
	useLayoutEffect(() => {
		const element = row.current;
		if (element === null) return;
		const read = () => setReading((before) => kept(before, readRow(element)));
		read();
		const observer = new MutationObserver(read);
		observer.observe(element, {
			attributes: true,
			attributeFilter: ["aria-label", "aria-valuenow", "data-semantic"],
			childList: true,
			subtree: true,
		});
		return () => observer.disconnect();
	}, []);
	return [reading, row];
}

function readRow(row: HTMLElement): RowReading {
	const meter = row.querySelector('[role="meter"]');
	const words = (figure: string) => row.querySelector(`[data-figure="${figure}"]`)?.getAttribute("aria-label");
	return {
		known: meter !== null,
		used: Number(meter?.getAttribute("aria-valuenow") ?? 0),
		state: meter?.getAttribute("data-semantic") ?? UNKNOWN.state,
		words: words("context") ?? UNKNOWN.words,
		cacheRate: words("cache")?.split(": ")[1],
		// Beside the control that moves it: alone, the line says why the folder could not be read.
		refused: row.querySelector("[data-sessions-location] ~ [data-error-line]")?.textContent ?? undefined,
	};
}

/** `before` while `now` says the same, so nothing renders. */
function kept(before: RowReading, now: RowReading): RowReading {
	const keys = Object.keys(now) as (keyof RowReading)[];
	return keys.every((key) => before[key] === now[key]) ? before : now;
}
