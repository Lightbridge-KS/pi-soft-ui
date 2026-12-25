// The window's top left: the button that folds the sidebar away and brings it back, at the same place either way, and
// while it is away New, with a dot for requests that wait. Pi's own bar takes them where it draws one over the app (the
// Mac app); where the app shares the window's top row (a browser), whose bar puts items at its other end, they stand in
// the row themselves, and the tabs keep clear of them (`useTitleRowRegion`).

import { IconButton, Sidebar } from "@earendil-works/elanor-react";
import { CodingApp } from "@earendil-works/pi-roam/v1/coding";
import { AddIcon, DockToRightIcon, useLinks, useMessages } from "@earendil-works/pi-roam/v1/web";
import { TitleBarItem, useTitleRow, useTitleRowRegion } from "@earendil-works/pi-roam/v1/web/chrome";
import { type ReactNode, useState } from "react";
import { messages } from "../messages.ts";
import { softUi } from "../plugin.ts";
import { useShared } from "./shared.ts";
import styles from "./sidebar.module.css";
import { SharedStart } from "./start-place.ts";
import { Tip } from "./tip.tsx";
import type { Inbox } from "./waiting-inbox.ts";

export function SidebarControls({ folded, inbox }: { readonly folded: boolean; readonly inbox: Inbox | undefined }) {
	const { t } = useMessages(messages);
	const row = useTitleRow();
	const start = useShared(SharedStart);
	const links = useLinks();
	const waiting = folded && inbox?.waiting === true;
	const show = waiting ? t("showSidebarWaiting", inbox.label) : t("showSidebar");
	const controls = (
		<>
			<Sidebar.Trigger
				aria-expanded={!folded}
				aria-label={folded ? show : t("hideSidebar")}
				// biome-ignore lint/a11y/useValidAriaValues: takes Elanor's toggle state off, `aria-expanded` says it.
				aria-pressed={undefined}
				className={styles.toggle}
				data-soft-sidebar-toggle=""
			>
				<DockToRightIcon aria-hidden="true" />
				{waiting ? <span className={styles.dot} data-soft-dot="" /> : null}
			</Sidebar.Trigger>
			{folded && start !== undefined ? (
				<Tip side="bottom">
					<IconButton
						aria-label={t("newSession")}
						data-soft-new=""
						density="compact"
						// The coding app's start screen, at the place itself: from there the sidebar shows the same as before.
						onClick={() =>
							links.open(
								{ kind: "workspace", workspace: start },
								{ kind: "app", app: CodingApp, piece: ["~new", start] },
							)
						}
					>
						<AddIcon />
					</IconButton>
				</Tip>
			) : null}
		</>
	);
	if (row !== null) return <InRow>{controls}</InRow>;
	return (
		<TitleBarItem id={softUi.id("sidebar")}>
			<span className={styles.controls}>{controls}</span>
		</TitleBarItem>
	);
}

/** `children` at the start of the window's top row the app shares. */
function InRow({ children }: { readonly children: ReactNode }) {
	const [element, setElement] = useState<HTMLElement | null>(null);
	useTitleRowRegion(element);
	return (
		<span className={`${styles.controls} ${styles.inRow}`} ref={setElement}>
			{children}
		</span>
	);
}
