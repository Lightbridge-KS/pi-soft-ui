// The rail beside the models: the favorites, then each model provider by its logo.

import type { KindName } from "@earendil-works/pi-roam/v1";
import { CompatibleKind } from "@earendil-works/pi-roam/v1/providers";
import { useMessages } from "@earendil-works/pi-roam/v1/web";
import { ProviderMark } from "@earendil-works/pi-roam/v1/web/providers";
import type { ReactNode } from "react";
import { messages } from "../messages.ts";
import type { Group } from "../models/models.ts";
import styles from "./models-view.module.css";
import { Star } from "./star.tsx";

/** The rail's first entry, beside the providers' ids (a thing's id is never this). */
export const FAVORITES = "favorites";

/** The rail; `at` is the entry whose models show, `undefined` while a search shows every provider's. */
export function Rail({
	at,
	groups,
	kinds,
	onGo,
}: {
	readonly at: string | undefined;
	readonly groups: readonly Group[];
	readonly kinds: ReadonlyMap<string, KindName> | undefined;
	readonly onGo: (entry: string) => void;
}) {
	const { t } = useMessages(messages);
	return (
		// biome-ignore lint/a11y/useSemanticElements: buttons beside a list, no form's fields.
		<div aria-label={t("providers")} className={styles.rail} role="group">
			<RailButton here={at === FAVORITES} label={t("favorites")} onGo={() => onGo(FAVORITES)}>
				<Star on />
			</RailButton>
			{groups.map((group) => (
				<RailButton
					here={at === group.provider}
					key={group.provider}
					label={group.label}
					onGo={() => onGo(group.provider)}
				>
					<Mark group={group} kinds={kinds} />
				</RailButton>
			))}
		</div>
	);
}

/** An entry of the rail: whose models the list shows. */
function RailButton(props: {
	readonly here: boolean;
	readonly label: string;
	readonly onGo: () => void;
	readonly children: ReactNode;
}) {
	return (
		<button
			aria-label={props.label}
			aria-pressed={props.here}
			data-soft-rail=""
			onClick={props.onGo}
			title={props.label}
			type="button"
		>
			{props.children}
		</button>
	);
}

/**
 * A provider's logo; empty while its kind loads, its name's first letter where the reader isn't told the kind (as the
 * mark draws a compatible endpoint, which has no logo).
 */
export function Mark(props: {
	readonly group: Pick<Group, "provider" | "label">;
	readonly kinds: ReadonlyMap<string, KindName> | undefined;
}) {
	const { group, kinds } = props;
	if (kinds === undefined) return <span className={styles.mark} />;
	return (
		<span className={styles.mark}>
			<ProviderMark kind={kinds.get(group.provider) ?? CompatibleKind.name} name={group.label} />
		</span>
	);
}
