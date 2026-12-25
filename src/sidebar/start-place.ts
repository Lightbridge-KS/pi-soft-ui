// Where New starts a session while the sidebar is folded: at the place the sidebar shows, as its own New does, and
// nowhere for a person who may start none there. Pi gives both to the sidebar's sections, so this is one, drawing
// nothing.

import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import type { CodingRailSection } from "@earendil-works/pi-roam/v1/web/coding";
import type { ComponentProps } from "react";
import { Shared, useShare } from "./shared.ts";

/** The place New starts a session at; nothing where it starts none. */
export const SharedStart = new Shared<WorkspaceId>();

export function StartPlace({ root, model }: ComponentProps<CodingRailSection["component"]>) {
	const facts = model.source.useFacts(root);
	useShare(
		SharedStart,
		facts.kind === "ready" && facts.value.makes.includes(SessionWorkspace.name) ? root : undefined,
	);
	return null;
}
