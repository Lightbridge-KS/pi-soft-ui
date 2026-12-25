// The state of a searched list of models (Elanor's searchable dropdown), the card's and the settings list's.

import { useMemo, useState } from "react";
import { type Group, type Listed, searched } from "./models.ts";

/**
 * The list's state over all `groups`' models: what `SearchableDropdown.Root` takes (`root`), the query, and the groups
 * to show: `idle` until something is typed, then every model found.
 */
export function useModelList(
	groups: readonly Group[],
	idle: readonly Group[],
	chosen: Listed | undefined,
	onPick: (model: Listed) => void,
) {
	const [query, setQuery] = useState("");
	const all = useMemo(() => groups.flatMap((group) => group.models), [groups]);
	const shown = useMemo(() => (query.trim() === "" ? idle : searched(groups, query)), [groups, idle, query]);
	const found = useMemo(() => shown.flatMap((group) => group.models), [shown]);
	const root = {
		items: all,
		filteredItems: found,
		isItemEqualToValue: (a: Listed, b: Listed) => a.key === b.key,
		itemToStringLabel: (model: Listed) => model.info.name,
		// Enter takes the first model found while typing.
		autoHighlight: true,
		onInputValueChange: setQuery,
		value: chosen ?? null,
		onValueChange: (next: Listed | null) => {
			if (next !== null) onPick(next);
		},
	};
	return { root, shown, query, setQuery };
}
