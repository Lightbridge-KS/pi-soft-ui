// The page's side: the look (the `*.module.css` here: rules on Pi Roam's own markup), and in place of the built-in ones
// the model picker, wherever a model is chosen, the row of a session's composer, and the sidebar's foot.

import "./shades.module.css";
import "./frame.module.css";
import "./popups.module.css";
import "./look.module.css";
import "./round.module.css";
import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { Components, componentOf } from "@earendil-works/pi-roam/v1/web";
import { CodingRailSections, RailFootView } from "@earendil-works/pi-roam/v1/web/coding";
import { ModelPicker, type ModelPickerProps } from "@earendil-works/pi-roam/v1/web/providers";
import { ComposerFooterView } from "@earendil-works/pi-roam/v1/web/transcript";
import { CardPicker } from "./card/card-picker.tsx";
import { ListPicker } from "./list/list-picker.tsx";
import { messages } from "./messages.ts";
import { softUi } from "./plugin.ts";
import { SessionFooter } from "./session/session-footer.tsx";
import { InboxRow } from "./sidebar/inbox-row.tsx";
import { SidebarFoot } from "./sidebar/sidebar-foot.tsx";
import { StartPlace } from "./sidebar/start-place.ts";

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	self.contribute(Components, [
		componentOf(ModelPicker, Picker, { replaces: true }),
		componentOf(ComposerFooterView, SessionFooter, { replaces: true }),
		componentOf(RailFootView, SidebarFoot, { replaces: true }),
	]);
	// Below New and Search (2).
	self.contribute(CodingRailSections, [
		{ slot: "header", part: softUi.id("inbox"), order: 3, component: InboxRow },
		{ slot: "header", part: softUi.id("start-place"), order: 4, component: StartPlace },
	]);
});

/** In a composer the button with its card; in a form or a settings list the plain lists, as the built-in's look. */
function Picker(props: ModelPickerProps) {
	return props.variant === "ghost" ? <CardPicker {...props} /> : <ListPicker {...props} />;
}
