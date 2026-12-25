## [Unreleased]

### Added

- Favorites: a star keeps a model at hand, saved per person.
- A rail beside the models, with the favorites and each model provider by its logo.
- Each model's context window, a mark on the default for new sessions, and a way to the provider's settings.
- A back arrow from the models to the slider.
- A ring for the context in a session's composer, in place of the row of figures. Its card has the figures and the session's folder.

- Two shades: a lighter sidebar beside a darker page, which has a round corner there. In the light theme, light grey beside white.
- Soft tabs in place of square ones, over hairlines, which also stand beside the sidebar and between the halves of a split view.
- Round rows in the sidebar, and a list that fades out above its foot.
- A rounder command menu with its rows closer together, and rounder menus, lists of choices and dialogs.
- A test that tells which parts of Pi Roam's markup the look selects are gone.

### Changed

- The plugin is now Soft UI, `kittipos.soft-ui`. It was Soft composer, `kittipos.soft-composer`: remove that one, and star your favorite models again.
- Rounder corners: the card, its buttons, what opens from it, the message bubbles, the button to the newest message, tooltips.
- The ring and the model stand inside the card at every width.
- The source is in `src/`, and the plugin has the MIT license.
- The models show one provider at a time; the search still looks through all of them.

### Fixed

- Opening the models no longer lifts the whole page.

## [0.1.0]

### Added

- First version: the rounded card, the round Send, the start screen's tray, and the model button with its thinking slider and model list.
