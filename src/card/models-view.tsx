// The card's models: a search over all of them, and beside the list a rail with the favorites and each model provider,
// whose models it shows. A star keeps a model among the favorites.

import { announce, SearchableDropdown } from "@earendil-works/elanor-react";
import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { ArrowBackIcon, ErrorLine, SearchIcon, SettingsIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useMemo, useRef, useState } from "react";
import { isFavorite } from "../favorites/favorites.ts";
import type { FavoritesHold } from "../favorites/use-favorites.ts";
import { messages } from "../messages.ts";
import { favoritesIn, type Group, type Listed } from "../models/models.ts";
import { useModelList } from "../models/use-model-list.ts";
import { type Here, NOWHERE, useHere } from "./here.ts";
import { ModelRow } from "./model-row.tsx";
import styles from "./models-view.module.css";
import { FAVORITES, Mark, Rail } from "./rail.tsx";

export type ModelsViewProps = {
	readonly groups: readonly Group[];
	readonly chosen: Listed | undefined;
	/** The provider of the choice, also of a model it offers no longer (then none is `chosen`). */
	readonly current: string | undefined;
	readonly favorites: FavoritesHold;
	/** The place the models are offered at: whose providers and session defaults the list tells of. */
	readonly at: WorkspaceId | undefined;
	readonly card: { readonly current: HTMLDivElement | null };
	readonly onPick: (model: Listed) => void;
	/** Goes back to the slider; none where the chosen model has no levels. */
	readonly onBack: (() => void) | undefined;
	/** Closes the card, as the person goes to a provider's settings. */
	readonly onLeave: () => void;
};

export function ModelsView(props: ModelsViewProps) {
	return props.at === undefined ? <Models {...props} here={NOWHERE} /> : <ModelsAt {...props} at={props.at} />;
}

/** The models with what `at` tells of them. */
function ModelsAt({ at, ...props }: ModelsViewProps & { readonly at: WorkspaceId }) {
	return <Models {...props} at={at} here={useHere(at, props.groups, props.onLeave)} />;
}

function Models({
	groups,
	chosen,
	current,
	favorites,
	card,
	onPick,
	onBack,
	here,
}: ModelsViewProps & {
	readonly here: Here;
}) {
	const { t } = useMessages(messages);
	const starred = useMemo(() => favoritesIn(groups, favorites.all), [groups, favorites.all]);
	// The rail's entry shown, and how many times one was gone to: each time the list starts anew (`Root`'s key), else it
	// would keep the row the keys were on by its place, now another model's, and Enter would pick that one.
	const [{ asked, visit }, setAsked] = useState(() => ({
		asked: startOf(groups, starred, chosen, current),
		visit: 0,
	}));
	const provider = groups.find((group) => group.provider === asked);
	const idle = useMemo(
		() => [provider ?? { provider: FAVORITES, label: t("favorites"), models: starred }],
		[provider, starred, t],
	);
	const { root, shown, query, setQuery } = useModelList(groups, idle, chosen, onPick);
	const searching = query.trim() !== "";
	const list = useRef<HTMLDivElement>(null);
	const search = useRef<HTMLInputElement>(null);
	// The row the arrow keys or the pointer are on, for the star's key.
	const highlighted = useRef<Listed>(undefined);

	// biome-ignore lint/correctness/useExhaustiveDependencies: at each visit of an entry of the rail.
	useEffect(() => {
		highlighted.current = undefined;
		if (list.current !== null) showChosen(list.current);
		// On a touch screen the search would raise the keyboard: the card takes the focus instead.
		const to = matchMedia("(pointer: coarse)").matches ? card.current : search.current;
		to?.focus({ preventScroll: true });
	}, [visit]);

	const go = (to: string) => {
		setAsked({ asked: to, visit: visit + 1 });
		setQuery("");
	};
	const star = (model: Listed) => {
		const was = isFavorite(favorites.all, idOf(model));
		favorites.toggle(idOf(model));
		if (search.current !== null) announce(t(was ? "unstarred" : "starred", model.info.name), search.current);
	};
	const settings = provider === undefined ? undefined : here.settingsOf(provider.provider);
	return (
		<div className={styles.view}>
			<SearchableDropdown.Root
				{...root}
				inline
				inputValue={query}
				key={visit}
				onItemHighlighted={(model) => {
					highlighted.current = model;
				}}
				open
			>
				<div className={styles.search}>
					{onBack === undefined ? (
						<span className={styles.lead}>
							<SearchIcon />
						</span>
					) : (
						<button
							aria-label={t("back")}
							className={styles.lead}
							onClick={onBack}
							title={t("back")}
							type="button"
						>
							<ArrowBackIcon />
						</button>
					)}
					<SearchableDropdown.InputGroup className={styles.field}>
						<SearchableDropdown.Input
							aria-label={t("searchModels")}
							data-soft-search=""
							onKeyDown={(event) => {
								if (event.key !== "Enter" || !event.altKey) return;
								event.preventBaseUIHandler();
								event.preventDefault();
								if (highlighted.current !== undefined) star(highlighted.current);
							}}
							placeholder={t("searchModels")}
							ref={search}
						/>
					</SearchableDropdown.InputGroup>
				</div>
				<div className={styles.body}>
					{searching ? null : (
						<div className={styles.head}>
							<span>{provider?.label ?? t("favorites")}</span>
							{settings === undefined || provider === undefined ? null : (
								<button
									aria-label={t("settingsOf", provider.label)}
									onClick={settings}
									title={t("settingsOf", provider.label)}
									type="button"
								>
									<SettingsIcon />
								</button>
							)}
						</div>
					)}
					<ErrorLine text={favorites.error} />
					<SearchableDropdown.Empty className={styles.empty}>
						{t(searching ? "noneFound" : favorites.all.length > 0 ? "noFavoritesHere" : "noFavorites")}
					</SearchableDropdown.Empty>
					<SearchableDropdown.List aria-label={t("models")} className={styles.list} ref={list}>
						{shown.map((group) => (
							<SearchableDropdown.Group key={group.provider}>
								{searching ? (
									<SearchableDropdown.GroupLabel className={styles.label}>
										{group.label}
									</SearchableDropdown.GroupLabel>
								) : null}
								{group.models.map((model) => (
									<ModelRow
										chosen={model === chosen}
										favorite={isFavorite(favorites.all, idOf(model))}
										key={model.key}
										mark={
											group.provider === FAVORITES ? (
												<Mark
													group={{ provider: model.provider, label: model.providerLabel }}
													kinds={here.kinds}
												/>
											) : null
										}
										model={model}
										onStar={() => star(model)}
										standard={model === here.standard}
									/>
								))}
							</SearchableDropdown.Group>
						))}
					</SearchableDropdown.List>
				</div>
			</SearchableDropdown.Root>
			<Rail
				at={searching ? undefined : (provider?.provider ?? FAVORITES)}
				groups={groups}
				kinds={here.kinds}
				onGo={go}
			/>
		</div>
	);
}

/**
 * The rail's entry the models open at: the favorites if the chosen model is one, else the choice's provider; without a
 * choice, or with its provider gone, the favorites if there are any, else the nearest provider.
 */
function startOf(
	groups: readonly Group[],
	starred: readonly Listed[],
	chosen: Listed | undefined,
	current: string | undefined,
): string {
	if (chosen !== undefined && starred.includes(chosen)) return FAVORITES;
	if (current !== undefined && groups.some((group) => group.provider === current)) return current;
	return (starred.length > 0 ? undefined : groups[0]?.provider) ?? FAVORITES;
}

/** A listed model as the favorites name it. */
function idOf({ provider, info }: Listed) {
	return { provider, model: info.model };
}

/** Scrolls `list` to its chosen row, else to its top, and nothing around it (`scrollIntoView` scrolls the page too). */
function showChosen(list: HTMLElement): void {
	list.scrollTop = 0;
	const row = list.querySelector("[data-selected]")?.getBoundingClientRect();
	if (row === undefined) return;
	const box = list.getBoundingClientRect();
	list.scrollTop = (row.top + row.bottom - box.top - box.bottom) / 2;
}
