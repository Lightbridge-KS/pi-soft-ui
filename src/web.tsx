// The page's side: the look (`look.module.css`, rules on the composers' own attributes) and the model picker, in place
// of the built-in one wherever a model is chosen.

import "./look.module.css";
import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { Components, componentOf } from "@earendil-works/pi-roam/v1/web";
import { ModelPicker, type ModelPickerProps } from "@earendil-works/pi-roam/v1/web/providers";
import { CardPicker } from "./card/card-picker.tsx";
import { ListPicker } from "./list/list-picker.tsx";
import { messages } from "./messages.ts";

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	self.contribute(Components, [componentOf(ModelPicker, Picker, { replaces: true })]);
});

/** In a composer the button with its card; in a form or a settings list the plain lists, as the built-in's look. */
function Picker(props: ModelPickerProps) {
	return props.variant === "ghost" ? <CardPicker {...props} /> : <ListPicker {...props} />;
}
