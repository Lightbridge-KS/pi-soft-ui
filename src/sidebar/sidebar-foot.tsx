// The sidebar's foot, in place of the built-in row of icons: Settings by its name at the start, the things switch and
// Home at the end. The rest of that row moved: the Inbox to a row of its own (`inbox-row.tsx`), the button that folds
// the sidebar to the window's top left (`sidebar-controls.tsx`). A phone's drawer has the same foot, and no such button.

import { Button, IconButton } from "@earendil-works/elanor-react";
import { homePath, PiMark, SettingsIcon, useLinkHref, useMessages } from "@earendil-works/pi-roam/v1/web";
import type { RailFootModel } from "@earendil-works/pi-roam/v1/web/coding";
import { messages } from "../messages.ts";
import { useShare } from "./shared.ts";
import styles from "./sidebar.module.css";
import { SidebarControls } from "./sidebar-controls.tsx";
import { type Things, ThingsIcon } from "./things-icons.tsx";
import { Tip } from "./tip.tsx";
import { SharedInbox } from "./waiting-inbox.ts";

/** The things switch's turn: what a press shows next, and its words. */
const NEXT = {
	none: ["content", "showContent"],
	content: ["all", "showAllThings"],
	all: ["none", "hideThings"],
} as const satisfies Record<Things, readonly [Things, string]>;

export function SidebarFoot({ model }: { readonly model: RailFootModel }) {
	const { frame, settings, inbox, things } = model;
	const { t } = useMessages(messages);
	const href = useLinkHref();
	useShare(SharedInbox, inbox);
	const folded = frame.kind === "sidebar" && frame.collapsed;
	const [next, words] = NEXT[things.shown];
	return (
		<>
			{frame.kind === "sidebar" ? <SidebarControls folded={folded} inbox={inbox} /> : null}
			{folded ? (
				// Marks the sidebar as one that has its way back elsewhere: it hides (`sidebar.module.css`).
				<span data-soft-folded="" hidden />
			) : (
				<div className={styles.foot} data-soft-foot="">
					{settings === undefined ? null : (
						<Button
							aria-pressed={settings.pressed}
							className={styles.settings}
							data-soft-settings=""
							hierarchy="tertiary"
							iconStart={<SettingsIcon />}
							onClick={settings.toggle}
						>
							{t("settings")}
						</Button>
					)}
					<Tip side="top">
						<IconButton
							aria-label={t(words)}
							data-soft-things={things.shown}
							density="compact"
							onClick={() => things.show(next)}
						>
							<ThingsIcon shown={things.shown} />
						</IconButton>
					</Tip>
					<Tip side="top">
						<a aria-label={t("home")} className={styles.home} data-soft-home="" href={href(homePath([]))}>
							<PiMark size={20} />
						</a>
					</Tip>
				</div>
			)}
		</>
	);
}
