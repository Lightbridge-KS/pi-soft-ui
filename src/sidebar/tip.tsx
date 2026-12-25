import { Tooltip } from "@earendil-works/elanor-react";
import type { ReactElement } from "react";

/** `children`, an icon alone named by its `aria-label`, with that name as its tooltip. */
export function Tip({
	side,
	children,
}: {
	readonly side: "top" | "bottom";
	readonly children: ReactElement<{ "aria-label": string }>;
}) {
	return (
		<Tooltip.Root>
			<Tooltip.Trigger render={children} />
			<Tooltip.Portal>
				<Tooltip.Positioner side={side}>
					<Tooltip.Popup>{children.props["aria-label"]}</Tooltip.Popup>
				</Tooltip.Positioner>
			</Tooltip.Portal>
		</Tooltip.Root>
	);
}
