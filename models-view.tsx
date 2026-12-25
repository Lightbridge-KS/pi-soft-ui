// The card's models: a search over all of them, and beside the list a rail with the favorites and each model provider,
// whose models it shows. A star keeps a model among the favorites.

import { announce, SearchableDropdown } from "@earendil-works/elanor-react";
import type { KindName, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { CompatibleKind, ModelProvider } from "@earendil-works/pi-roam/v1/providers";
import {
	ArrowBackIcon,
	CheckIcon,
	ErrorLine,
	SearchIcon,
	SettingsIcon,
	useLinks,
	useMessages,
	useThings,
} from "@earendil-works/pi-roam/v1/web";
import { ProviderMark } from "@earendil-works/pi-roam/v1/web/providers";
import { useNearestDefaults } from "@earendil-works/pi-roam/v1/web/sessions";
import { type MouseEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { isFavorite } from "./favorites.ts";
import { messages } from "./messages.ts";
import { useModelList } from "./model-list.tsx";
import { chosenIn, contextText, favoritesIn, type Group, type Listed } from "./models.ts";
import styles from "./models-view.module.css";
import type { FavoritesHold } from "./use-favorites.ts";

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

/** What the place tells of its providers, beside their models. */
type Here = {
	/** Each provider's kind, whose logo stands for it; `undefined` while they load. */
	readonly kinds: ReadonlyMap<string, KindName> | undefined;
	/** The model new sessions start with there. */
	readonly standard: Listed | undefined;
	/** Opens a provider's settings; none for a provider the reader isn't let in on. */
	readonly settingsOf: (provider: string) => (() => void) | undefined;
};

const NOWHERE: Here = { kinds: new Map(), standard: undefined, settingsOf: () => undefined };

export function ModelsView(props: ModelsViewProps) {
	return props.at === undefined ? <Models {...props} here={NOWHERE} /> : <ModelsAt {...props} at={props.at} />;
}

const PROVIDERS = { kind: ModelProvider } as const;

/** The models with what `at` tells of them. */
function ModelsAt({ at, ...props }: ModelsViewProps & { readonly at: WorkspaceId }) {
	const { groups, onLeave } = props;
	const links = useLinks();
	const things = useThings(at, PROVIDERS);
	const rows = things.kind === "ready" ? things.rows : undefined;
	const nearest = useNearestDefaults(at);
	const standard = nearest.kind === "ready" ? nearest.defaults?.model : undefined;
	const here: Here = {
		kinds: useMemo(
			() => (things.kind === "loading" ? undefined : new Map(rows?.map((row) => [row.thing, row.kind]))),
			[things.kind, rows],
		),
		standard: chosenIn(groups, standard ?? null),
		settingsOf: (provider) => {
			const row = rows?.find((each) => each.thing === provider);
			if (row?.letIn !== true) return undefined;
			return () => {
				onLeave();
				links.open({ kind: "thing", workspace: at, thing: row.thing }, { kind: "settings" });
			};
		},
	};
	return <Models {...props} at={at} here={here} />;
}

/** The rail's first entry, beside the providers' ids (a thing's id is never this). */
const FAVORITES = "favorites";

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
									<Row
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
			{/* biome-ignore lint/a11y/useSemanticElements: buttons beside a list, no form's fields. */}
			<div aria-label={t("providers")} className={styles.rail} role="group">
				<RailButton here={!searching && provider === undefined} label={t("favorites")} onGo={() => go(FAVORITES)}>
					<Star on />
				</RailButton>
				{groups.map((group) => (
					<RailButton
						here={!searching && provider === group}
						key={group.provider}
						label={group.label}
						onGo={() => go(group.provider)}
					>
						<Mark group={group} kinds={here.kinds} />
					</RailButton>
				))}
			</div>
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
function Mark(props: {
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

/** A model: its name, whether it is the standard one, how much it reads, its check and its star. */
function Row({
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

/** A star, filled (`on`) or drawn by its edge. */
function Star({ on }: { readonly on: boolean }) {
	return (
		<svg aria-hidden="true" className={on ? styles.filled : styles.edge} viewBox="0 0 24 24">
			<path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
		</svg>
	);
}

/** Scrolls `list` to its chosen row, else to its top, and nothing around it (`scrollIntoView` scrolls the page too). */
function showChosen(list: HTMLElement): void {
	list.scrollTop = 0;
	const row = list.querySelector("[data-selected]")?.getBoundingClientRect();
	if (row === undefined) return;
	const box = list.getBoundingClientRect();
	list.scrollTop = (row.top + row.bottom - box.top - box.bottom) / 2;
}
