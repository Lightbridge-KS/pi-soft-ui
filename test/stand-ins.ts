// The model providers and the choice the tests work with.

import type { ModelChoice } from "@earendil-works/pi-roam/v1/harness";
import type { ProviderRows } from "@earendil-works/pi-roam/v1/providers";

/** A provider offering `models`, by name; one ending in "Plain" doesn't reason. */
function provider(name: string, models: readonly string[]): ProviderRows {
	return {
		provider: `${name}-id`,
		name,
		providerName: name,
		models: models.map((model) => ({
			model: model.toLowerCase().replaceAll(" ", "-"),
			name: model,
			reasoning: !model.endsWith("Plain"),
			contextWindow: 200_000,
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
		})),
		// The ids are the server's to make: a test's own stand for them.
	} as unknown as ProviderRows;
}

/** Two providers, the nearest last; both offer GPT-6.2 Sol, each under its own spelling. */
export const ROWS = [provider("Radius", ["GPT 6.2 Sol", "Kimi K3"]), provider("OpenAI", ["GPT-6.2 Sol", "Tiny Plain"])];

/** OpenAI's GPT-6.2 Sol. */
export const FIRST = { provider: "OpenAI-id", model: "gpt-6.2-sol", thinking: "medium" } as unknown as ModelChoice;
