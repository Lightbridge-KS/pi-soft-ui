// The models as the picker lists and searches them.

import type { ModelChoice } from "@earendil-works/pi-roam/v1/harness";
import type { ModelInfo, ProviderRows } from "@earendil-works/pi-roam/v1/providers";

/** A model as the list shows it; `key` names one provider's one model (two providers may offer the same one). */
export type Listed = {
	readonly key: string;
	readonly provider: ProviderRows["provider"];
	readonly providerLabel: string;
	readonly info: ModelInfo;
	readonly words: string;
};

/** One model provider's models, under its name. */
export type Group = { readonly provider: string; readonly label: string; readonly models: readonly Listed[] };

/**
 * The providers that offer a model, `current` first, then the nearest (`rows` come nearest last), each one's models by
 * name.
 */
export function groupsOf(rows: readonly ProviderRows[], current: string | undefined): readonly Group[] {
	const groups = rows
		.filter((row) => row.models.length > 0)
		.reverse()
		.map(
			(row): Group => ({
				provider: row.provider,
				label: row.name,
				models: [...row.models]
					.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
					.map((info) => ({
						key: `${row.provider}\n${info.model}`,
						provider: row.provider,
						providerLabel: row.name,
						info,
						words: folded(`${info.name} ${info.model} ${row.name} ${row.providerName}`),
					})),
			}),
		);
	return [
		...groups.filter((each) => each.provider === current),
		...groups.filter((each) => each.provider !== current),
	];
}

/** `groups` with only the models that hold every word of `query`, wherever it stands; a group left empty goes. */
export function searched(groups: readonly Group[], query: string): readonly Group[] {
	const words = folded(query).split(" ").filter(Boolean);
	if (words.length === 0) return groups;
	return groups
		.map((group) => ({
			...group,
			models: group.models.filter((model) => words.every((word) => model.words.includes(word))),
		}))
		.filter((group) => group.models.length > 0);
}

/** The model `choice` names, `undefined` when it is offered no longer. */
export function chosenIn(groups: readonly Group[], choice: ModelChoice | null): Listed | undefined {
	if (choice === null) return undefined;
	for (const group of groups)
		for (const model of group.models)
			if (model.provider === choice.provider && model.info.model === choice.model) return model;
	return undefined;
}

/** Whether another provider offers a model of `model`'s name too, so its provider's name has to be said. */
export function offeredTwice(groups: readonly Group[], model: Listed): boolean {
	const name = folded(model.info.name);
	return groups.some((group) => group.models.some((each) => each !== model && folded(each.info.name) === name));
}

/** "GPT-6.2 Sol" and "gpt 6.2 sol" alike. */
function folded(text: string): string {
	return text
		.toLowerCase()
		.replace(/[\s\-_/:]+/g, " ")
		.trim();
}
