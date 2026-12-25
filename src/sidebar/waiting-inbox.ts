// The Inbox: Pi gives it to the sidebar's foot, which shares it with its row further up (`inbox-row.tsx`).

import type { RailFootModel } from "@earendil-works/pi-roam/v1/web/coding";
import { Shared } from "./shared.ts";

export type Inbox = NonNullable<RailFootModel["inbox"]>;

export const SharedInbox = new Shared<Inbox>();

/**
 * How many requests wait, as a badge says it. The model has the number only in its words ("Inbox, 2 requests waiting");
 * empty where they have none.
 */
export function waitingCount({ waiting, label, tip }: Pick<Inbox, "waiting" | "label" | "tip">): string {
	if (!waiting) return "";
	const [count = ""] = /\p{Nd}[\p{Nd}.,\s]*/u.exec(label.replace(tip, "")) ?? [];
	const digits = count.replaceAll(/\P{Nd}/gu, "");
	return digits.length > 2 ? "99+" : digits;
}
