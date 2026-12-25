// The composer's model picker on page stand-ins (`/v1/testing/page`): the slider writes one level per change, a searched
// model is picked with Enter, Escape goes from the models back to the slider and then closes; and the search itself.
import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import type { ModelChoice } from "@earendil-works/pi-roam/v1/harness";
import type { ProviderRows } from "@earendil-works/pi-roam/v1/providers";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { type PageStandIns, pageStandIns } from "@earendil-works/pi-roam/v1/testing/page";
import { fireEvent, waitFor } from "@testing-library/dom";
import { useState } from "react";
import { CardPicker } from "../card-picker.tsx";
import { chosenIn, groupsOf, offeredTwice, searched } from "../models.ts";
import softComposerWeb from "../web.tsx";

const pi = ids.workspace("pi");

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

const ROWS = [provider("Radius", ["GPT 6.2 Sol", "Kimi K3"]), provider("OpenAI", ["GPT-6.2 Sol", "Tiny Plain"])];
const FIRST = { provider: "OpenAI-id", model: "gpt-6.2-sol", thinking: "medium" } as unknown as ModelChoice;

let page: PageStandIns;
let picks: ModelChoice[];

function Picker() {
	const [value, setValue] = useState(FIRST);
	const onChange = (choice: ModelChoice) => {
		picks.push(choice);
		setValue(choice);
	};
	return <CardPicker models={ROWS} onChange={onChange} value={value} variant="ghost" />;
}

beforeEach(async () => {
	picks = [];
	page = await pageStandIns(
		{
			tree: { workspace: pi, kind: ids.kind("pi.things.pi"), name: "Root", things: [] },
			builtIns: ["things", "transcript", "mentions", "preferences"],
			facets: [{ name: "kittipos.soft-composer", facet: softComposerWeb }],
			address: `/w/${pi}`,
		},
		context,
	);
	page.render(<Picker />);
});
afterEach(() => page.close(context));

it("shows a level while it is dragged and writes the one it ends at", async () => {
	await page.user.click(await page.screen.findByRole("button", { name: "Model: GPT-6.2 Sol, thinking: Medium" }));
	const slider = await page.screen.findByRole("slider", { name: "Thinking level" });
	fireEvent.input(slider, { target: { value: "4" } });
	fireEvent.input(slider, { target: { value: "5" } });
	await waitFor(() => assert.equal(slider.getAttribute("aria-valuetext"), "Extra high"));
	assert.deepEqual(picks, [], "nothing written during the drag");
	// The browser's own `change`, once, as the drag ends (Testing Library's sets a value first).
	slider.dispatchEvent(new Event("change", { bubbles: true }));
	await waitFor(() => assert.deepEqual(picks, [{ ...FIRST, thinking: "xhigh" }]));
});

it("goes to the models, back with Escape, and picks a searched one", async () => {
	await page.user.click(await page.screen.findByRole("button", { name: /^Model:/ }));
	// Two providers offer it: the card says whose it is.
	const toModels = await page.screen.findByRole("button", { name: "GPT-6.2 Sol · OpenAI" });
	await page.user.click(toModels);
	await page.user.type(await page.screen.findByRole("combobox", { name: "Search models" }), "{Escape}");
	await page.user.click(await page.screen.findByRole("button", { name: "GPT-6.2 Sol · OpenAI" }));
	await page.user.type(await page.screen.findByRole("combobox", { name: "Search models" }), "kimi");
	await page.user.keyboard("{Enter}");
	await page.screen.findByRole("button", { name: "Model: Kimi K3, thinking: Medium" });
	assert.equal(picks.length, 1);
	assert.deepEqual(page.errors, []);
});

it("searches names, ids and providers alike, and tells a model two providers offer", () => {
	const groups = groupsOf(ROWS, "Radius-id");
	assert.deepEqual(
		groups.map((group) => group.label),
		["Radius", "OpenAI"],
		"the provider in use first",
	);
	const names = (query: string) => searched(groups, query).flatMap((group) => group.models.map((m) => m.info.name));
	assert.deepEqual(names("gpt 6.2"), ["GPT 6.2 Sol", "GPT-6.2 Sol"]);
	assert.deepEqual(names("openai sol"), ["GPT-6.2 Sol"]);
	assert.deepEqual(names("nothing"), []);
	const chosen = chosenIn(groups, FIRST);
	assert.ok(chosen !== undefined && offeredTwice(groups, chosen));
});
