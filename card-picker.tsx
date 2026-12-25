// A composer's model picker: one button naming the model and its thinking level, opening a card with a slider for the
// level; the model's name in it leads to the models, in the same card.

import { announce, type PopoverPopupProps, SearchableDropdown, Skeleton } from "@earendil-works/elanor-react";
import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { type ModelChoice, THINKING_LEVELS } from "@earendil-works/pi-roam/v1/harness";
import { ModelProvider } from "@earendil-works/pi-roam/v1/providers";
import { AddThing, ChevronRightIcon, Popover, useMessages, usePopup } from "@earendil-works/pi-roam/v1/web";
import type { ModelPickerProps } from "@earendil-works/pi-roam/v1/web/providers";
import { type CSSProperties, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import styles from "./card-picker.module.css";
import { messages } from "./messages.ts";
import { ModelRows, useModelList } from "./model-list.tsx";
import { chosenIn, type Group, groupsOf, type Listed, offeredTwice } from "./models.ts";

type Level = ModelChoice["thinking"];

/** The level a model starts with when none was chosen, as the built-in picker's. */
export const DEFAULT_LEVEL: Level = "medium";

/** What the card shows: the slider, or the models. */
type View = "level" | "models";

/** The picker as the composer's footer places it. */
export function CardPicker(props: ModelPickerProps) {
	const { t } = useMessages(messages);
	const { models, value, onChange } = props;
	const groups = useMemo(
		() => (models === undefined ? undefined : groupsOf(models, value?.provider)),
		[models, value?.provider],
	);
	if (groups === undefined)
		return (
			<span className={styles.pill} data-providers-picker="loading" data-soft-picker="" inert>
				<Skeleton>Claude Opus medium</Skeleton>
			</span>
		);
	const chosen = chosenIn(groups, value);
	if (onChange !== undefined) return <Card {...props} chosen={chosen} groups={groups} onChange={onChange} />;
	// Read only: the choice as text, nothing where there is none and none to choose.
	if (value === null && groups.length === 0) return null;
	return (
		<span className={styles.pill} data-providers-picker="read" data-soft-picker="">
			<span data-providers-name="">{value === null ? t("noModel") : (chosen?.info.name ?? value.model)}</span>
			{value !== null && reasons(chosen) ? <span>{t(value.thinking)}</span> : null}
		</span>
	);
}

/** Whether a choice has a level to show: its model reasons, or is offered no longer (nothing says it doesn't). */
export function reasons(chosen: Listed | undefined): boolean {
	return chosen === undefined || chosen.info.reasoning;
}

/** The button and its card, for a choice the reader may change. */
function Card({
	groups,
	chosen,
	value,
	onChange,
	returnFocus,
	addProvidersAt,
	ref,
}: ModelPickerProps & {
	readonly groups: readonly Group[];
	readonly chosen: Listed | undefined;
	readonly onChange: (choice: ModelChoice) => void;
}) {
	const { t } = useMessages(messages);
	const popup = usePopup();
	const trigger = useRef<HTMLButtonElement>(null);
	const card = useRef<HTMLDivElement>(null);
	// The slider is the card's first view where there is a level to set, else the models are its only one.
	const levels = value !== null && reasons(chosen);
	const [view, setView] = useState<View>("level");
	const shown: View = levels ? view : "models";
	// The level under a drag, shown at once and written as the drag ends.
	const [dragged, setDragged] = useState<Level>();
	const level = dragged ?? value?.thinking ?? DEFAULT_LEVEL;
	const [adding, setAdding] = useState(false);
	// Where the card stands, decided as it opens and kept while it is open: it never jumps as its content changes.
	const [place, setPlace] = useState<Place>({ side: "top", align: "end" });

	const opened = useMemo(
		() => ({
			...popup,
			onOpenChange: (open: boolean) => {
				if (open) {
					setView("level");
					setPlace(placeFor(trigger.current));
				} else setDragged(undefined);
				popup.onOpenChange(open);
			},
		}),
		[popup],
	);
	// "Choose model" elsewhere (a notice above the field, the command menu) opens at the models.
	useImperativeHandle(
		ref,
		() => ({
			open: () => {
				setView("models");
				setPlace(placeFor(trigger.current));
				popup.onOpenChange(true);
			},
		}),
		[popup],
	);

	const pick = (model: Listed) => {
		const same = value !== null && value.provider === model.provider && value.model === model.info.model;
		if (!same) {
			onChange({ provider: model.provider, model: model.info.model, thinking: value?.thinking ?? DEFAULT_LEVEL });
			if (trigger.current !== null) announce(t("pickedModel", model.info.name), trigger.current);
		}
		if (model.info.reasoning) setView("level");
		else opened.onOpenChange(false);
	};
	const setLevel = (next: Level) => {
		setDragged(undefined);
		if (value !== null && next !== value.thinking) onChange({ ...value, thinking: next });
	};
	// Escape in the models goes back to the slider they were opened from; there it closes the card.
	const onKeyDown: PopoverPopupProps["onKeyDown"] = (event) => {
		if (event.key !== "Escape" || shown !== "models" || !levels) return;
		event.preventBaseUIHandler();
		event.stopPropagation();
		setView("level");
	};
	// As the card goes, the focus returns to the composer's text; a control the person pressed meanwhile keeps it.
	const finalFocus =
		returnFocus === undefined
			? undefined
			: () => {
					const focused = document.activeElement;
					if (focused === null || focused === document.body || card.current?.contains(focused)) returnFocus();
					return false;
				};

	const name = value === null ? t("chooseModel") : (chosen?.info.name ?? value.model);
	return (
		<>
			<Popover.Root popup={opened}>
				<Popover.Trigger
					aria-label={levels ? t("pill", name, t(level)) : t("pillModel", name)}
					data-providers-model-trigger=""
					data-providers-picker="pick"
					data-soft-picker=""
					ref={trigger}
					render={<button className={styles.pill} type="button" />}
				>
					<span data-providers-name="">{name}</span>
					{levels ? <span>{t(level)}</span> : null}
				</Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner
						{...place}
						collisionAvoidance={{ side: "none", align: "shift" }}
						// Out of the page's own height: the card grows from the slider to the models before it is placed
						// anew, and hanging below the window for that moment it would make the page scrollable.
						positionMethod="fixed"
						sideOffset={8}
					>
						<Popover.Popup
							aria-label={t("modelAndThinking")}
							className={styles.card}
							data-soft-card={shown}
							finalFocus={finalFocus}
							initialFocus={false}
							onKeyDown={onKeyDown}
							ref={card}
							tabIndex={-1}
						>
							{shown === "level" ? (
								<LevelView
									level={level}
									model={
										chosen !== undefined && offeredTwice(groups, chosen)
											? `${name} · ${chosen.providerLabel}`
											: name
									}
									onDrag={setDragged}
									onModels={() => setView("models")}
									onPick={setLevel}
								/>
							) : (
								<ModelsView
									card={card}
									chosen={chosen}
									groups={groups}
									onAdd={
										addProvidersAt === undefined
											? undefined
											: () => {
													opened.onOpenChange(false);
													setAdding(true);
												}
									}
									onPick={pick}
								/>
							)}
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
			{adding && addProvidersAt !== undefined ? <AddProvider at={addProvidersAt} onDone={setAdding} /> : null}
		</>
	);
}

/** The side of the button the card stands on, and which of their edges are level. */
type Place = { readonly side: "top" | "bottom"; readonly align: "start" | "end" };

/** The room (px) above the button the card needs: the slider's height, and a few models of the list's. */
const ROOM_ABOVE = 200;

/**
 * The card's place at `button`: above it unless there is no room, level with the edge that stays as the button's text
 * grows and shrinks with the level, the one nearer the composer's: the end inside its card, the start in the row below.
 */
function placeFor(button: HTMLElement | null): Place {
	const composer = button?.closest("[data-composer]");
	if (button === null || composer === null || composer === undefined) return { side: "top", align: "end" };
	const [inner, outer] = [button.getBoundingClientRect(), composer.getBoundingClientRect()];
	const leftIsNearer = inner.left - outer.left < outer.right - inner.right;
	return {
		side: inner.top >= ROOM_ABOVE || inner.top >= innerHeight - inner.bottom ? "top" : "bottom",
		align: leftIsNearer === (getComputedStyle(composer).direction === "ltr") ? "start" : "end",
	};
}

/** The add sheet for a model provider at `at`, asked from an empty list. */
function AddProvider({ at, onDone }: { readonly at: WorkspaceId; readonly onDone: (adding: false) => void }) {
	return <AddThing kind={ModelProvider} onAdded={() => onDone(false)} onClose={() => onDone(false)} workspace={at} />;
}

/** The slider: a range input (drag, tap, arrow keys, screen readers), drawn by the elements after it. */
function LevelView({
	level,
	model,
	onDrag,
	onPick,
	onModels,
}: {
	readonly level: Level;
	readonly model: string;
	readonly onDrag: (level: Level) => void;
	readonly onPick: (level: Level) => void;
	readonly onModels: () => void;
}) {
	const { t } = useMessages(messages);
	const range = useRef<HTMLInputElement>(null);
	const at = THINKING_LEVELS.indexOf(level);
	const last = THINKING_LEVELS.length - 1;
	useEffect(() => range.current?.focus({ preventScroll: true }), []);
	// The browser's own `change`: once as a drag ends and at each key (React's `onChange` is its `input`, at each step),
	// so a drag across the levels writes one of them.
	const picked = useRef(onPick);
	useLayoutEffect(() => {
		picked.current = onPick;
	});
	useEffect(() => {
		const input = range.current;
		if (input === null) return;
		const changed = () => picked.current(levelAt(input.value));
		input.addEventListener("change", changed);
		return () => input.removeEventListener("change", changed);
	}, []);
	return (
		<div className={styles.levelView}>
			<div className={styles.levelName}>{t(level)}</div>
			<button className={styles.toModels} data-soft-models="" onClick={onModels} type="button">
				<span>{model}</span>
				<ChevronRightIcon />
			</button>
			<div className={styles.slider} style={{ "--p": at / last } as CSSProperties}>
				<input
					aria-label={t("thinkingLevel")}
					aria-valuetext={t(level)}
					max={last}
					min={0}
					onChange={(event) => onDrag(levelAt(event.currentTarget.value))}
					ref={range}
					step={1}
					type="range"
					value={at}
				/>
				<div className={styles.fill} />
				{THINKING_LEVELS.map((each, dot) => (
					<i
						className={styles.dot}
						data-on={dot < at ? "" : undefined}
						key={each}
						style={{ "--d": dot / last } as CSSProperties}
					/>
				))}
				<div className={styles.thumb} />
			</div>
		</div>
	);
}

/** The level at a range input's `value`. */
function levelAt(value: string): Level {
	return THINKING_LEVELS[Number(value)] ?? DEFAULT_LEVEL;
}

/** Scrolls `list` to its chosen row, and nothing around it (`scrollIntoView` scrolls the page too). */
function centreChosen(list: HTMLElement): void {
	const row = list.querySelector("[data-selected]")?.getBoundingClientRect();
	if (row === undefined) return;
	const box = list.getBoundingClientRect();
	list.scrollTop += (row.top + row.bottom - box.top - box.bottom) / 2;
}

/** The models: their heading is the search field, the chosen one in sight as they show. */
function ModelsView({
	groups,
	chosen,
	card,
	onPick,
	onAdd,
}: {
	readonly groups: readonly Group[];
	readonly chosen: Listed | undefined;
	readonly card: { readonly current: HTMLDivElement | null };
	readonly onPick: (model: Listed) => void;
	readonly onAdd: (() => void) | undefined;
}) {
	const { t } = useMessages(messages);
	const { root, shown, query } = useModelList(groups, chosen, onPick);
	const list = useRef<HTMLDivElement>(null);
	const search = useRef<HTMLInputElement>(null);
	useEffect(() => {
		if (list.current !== null) centreChosen(list.current);
		// On a touch screen the search would raise the keyboard: the card takes the focus instead.
		const to = matchMedia("(pointer: coarse)").matches ? card.current : (search.current ?? card.current);
		to?.focus({ preventScroll: true });
	}, [card]);
	if (groups.length === 0)
		return (
			<div className={styles.none}>
				{t("noModelsHere")}
				{onAdd === undefined ? null : (
					<button className={styles.add} onClick={onAdd} type="button">
						{t("addProvider")}
					</button>
				)}
			</div>
		);
	return (
		<div className={styles.modelsView}>
			<SearchableDropdown.Root {...root} inline inputValue={query} open>
				<SearchableDropdown.InputGroup className={styles.search}>
					<SearchableDropdown.Input
						aria-label={t("searchModels")}
						data-soft-search=""
						placeholder={t("selectModel")}
						ref={search}
					/>
				</SearchableDropdown.InputGroup>
				<SearchableDropdown.Empty className={styles.empty}>{t("noneFound")}</SearchableDropdown.Empty>
				<SearchableDropdown.List aria-label={t("models")} className={styles.models} ref={list}>
					<ModelRows className={styles.option} groups={shown} />
				</SearchableDropdown.List>
			</SearchableDropdown.Root>
		</div>
	);
}
