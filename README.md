# Soft composer

A Pi Roam plugin that gives every composer a softer look and one button for the model and its thinking level.

## What it changes

- **The card**: rounded corners, a fainter edge, a solid round Send. The model moves inside, beside Send; in a session the location and the figures stand before it.
- **The start screen**: the line saying where to work becomes a tray tucked behind the card.
- **The model button**: opens a card with a slider for the thinking level. The model's name in the card leads to the models; their heading is a search field. Escape goes back to the slider, then closes.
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
| `card-picker.tsx`, `card-picker.module.css` | the model button and its card; the slider's blue is `--soft-accent` |
| `list-picker.tsx`, `list-picker.module.css` | the model rows in settings |
| `models.ts`, `model-list.tsx` | grouping, searching and listing the models |

The look is written against attributes of Pi Roam's own markup (`data-composer-field` and others). If an update changes them, that part goes back to the built-in look. Turn the plugin off on the Plugins page to undo all of it.
