// The Inbox as a row of the sidebar, below New and Search, with how many requests wait.

import { Button } from "@earendil-works/elanor-react";
import { InboxIcon } from "@earendil-works/pi-roam/v1/web";
import { useShared } from "./shared.ts";
import styles from "./sidebar.module.css";
import { SharedInbox, waitingCount } from "./waiting-inbox.ts";

export function InboxRow() {
	const inbox = useShared(SharedInbox);
	if (inbox === undefined) return null;
	return (
		<Button
			aria-current={inbox.pressed ? "page" : undefined}
			aria-label={inbox.label}
			aria-pressed={inbox.pressed}
			data-soft-inbox=""
			hierarchy="tertiary"
			iconStart={<InboxIcon />}
			onClick={inbox.toggle}
		>
			<span>{inbox.tip}</span>
			{inbox.waiting ? (
				<span aria-hidden="true" className={styles.count} data-soft-count="">
					{waitingCount(inbox)}
				</span>
			) : null}
		</Button>
	);
}
