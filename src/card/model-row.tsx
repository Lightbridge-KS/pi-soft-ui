// A model in the card's list.

import { SearchableDropdown } from "@earendil-works/elanor-react";
import { CheckIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import type { MouseEvent, ReactNode } from "react";
import { messages } from "../messages.ts";
import { contextText, type Listed } from "../models/models.ts";
import styles from "./models-view.module.css";
import { Star } from "./star.tsx";

/** A model: its name, whether it is the standard one, how much it reads, its check and its star. */
export function ModelRow({
	model,
	mark,
	chosen,
	standard,
	favorite,
	onStar,
}: {
	readonly model: Listed;
	readonly mark: ReactNode;
	readonly chosen: boolean;
	readonly standard: boolean;
	readonly favorite: boolean;
	readonly onStar: () => void;
}) {
	const { t } = useMessages(messages);
	const { name, contextWindow } = model.info;
	const context = contextText(contextWindow);
	const said = [
		name,
		model.providerLabel,
		t("context", context),
		standard && t("standard"),
		favorite && t("favorite"),
	].filter(Boolean);
	return (
		<SearchableDropdown.Item
			aria-label={said.join(", ")}
			className={styles.row}
			data-providers-model={model.info.model}
			value={model}
		>
			{mark}
			<span className={styles.name}>{name}</span>
			{standard ? <span className={styles.badge}>{t("standard")}</span> : null}
			<span className={styles.end}>
				{context}
				{chosen ? <CheckIcon /> : null}
			</span>
			{/* The pointer's way; the keys' is Alt+Enter in the search, where the focus stays. */}
			<button
				aria-hidden="true"
				className={styles.star}
				data-on={favorite ? "" : undefined}
				data-soft-star=""
				onClick={(event) => {
					event.stopPropagation();
					onStar();
				}}
				onMouseDown={keepRow}
				onMouseUp={keepRow}
				tabIndex={-1}
				title={t(favorite ? "unstar" : "star")}
				type="button"
			>
				<Star on={favorite} />
			</button>
		</SearchableDropdown.Item>
	);
}

/** Keeps a press on a row's star from being the row's, and the focus in the search. */
function keepRow(event: MouseEvent): void {
	event.preventDefault();
	event.stopPropagation();
}
