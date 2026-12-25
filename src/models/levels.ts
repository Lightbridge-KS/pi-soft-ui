// The thinking level of a model choice: the one a model starts with, and whether a model has any.

import type { ModelChoice } from "@earendil-works/pi-roam/v1/harness";
import type { Listed } from "./models.ts";

export type Level = ModelChoice["thinking"];

/** The level a model starts with when none was chosen, as the built-in picker's. */
export const DEFAULT_LEVEL: Level = "medium";

/** Whether a choice has a level to show: its model reasons, or is offered no longer (nothing says it doesn't). */
export function reasons(chosen: Listed | undefined): boolean {
	return chosen === undefined || chosen.info.reasoning;
}
