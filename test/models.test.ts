// The models without a page: their search, the favorites among them, how a context window is said.
import assert from "node:assert/strict";
import { it } from "node:test";
import { toggled } from "../src/favorites/favorites.ts";
import { chosenIn, contextText, favoritesIn, groupsOf, offeredTwice, searched } from "../src/models/models.ts";
import { FIRST, ROWS } from "./stand-ins.ts";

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
