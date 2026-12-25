// The model picker in a settings list ("rows") or a form ("field"): the model's searched list and the level's short one,
// each in a popover, as the built-in picker's. A replacement takes a component's every use, and the built-in is not
// handed to it, so these are drawn here.

import { Dropdown, SearchableDropdown, Skeleton } from "@earendil-works/elanor-react";
import { type ModelChoice, THINKING_LEVELS } from "@earendil-works/pi-roam/v1/harness";
import { CheckIcon, useMessages, usePopup, ValueRow } from "@earendil-works/pi-roam/v1/web";
import type { ModelPickerProps } from "@earendil-works/pi-roam/v1/web/providers";
import { type ReactNode, useImperativeHandle, useMemo } from "react";
import { messages } from "../messages.ts";
import { DEFAULT_LEVEL, reasons } from "../models/levels.ts";
import { chosenIn, type Group, groupsOf, type Listed } from "../models/models.ts";
import { useModelList } from "../models/use-model-list.ts";
import styles from "./list-picker.module.css";

export function ListPicker(props: ModelPickerProps) {
	const { t } = useMessages(messages);
	const { models, value, onChange } = props;
	const rows = props.variant === "rows";
	const groups = useMemo(
		() => (models === undefined ? undefined : groupsOf(models, value?.provider)),
		[models, value?.provider],
	);
	const chosen = groups === undefined ? undefined : chosenIn(groups, value);
	const level = groups !== undefined && value !== null && reasons(chosen) ? value.thinking : undefined;
	let model: ReactNode;
	let thinking: ReactNode;
	if (groups === undefined) model = <Skeleton>Claude Opus (Anthropic)</Skeleton>;
	else if (onChange === undefined) {
		model = <Name chosen={chosen} none={t("noModel")} value={value} />;
		thinking = level;
	} else {
		model = <PickModel {...props} chosen={chosen} groups={groups} onChange={onChange} rows={rows} />;
		if (value !== null && level !== undefined) thinking = <PickLevel onChange={onChange} rows={rows} value={value} />;
	}
	if (rows)
		return (
			<>
				<ValueRow control={model} label={t("model")} />
				{thinking === undefined ? null : <ValueRow control={thinking} label={t("thinking")} />}
			</>
		);
	return (
		<fieldset aria-busy={groups === undefined} aria-label={t("model")} className={styles.fields}>
			{model}
			{thinking}
		</fieldset>
	);
}

/** The model's name with its provider's, or what stands in its place. */
function Name(props: {
	readonly chosen: Listed | undefined;
	readonly value: ModelChoice | null;
	readonly none: string;
}) {
	const { t } = useMessages(messages);
	const { chosen, value } = props;
	return (
		<span className={styles.name}>
			{value === null ? props.none : (chosen?.info.name ?? value.model)}
			{value === null ? null : <small>({chosen?.providerLabel ?? t("notAvailable")})</small>}
		</span>
	);
}

/** The model's trigger and its list. */
function PickModel({
	groups,
	chosen,
	value,
	onChange,
	onNone,
	rows,
	ref,
}: ModelPickerProps & {
	readonly groups: readonly Group[];
	readonly chosen: Listed | undefined;
	readonly onChange: (choice: ModelChoice) => void;
	readonly rows: boolean;
}) {
	const { t } = useMessages(messages);
	const popup = usePopup();
	const { root, shown, setQuery } = useModelList(groups, groups, chosen, ({ provider, info }) => {
		if (value?.provider !== provider || value.model !== info.model)
			onChange({ provider, model: info.model, thinking: value?.thinking ?? DEFAULT_LEVEL });
	});
	const change = (open: boolean) => {
		if (open) setQuery("");
		popup.onOpenChange(open);
	};
	useImperativeHandle(ref, () => ({ open: () => popup.onOpenChange(true) }), [popup]);
	return (
		<SearchableDropdown.Root {...root} onOpenChange={change} open={popup.open}>
			<SearchableDropdown.Trigger
				aria-label={t("model")}
				className={rows ? styles.row : undefined}
				data-providers-model-trigger=""
				data-providers-picker="pick"
				density={rows ? "compact" : "default"}
				variant={rows ? "ghost" : "default"}
			>
				<Name chosen={chosen} none={t("chooseModel")} value={value} />
				<SearchableDropdown.Icon />
			</SearchableDropdown.Trigger>
			<SearchableDropdown.Portal>
				<SearchableDropdown.Positioner>
					<SearchableDropdown.Popup aria-label={t("chooseModel")}>
						<SearchableDropdown.InputGroup>
							<SearchableDropdown.Input aria-label={t("searchModels")} placeholder={t("searchModels")} />
						</SearchableDropdown.InputGroup>
						{onNone === undefined ? null : (
							<button
								className={styles.noModel}
								onClick={() => {
									if (value !== null) onNone();
									change(false);
								}}
								type="button"
							>
								{t("noModel")}
								{value === null ? <CheckIcon /> : null}
							</button>
						)}
						<SearchableDropdown.Empty>
							{groups.length === 0 ? t("noModelsHere") : t("noneFound")}
						</SearchableDropdown.Empty>
						<SearchableDropdown.List aria-label={t("models")}>
							<ModelRows groups={shown} />
						</SearchableDropdown.List>
					</SearchableDropdown.Popup>
				</SearchableDropdown.Positioner>
			</SearchableDropdown.Portal>
		</SearchableDropdown.Root>
	);
}

/** The level's trigger and its list. */
function PickLevel({
	value,
	onChange,
	rows,
}: {
	readonly value: ModelChoice;
	readonly onChange: (choice: ModelChoice) => void;
	readonly rows: boolean;
}) {
	const { t } = useMessages(messages);
	const popup = usePopup();
	return (
		<Dropdown.Root
			onOpenChange={popup.onOpenChange}
			onValueChange={(next) => {
				if (next !== null && next !== value.thinking) onChange({ ...value, thinking: next });
			}}
			open={popup.open}
			value={value.thinking}
		>
			<Dropdown.Trigger
				aria-label={t("thinkingLevel")}
				className={rows ? styles.row : undefined}
				density={rows ? "compact" : "default"}
				variant={rows ? "ghost" : "default"}
			>
				<Dropdown.Value>{(level: ModelChoice["thinking"]) => t(level)}</Dropdown.Value>
				<Dropdown.Icon />
			</Dropdown.Trigger>
			<Dropdown.Portal>
				<Dropdown.Positioner>
					<Dropdown.Popup>
						<Dropdown.List>
							{THINKING_LEVELS.map((level) => (
								<Dropdown.Item key={level} value={level}>
									<Dropdown.ItemText>{t(level)}</Dropdown.ItemText>
									<Dropdown.ItemIndicator />
								</Dropdown.Item>
							))}
						</Dropdown.List>
					</Dropdown.Popup>
				</Dropdown.Positioner>
			</Dropdown.Portal>
		</Dropdown.Root>
	);
}

/** The rows, under their providers' names. */
function ModelRows({ groups }: { readonly groups: readonly Group[] }) {
	return groups.map((group) => (
		<SearchableDropdown.Group key={group.provider}>
			<SearchableDropdown.GroupLabel>{group.label}</SearchableDropdown.GroupLabel>
			{group.models.map((model) => (
				<SearchableDropdown.Item data-providers-model={model.info.model} key={model.key} value={model}>
					{model.info.name}
					<SearchableDropdown.ItemIndicator />
				</SearchableDropdown.Item>
			))}
		</SearchableDropdown.Group>
	));
}
