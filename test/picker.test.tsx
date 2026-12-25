// The composer's model picker on page stand-ins (`/v1/testing/page`): the slider writes one level per change, a searched
// model is picked with Enter, Escape goes from the models back to the slider, a star is saved as the person's favorite and
// the list opens at it; and the search, the favorites and the context sizes themselves.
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
import { Favorites, toggled } from "../favorites.ts";
import { chosenIn, contextText, favoritesIn, groupsOf, offeredTwice, searched } from "../models.ts";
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
/** The choice the picker starts with. */
let first: ModelChoice;

function Picker() {
	const [value, setValue] = useState(first);
	const onChange = (choice: ModelChoice) => {
		picks.push(choice);
		setValue(choice);
	};
	return <CardPicker models={ROWS} onChange={onChange} value={value} variant="ghost" />;
}

beforeEach(async () => {
	picks = [];
	first = FIRST;
	page = await pageStandIns(
		{
			tree: { workspace: pi, kind: ids.kind("pi.things.pi"), name: "Root", things: [] },
			preferences: [[Favorites, [{ provider: "Gone-id", model: "gone" }]]],
			builtIns: ["things", "transcript", "mentions", "preferences"],
			facets: [{ name: "kittipos.soft-composer", facet: softComposerWeb }],
			address: `/w/${pi}`,
		},
		context,
	);
});
afterEach(() => page.close(context));

it("shows a level while it is dragged and writes the one it ends at", async () => {
	page.render(<Picker />);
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
	page.render(<Picker />);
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

it("keeps a starred model as a favorite, and opens the models there", async () => {
	page.render(<Picker />);
	await page.user.click(await page.screen.findByRole("button", { name: /^Model:/ }));
	await page.user.click(await page.screen.findByRole("button", { name: "GPT-6.2 Sol · OpenAI" }));
	const entry = async (name: string) =>
		(await page.screen.findByRole("button", { name })).getAttribute("aria-pressed");
	assert.equal(await entry("OpenAI"), "true", "no favorite yet: the chosen model's provider");
	// A favorite is stored, but its provider is gone.
	await page.user.click(page.screen.getByRole("button", { name: "Favorites" }));
	await page.screen.findByText("None of your favorites is available here.");
	const search = await page.screen.findByRole("combobox", { name: "Search models" });
	await page.user.type(search, "gpt openai{Alt>}{Enter}{/Alt}");
	await page.screen.findByRole("option", { name: "GPT-6.2 Sol, OpenAI, 200k context, favorite" });
	assert.deepEqual(picks, [], "a star picks nothing");
	await page.user.type(search, "{Escape}");
	await page.user.click(await page.screen.findByRole("button", { name: "GPT-6.2 Sol · OpenAI" }));
	assert.equal(await entry("Favorites"), "true");
	// The favorite whose provider is gone isn't listed.
	await waitFor(() => assert.equal(page.screen.getAllByRole("option").length, 1));
	assert.deepEqual(page.errors, []);
});

it("picks nothing with Enter right after a move along the rail", async () => {
	page.render(<Picker />);
	await page.user.click(await page.screen.findByRole("button", { name: /^Model:/ }));
	await page.user.click(await page.screen.findByRole("button", { name: "GPT-6.2 Sol · OpenAI" }));
	await page.user.type(await page.screen.findByRole("combobox", { name: "Search models" }), "{ArrowDown}{ArrowDown}");
	await waitFor(() => assert.ok(document.querySelector("[role=option][data-highlighted]") !== null));
	await page.user.click(page.screen.getByRole("button", { name: "Radius" }));
	await page.screen.findByRole("option", { name: "Kimi K3, Radius, 200k context" });
	assert.ok(document.querySelector("[role=option][data-highlighted]") === null, "no row is on yet");
	await page.user.keyboard("{Enter}");
	await page.user.keyboard("{Alt>}{Enter}{/Alt}");
	assert.deepEqual(picks, []);
	assert.ok(page.screen.queryByRole("option", { name: /favorite/ }) === null, "nor starred");
});

it("opens at the provider of a model that is offered no longer", async () => {
	first = { ...FIRST, model: "retired" as ModelChoice["model"] };
	page.render(<Picker />);
	await page.user.click(await page.screen.findByRole("button", { name: /^Model:/ }));
	await page.user.click(await page.screen.findByRole("button", { name: "retired" }));
	assert.equal((await page.screen.findByRole("button", { name: "OpenAI" })).getAttribute("aria-pressed"), "true");
	await page.screen.findByRole("option", { name: "Tiny Plain, OpenAI, 200k context" });
});

it("adds and takes away favorites, and lists those offered in their order", () => {
	const [gone, sol, kimi] = [
		{ provider: "Gone-id", model: "gone" },
		{ provider: "OpenAI-id", model: "gpt-6.2-sol" },
		{ provider: "Radius-id", model: "kimi-k3" },
	];
	const all = toggled(toggled([gone], kimi), sol);
	assert.deepEqual(all, [gone, kimi, sol]);
	assert.deepEqual(toggled(all, kimi), [gone, sol], "the one not offered now stays stored");
	assert.deepEqual(
		favoritesIn(groupsOf(ROWS), all).map((model) => model.info.name),
		["Kimi K3", "GPT-6.2 Sol"],
	);
});

it("says a context window short", () => {
	const said = [128_000, 272_000, 999_999, 1_000_000, 1_048_576, 1_500_000, 2_000_000].map(contextText);
	assert.deepEqual(said, ["128k", "272k", "1M", "1M", "1M", "1.5M", "2M"]);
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
