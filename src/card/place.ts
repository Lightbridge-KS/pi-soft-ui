// Where the card stands beside its button.

/** The side of the button the card stands on, and which of their edges are level. */
export type Place = { readonly side: "top" | "bottom"; readonly align: "start" | "end" };

/** The room (px) above the button the card needs: the slider's height, and a few models of the list's. */
const ROOM_ABOVE = 200;

/**
 * The card's place at `button`: above it unless there is no room, level with the edge that stays as the button's text
 * grows and shrinks with the level, the one nearer the composer's: the end inside its card, the start in the row below.
 */
export function placeFor(button: HTMLElement | null): Place {
	const composer = button?.closest("[data-composer]");
	if (button === null || composer === null || composer === undefined) return { side: "top", align: "end" };
	const [inner, outer] = [button.getBoundingClientRect(), composer.getBoundingClientRect()];
	const leftIsNearer = inner.left - outer.left < outer.right - inner.right;
	return {
		side: inner.top >= ROOM_ABOVE || inner.top >= innerHeight - inner.bottom ? "top" : "bottom",
		align: leftIsNearer === (getComputedStyle(composer).direction === "ltr") ? "start" : "end",
	};
}
