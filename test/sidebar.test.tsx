// The sidebar's buttons on Elanor's own sidebar, the model as Pi's coding app gathers it: the foot, the Inbox's row
// further up, and what stands at the window's top left, open and folded.
import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { Sidebar } from "@earendil-works/elanor-react";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { CodingApp } from "@earendil-works/pi-roam/v1/coding";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { type PageStandIns, pageStandIns } from "@earendil-works/pi-roam/v1/testing/page";
import { componentOf } from "@earendil-works/pi-roam/v1/web";
import { TitleBarItem } from "@earendil-works/pi-roam/v1/web/chrome";
import type { RailFootModel, RailModel } from "@earendil-works/pi-roam/v1/web/coding";
import { waitFor } from "@testing-library/dom";
import { useMemo, useState } from "react";
import { InboxRow } from "../src/sidebar/inbox-row.tsx";
import { SidebarFoot } from "../src/sidebar/sidebar-foot.tsx";
import { StartPlace } from "../src/sidebar/start-place.ts";
import { waitingCount } from "../src/sidebar/waiting-inbox.ts";

const pi = ids.workspace("pi");
const shop = ids.workspace("shop");
let calls: string[];
let page: PageStandIns;

/** What Pi gives a section of the sidebar, as far as `StartPlace` reads it: what the person may make at its root. */
const railModel = (makes: readonly string[]) =>
	({ source: { useFacts: () => ({ kind: "ready", value: { makes } }) } }) as unknown as RailModel;
const MAKES = [SessionWorkspace.name];

function Rail({ phone = false, makes = MAKES }: { readonly phone?: boolean; readonly makes?: readonly string[] }) {
	const [collapsed, setCollapsed] = useState(false);
	const [shown, show] = useState<RailFootModel["things"]["shown"]>("none");
	const model = useMemo(
		(): RailFootModel => ({
			frame: phone ? { kind: "drawer", close: () => {} } : { kind: "sidebar", collapsed },
			settings: { pressed: false, toggle: () => calls.push("settings") },
			inbox: {
				pressed: false,
				toggle: () => calls.push("inbox"),
				label: "Inbox, 2 requests waiting",
				tip: "Inbox",
				waiting: true,
			},
			things: { shown, show },
		}),
		[phone, collapsed, shown],
	);
	return (
		<Sidebar.Root collapsed={collapsed} onCollapsedChange={setCollapsed}>
			<InboxRow />
			<StartPlace model={railModel(makes)} root={shop} />
			<SidebarFoot model={model} />
		</Sidebar.Root>
	);
}

beforeEach(async () => {
	calls = [];
	page = await pageStandIns(
		{
			tree: { workspace: pi, kind: ids.kind("pi.things.pi"), name: "Root", things: [] },
			builtIns: ["things"],
			components: [componentOf(TitleBarItem, ({ children }) => <header>{children}</header>)],
			address: `/w/${pi}`,
		},
		context,
	);
});
afterEach(() => page.close(context));

const button = (name: string) => page.screen.getByRole("button", { name });
const gone = (name: string) => assert.equal(page.screen.queryByRole("button", { name }), null, `${name} is away`);

it("has Settings, the things and Home at the foot, and the Inbox with its count above", async () => {
	page.render(<Rail />);
	await page.user.click(await page.screen.findByRole("button", { name: "Settings" }));
	const inbox = button("Inbox, 2 requests waiting");
	assert.equal(inbox.textContent, "Inbox2");
	await page.user.click(inbox);
	assert.deepEqual(calls, ["settings", "inbox"]);
	for (const press of ["Show content", "Show all things", "Hide things"]) await page.user.click(button(press));
	button("Show content");
	page.screen.getByRole("link", { name: "Home" });
});

it("folds from the window's top left, and says there what waits meanwhile", async () => {
	page.render(<Rail />);
	const toggle = await page.screen.findByRole("button", { name: "Hide sidebar" });
	assert.ok(toggle.closest("header"), "in the window's bar");
	gone("New session");
	await page.user.click(toggle);
	await waitFor(() => assert.equal(toggle.getAttribute("aria-label"), "Show sidebar. Inbox, 2 requests waiting"));
	assert.equal(toggle.getAttribute("aria-expanded"), "false");
	assert.equal(toggle.ownerDocument.activeElement, toggle, "the same button keeps the focus");
	gone("Settings");
	await page.user.click(button("New session"));
	assert.deepEqual(
		page.log.moves.at(-1),
		{ kind: "push", to: `/at/w/${shop}/-/~new/${shop}?app=${CodingApp}` },
		"at the sidebar's place",
	);
	await page.user.click(toggle);
	await page.screen.findByRole("button", { name: "Settings" });
	gone("New session");
});

it("has no New at the top for a person who may start no session there", async () => {
	page.render(<Rail makes={[]} />);
	await page.user.click(await page.screen.findByRole("button", { name: "Hide sidebar" }));
	await page.screen.findByRole("button", { name: /^Show sidebar/ });
	gone("New session");
});

it("leaves a phone's drawer without a button to fold it", async () => {
	page.render(<Rail phone />);
	await page.screen.findByRole("button", { name: "Settings" });
	gone("Hide sidebar");
});

it("reads the count from Pi's words", () => {
	const count = (label: string, waiting = true) => waitingCount({ waiting, label, tip: "Inbox" });
	assert.deepEqual(
		["Inbox, 1 request waiting", "Inbox, 42 requests waiting", "Inbox, 1,204 requests waiting", "Inbox"].map(
			(label) => count(label),
		),
		["1", "42", "99+", ""],
	);
	assert.equal(count("Inbox, 0 requests waiting", false), "");
});
