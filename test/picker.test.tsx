// The composer's model picker on page stand-ins (`/v1/testing/page`): the slider writes one level per change, a searched
// model is picked with Enter, Escape goes from the models back to the slider, a star is saved as the person's favorite and
// the list opens at it.
import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import type { ModelChoice } from "@earendil-works/pi-roam/v1/harness";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { type PageStandIns, pageStandIns } from "@earendil-works/pi-roam/v1/testing/page";
import { fireEvent, waitFor } from "@testing-library/dom";
import { useState } from "react";
import { CardPicker } from "../src/card/card-picker.tsx";
import { Favorites } from "../src/favorites/favorites.ts";
import softComposerWeb from "../src/web.tsx";
import { FIRST, ROWS } from "./stand-ins.ts";

const pi = ids.workspace("pi");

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
