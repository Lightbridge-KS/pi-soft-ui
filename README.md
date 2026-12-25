# Soft composer

A Pi Roam plugin that gives every composer a softer look and one button for the model and its thinking level.

## What it changes

- **The card**: rounded corners, a fainter edge, a solid round Send. The model moves inside, beside Send; in a session the location and the figures stand before it.
- **The start screen**: the line saying where to work becomes a tray tucked behind the card.
- **The model button**: opens a card with a slider for the thinking level. The model's name in the card leads to the models.
- **The models**: a search over all of them, and a rail with your favorites and each model provider. A row shows how much the model reads (its context window) and which model is the default for new sessions. The gear opens the provider's settings. Escape or the arrow goes back to the slider.
- **Favorites**: press the star on a row, or Alt+Enter in the search for the highlighted model. They are saved per person on the Pi, so they are the same in every browser. The list opens at the favorites when the current model is one of them.
- **Settings and set-up screens**: the model rows work and look as the built-in ones.

In a narrow session composer the model row stays below the card, as it does when another plugin adds a button beside Send.

## Work on it

Edit, then apply on the Plugins page. The checks need Node 26.15.1 or newer:

```sh
npm install --ignore-scripts
npm run format
npm run check
npm test
```

| File | What |
| --- | --- |
| `look.module.css` | the card, Send, the start screen's tray |
| `card-picker.tsx`, `card-picker.module.css` | the model button, its card and the slider; the blue is `--soft-accent` |
| `models-view.tsx`, `models-view.module.css` | the card's models: the search, the rail, the rows |
| `favorites.ts`, `use-favorites.ts`, `server.ts` | the favorites: the stored preference, its use on the page, its declaration on the server |
| `list-picker.tsx`, `list-picker.module.css` | the model rows in settings |
| `models.ts`, `model-list.tsx` | grouping and searching the models, the list's state |

The look is written against attributes of Pi Roam's own markup (`data-composer-field` and others). If an update changes them, that part goes back to the built-in look. Turn the plugin off on the Plugins page to undo all of it.
