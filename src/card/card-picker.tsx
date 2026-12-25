// A composer's model picker: one button naming the model and its thinking level, opening a card with a slider for the
// level; the model's name in it leads to the models, in the same card.

import { announce, type PopoverPopupProps, Skeleton } from "@earendil-works/elanor-react";
import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import type { ModelChoice } from "@earendil-works/pi-roam/v1/harness";
import { ModelProvider } from "@earendil-works/pi-roam/v1/providers";
import { AddThing, Popover, useMessages, usePopup } from "@earendil-works/pi-roam/v1/web";
import type { ModelPickerProps } from "@earendil-works/pi-roam/v1/web/providers";
import { useImperativeHandle, useMemo, useRef, useState } from "react";
import { useFavorites } from "../favorites/use-favorites.ts";
import { messages } from "../messages.ts";
import { DEFAULT_LEVEL, type Level, reasons } from "../models/levels.ts";
import { chosenIn, type Group, groupsOf, type Listed, offeredTwice } from "../models/models.ts";
import styles from "./card-picker.module.css";
import { LevelView } from "./level-view.tsx";
import { ModelsView } from "./models-view.tsx";
import { type Place, placeFor } from "./place.ts";

/** What the card shows: the slider, or the models. */
type View = "level" | "models";

/** The picker as the composer's footer places it. */
export function CardPicker(props: ModelPickerProps) {
	const { t } = useMessages(messages);
	const { models, value, onChange } = props;
	const groups = useMemo(() => (models === undefined ? undefined : groupsOf(models)), [models]);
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
	// Held with the button, not the list: the list opens knowing them.
	const favorites = useFavorites();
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
							) : groups.length === 0 ? (
								<NoModels
									onAdd={
										addProvidersAt === undefined
											? undefined
											: () => {
													opened.onOpenChange(false);
													setAdding(true);
												}
									}
								/>
							) : (
								<ModelsView
									at={addProvidersAt}
									card={card}
									chosen={chosen}
									current={value?.provider}
									favorites={favorites}
									groups={groups}
									onBack={levels ? () => setView("level") : undefined}
									onLeave={() => opened.onOpenChange(false)}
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

/** The add sheet for a model provider at `at`, asked from an empty list. */
function AddProvider({ at, onDone }: { readonly at: WorkspaceId; readonly onDone: (adding: false) => void }) {
	return <AddThing kind={ModelProvider} onAdded={() => onDone(false)} onClose={() => onDone(false)} workspace={at} />;
}

/** No provider offers a model: so it says, with the way to add one. */
function NoModels({ onAdd }: { readonly onAdd: (() => void) | undefined }) {
	const { t } = useMessages(messages);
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
}
