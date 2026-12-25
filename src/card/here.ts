// What a place tells of the model providers offered there, beside their models: their kinds, the model new sessions start
// with, and their settings.

import type { KindName, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { ModelProvider } from "@earendil-works/pi-roam/v1/providers";
import { useLinks, useThings } from "@earendil-works/pi-roam/v1/web";
import { useNearestDefaults } from "@earendil-works/pi-roam/v1/web/sessions";
import { useMemo } from "react";
import { chosenIn, type Group, type Listed } from "../models/models.ts";

/** What the place tells of its providers, beside their models. */
export type Here = {
	/** Each provider's kind, whose logo stands for it; `undefined` while they load. */
	readonly kinds: ReadonlyMap<string, KindName> | undefined;
	/** The model new sessions start with there. */
	readonly standard: Listed | undefined;
	/** Opens a provider's settings; none for a provider the reader isn't let in on. */
	readonly settingsOf: (provider: string) => (() => void) | undefined;
};

/** For models offered at no known place. */
export const NOWHERE: Here = { kinds: new Map(), standard: undefined, settingsOf: () => undefined };

const PROVIDERS = { kind: ModelProvider } as const;

/** What `at` tells of the providers of `groups`; `onLeave` runs as the person goes to one's settings. */
export function useHere(at: WorkspaceId, groups: readonly Group[], onLeave: () => void): Here {
	const links = useLinks();
	const things = useThings(at, PROVIDERS);
	const rows = things.kind === "ready" ? things.rows : undefined;
	const nearest = useNearestDefaults(at);
	const standard = nearest.kind === "ready" ? nearest.defaults?.model : undefined;
	return {
		kinds: useMemo(
			() => (things.kind === "loading" ? undefined : new Map(rows?.map((row) => [row.thing, row.kind]))),
			[things.kind, rows],
		),
		standard: chosenIn(groups, standard ?? null),
		settingsOf: (provider) => {
			const row = rows?.find((each) => each.thing === provider);
			if (row?.letIn !== true) return undefined;
			return () => {
				onLeave();
				links.open({ kind: "thing", workspace: at, thing: row.thing }, { kind: "settings" });
			};
		},
	};
}
