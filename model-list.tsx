// The searched list of models, as the card and the plain lists show it (Elanor's searchable dropdown).

import { SearchableDropdown } from "@earendil-works/elanor-react";
import { useMemo, useState } from "react";
import { type Group, type Listed, searched } from "./models.ts";

/** The list's state: what `SearchableDropdown.Root` takes (`root`), the groups to show and the query. */
export function useModelList(groups: readonly Group[], chosen: Listed | undefined, onPick: (model: Listed) => void) {
	const [query, setQuery] = useState("");
	const all = useMemo(() => groups.flatMap((group) => group.models), [groups]);
	const shown = useMemo(() => searched(groups, query), [groups, query]);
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

/** The rows, under their providers' names. */
export function ModelRows({ groups, className }: { readonly groups: readonly Group[]; readonly className?: string }) {
	return groups.map((group) => (
		<SearchableDropdown.Group key={group.provider}>
			<SearchableDropdown.GroupLabel>{group.label}</SearchableDropdown.GroupLabel>
			{group.models.map((model) => (
				<SearchableDropdown.Item
					className={className}
					data-providers-model={model.info.model}
					key={model.key}
					value={model}
				>
					{model.info.name}
					<SearchableDropdown.ItemIndicator />
				</SearchableDropdown.Item>
			))}
		</SearchableDropdown.Group>
	));
}
