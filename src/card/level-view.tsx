// The card's first view: the thinking level on a slider, and the model's name, which leads to the models.

import { THINKING_LEVELS } from "@earendil-works/pi-roam/v1/harness";
import { ChevronRightIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import { type CSSProperties, useEffect, useLayoutEffect, useRef } from "react";
import { messages } from "../messages.ts";
import { DEFAULT_LEVEL, type Level } from "../models/levels.ts";
import styles from "./level-view.module.css";

/** The slider: a range input (drag, tap, arrow keys, screen readers), drawn by the elements after it. */
export function LevelView({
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
