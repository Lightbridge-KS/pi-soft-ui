// Which things the sidebar shows, as Pi's own switch draws it: Material's layers, one, two or three of them.

import type { RailFootModel } from "@earendil-works/pi-roam/v1/web/coding";

export type Things = RailFootModel["things"]["shown"];

const PATHS: Readonly<Record<Things, string>> = {
	none: "M480 -216L144 -480L480 -744L816 -480ZM480 -308L698.9 -480L480 -652L261.1 -480Z",
	content:
		"M480 -312L144 -576L480 -840L816 -576ZM480 -404L698.9 -576L480 -748L261.1 -576ZM480 -120L144 -384L202 -430L480 -211.6L758 -430L816 -384Z",
	all: "M480 -394L180 -630L480 -866L780 -630ZM480 -486L663.1 -630L480 -774L296.9 -630ZM480 -244L180 -480L238 -526L480 -335.6L722 -526L780 -480ZM480 -94L180 -330L238 -376L480 -185.6L722 -376L780 -330Z",
};

export function ThingsIcon({ shown }: { readonly shown: Things }) {
	return (
		<svg aria-hidden="true" fill="currentColor" focusable="false" height={20} viewBox="0 -960 960 960" width={20}>
			<path d={PATHS[shown]} />
		</svg>
	);
}
