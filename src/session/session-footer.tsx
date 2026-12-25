// A session composer's footer, in place of the built-in row: a ring showing how full the context is, then the model. The
// ring opens a card with what the row showed: the figures, each opening its detail, and where the session works.

import { Tooltip } from "@earendil-works/elanor-react";
import { ErrorLine, Popover, useMessages, usePopup } from "@earendil-works/pi-roam/v1/web";
import type { ComposerFooterViewProps } from "@earendil-works/pi-roam/v1/web/transcript";
import { type CSSProperties, cloneElement, isValidElement, type MouseEvent, type ReactNode, useEffect } from "react";
import { messages } from "../messages.ts";
import styles from "./session-footer.module.css";
import { useRowReading } from "./use-row-reading.ts";

export function SessionFooter(props: ComposerFooterViewProps) {
	const { pickers, location, figures, BuiltIn } = props;
	const { t } = useMessages(messages);
	const popup = usePopup();
	const { onOpenChange } = popup;
	const [row, drawn] = useRowReading();
	// A refused move: the card, closed by the pick, opens again to say why.
	useEffect(() => {
		if (row.refused !== undefined) onOpenChange(true);
	}, [row.refused, onOpenChange]);
	// The card's line moves the session through the location drawn out of sight: the card, and all in it, goes with the
	// pick, before the move is answered. A reader who can't move it has none there: the line opens its own words.
	const move = (event: MouseEvent) => {
		const own = drawn.current?.querySelector<HTMLElement>("[data-sessions-location]");
		if (own === null || own === undefined) return;
		event.stopPropagation();
		own.click();
	};
	if (!row.known) return <BuiltIn {...props} />;
	return (
		<>
			<div hidden ref={drawn}>
				{figures}
				{location}
			</div>
			<Popover.Root popup={popup}>
				<Tooltip.Root disabled={popup.open}>
					<Tooltip.Trigger
						render={
							<Popover.Trigger
								aria-label={t("session", row.words)}
								className={styles.ringButton}
								data-soft-ring={row.state}
								style={{ "--used": row.used } as CSSProperties}
							/>
						}
					>
						<span className={styles.ring} />
						{row.state === "neutral" ? null : <span>{t("percent", Math.round(row.used))}</span>}
					</Tooltip.Trigger>
					<Tooltip.Portal>
						<Tooltip.Positioner side="top">
							<Tooltip.Popup>{row.words}</Tooltip.Popup>
						</Tooltip.Positioner>
					</Tooltip.Portal>
				</Tooltip.Root>
				<Popover.Portal>
					<Popover.Positioner align="end" positionMethod="fixed" side="top" sideOffset={8}>
						<Popover.Popup aria-label={t("sessionDetails")} className={styles.card} data-soft-session="">
							<div
								className={styles.figures}
								data-cache={row.cacheRate === undefined ? undefined : ""}
								style={
									{
										"--context": quoted(t("contextRow")),
										"--cache": quoted(t("cacheRow")),
										"--cost": quoted(t("costRow")),
										"--cache-rate": quoted(row.cacheRate ?? ""),
									} as CSSProperties
								}
							>
								{figures}
							</div>
							<div className={styles.location} onClickCapture={move}>
								<span>{t("worksIn")}</span>
								{inWords(location)}
							</div>
							<div className={styles.refused}>
								<ErrorLine text={row.refused} />
							</div>
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
			{pickers}
		</>
	);
}

/** `text` as a CSS string, for a label drawn before a figure. */
function quoted(text: string): string {
	return JSON.stringify(text);
}

/** Where the session works, in words: the footer is handed `SessionLocation` in its icon look, whose other is a line. */
function inWords(location: ReactNode): ReactNode {
	return isValidElement<{ look?: string }>(location) ? cloneElement(location, { look: "line" }) : location;
}
