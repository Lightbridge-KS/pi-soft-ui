// A session composer's footer on page stand-ins: the ring reads the figures Pi draws and follows them, says the share
// only near the window's end, and its card holds the figures and where the session works.
import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { type PageStandIns, pageStandIns } from "@earendil-works/pi-roam/v1/testing/page";
import { waitFor } from "@testing-library/dom";
import { type ReactNode, useState } from "react";
import { SessionFooter } from "../src/session/session-footer.tsx";
import softComposerWeb from "../src/web.tsx";

const pi = ids.workspace("pi");

/** The figures as Pi marks them up, `used` percent of the context full. */
function Figures({ used }: { readonly used: number }) {
	return (
		<div data-composer-figures="">
			<button aria-label={`Context: ${used} of 100 tokens used`} data-figure="context" type="button">
				{/* biome-ignore lint/a11y/useSemanticElements: as Pi marks its meter up. */}
				<span
					aria-hidden
					aria-label="Context"
					aria-valuemax={100}
					aria-valuemin={0}
					aria-valuenow={used}
					data-semantic={used < 80 ? "neutral" : "warning"}
					role="meter"
					tabIndex={-1}
				/>
				<span data-figure-value="">{used}/100</span>
			</button>
			<button aria-label="Cache hit rate: 98%" data-figure="cache" type="button">
				<span data-figure-value="">CH 98%</span>
			</button>
		</div>
	);
}

/**
 * Where a session works, as `SessionLocation`: an icon in a footer, else a line of words, a press moving it from either;
 * here every move is refused.
 */
function Where({ look }: { readonly look?: "line" | "icon" }) {
	const [error, setError] = useState<string>();
	const move = () => setError("There is no such folder.");
	return (
		<>
			{look === "icon" ? (
				<button aria-label="Where it works" data-sessions-location="" onClick={move} type="button" />
			) : (
				<button data-sessions-location="" onClick={move} type="button">
					~/shop
				</button>
			)}
			{error === undefined ? null : <p data-error-line="">{error}</p>}
		</>
	);
}

function Footer({ figures }: { readonly figures?: ReactNode }) {
	const [used, setUsed] = useState(41);
	return (
		<>
			<button onClick={() => setUsed(86)} type="button">
				Fill
			</button>
			<SessionFooter
				BuiltIn={() => <span>The built-in row</span>}
				figures={figures ?? <Figures used={used} />}
				location={<Where look="icon" />}
				pickers={<span>The model</span>}
			/>
		</>
	);
}

let page: PageStandIns;
beforeEach(async () => {
	page = await pageStandIns(
		{
			tree: { workspace: pi, kind: ids.kind("pi.things.pi"), name: "Root", things: [] },
			builtIns: ["things", "transcript", "mentions", "preferences"],
			facets: [{ name: "kittipos.soft-composer", facet: softComposerWeb }],
			address: `/w/${pi}`,
		},
		context,
	);
});
afterEach(() => page.close(context));

it("shows the context's share as a ring, and says it near the window's end", async () => {
	page.render(<Footer />);
	const ring = await page.screen.findByRole("button", { name: "Session details. Context: 41 of 100 tokens used" });
	assert.equal(ring.style.getPropertyValue("--used"), "41");
	assert.equal(ring.textContent, "", "quiet while there is room");
	page.screen.getByText("The model");
	await page.user.click(page.screen.getByRole("button", { name: "Fill" }));
	await waitFor(() => assert.equal(ring.style.getPropertyValue("--used"), "86"));
	assert.equal(ring.textContent, "86%");
	assert.equal(ring.getAttribute("data-soft-ring"), "warning");
});

it("opens a card with the figures and where the session works, in words", async () => {
	page.render(<Footer />);
	assert.ok(page.screen.queryByRole("button", { name: "Where it works" }) === null, "no icon in the row");
	await page.user.click(await page.screen.findByRole("button", { name: /^Session details/ }));
	await page.screen.findByRole("button", { name: "Context: 41 of 100 tokens used" });
	page.screen.getByRole("button", { name: "Cache hit rate: 98%" });
	page.screen.getByRole("button", { name: "~/shop" });
	assert.deepEqual(page.errors, []);
});

it("opens the card again with the reason of a refused move", async () => {
	page.render(<Footer />);
	await page.user.click(await page.screen.findByRole("button", { name: /^Session details/ }));
	await page.user.click(await page.screen.findByRole("button", { name: "~/shop" }));
	// The one reason: the move is the hidden location's, which stays as the card goes.
	const said = () => page.screen.queryAllByText("There is no such folder.").filter((each) => each.role === "alert");
	await waitFor(() => assert.equal(said().length, 1));
	assert.ok(said()[0]?.closest("[data-soft-session]") !== null);
});

it("leaves the row to Pi where it can't read it", async () => {
	page.render(<Footer figures={<span>Figures drawn another way</span>} />);
	await page.screen.findByText("The built-in row");
	assert.ok(page.screen.queryByRole("button", { name: /^Session details/ }) === null);
});
