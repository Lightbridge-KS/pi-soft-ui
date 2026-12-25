# Soft UI

> Make Pi Roam look more like ChatGPT/Codex.

A Pi Roam plugin that makes the whole page softer: a lighter sidebar beside a darker page, round corners, hairlines, one card for the composer, one ring for the session's figures, and one button for the model and its thinking level.

![Pi Roam's coding app in the dark theme: a lighter sidebar with the Inbox on top and Settings at its foot, beside it the darker page with a round corner, soft tabs over a hairline, a conversation above the composer, and the files of the project at the right.](assets/overview.png)

![The same window with the sidebar folded away: at the top left the button that brings it back, with a blue dot, and New beside it.](assets/sidebar-folded.png)

| The session's figures | The command menu | A dialog |
| --- | --- | --- |
| ![The ring beside the model button opens a card with the context, the cache hit rate, the cost and the session's folder.](assets/session-ring.png) | ![The command menu: a round panel with a pill-shaped search over nine commands.](assets/command-menu.png) | ![The dialog for a new project: its settings in one round group, a round Make button below.](assets/new-project.png) |

| Thinking level | Favorites | One provider's models |
| --- | --- | --- |
| ![The card above the model button, with the thinking level on a slider.](assets/thinking-slider.png) | ![The model list at the favorites: a search on top, a rail with a star and the providers' logos at the left, three starred models at the right.](assets/models-favorites.png) | ![The model list at Anthropic: its models with their context windows, the current one checked, the default one marked.](assets/models-provider.png) |

## What it changes

Around the page:

- **The shades**: the sidebar is a little lighter than built in, the page a little darker, with a round corner beside the sidebar. In the light theme the page is white and the sidebar light grey. The page's shade applies to every screen of Pi Roam.
- **The lines**: those beside the sidebar, below the tabs, between the halves of a split view and below the top bar are fainter, and half a pixel thin where the screen can draw that.
- **The tabs**: soft fills on the page itself. In a split view the half you type in has the stronger one.
- **The sidebar**: round rows, and a long list fades out above its foot. The Inbox is a row below Search, with how many requests wait. At the foot stand Settings by its name, the switch for things, and Home.
- **Folding the sidebar**: its button stands at the window's top left, in the Mac app after the server's name. Folded, the sidebar is away; beside the button is New then, and a dot on it says that a request waits.
- **The command menu**: a round panel with a pill for its search, its rows closer together. The pickers for a project or a folder are pages of it.
- **Menus, lists of choices and dialogs**: round corners, in a shade set off from the page. In a dialog, a list of settings is one round group.

At the composer:

- **The card**: rounded corners, a fainter edge, round buttons, a solid Send. The model moves inside, beside Send.
- **The ring**: in a session, one ring shows how full the context is, in place of the row of figures. From 80% it changes colour and says the share. It opens a card with the context, the cache hit rate and the cost, each opening its detail, and the folder the session works in.
- **The start screen**: the line saying where to work becomes a tray tucked behind the card.
- **The model button**: opens a card with a slider for the thinking level. The model's name in the card leads to the models.
- **The models**: a search over all of them, and a rail with your favorites and each model provider. A row shows how much the model reads (its context window) and which model is the default for new sessions. The gear opens the provider's settings. Escape or the arrow goes back to the slider.
- **Favorites**: press the star on a row, or Alt+Enter in the search for the highlighted model. They are saved per person on the Pi, so they are the same in every browser. The list opens at the favorites when the current model is one of them.
- **Round corners**: the cards and suggestions that open from the composer, the notices above it, the message bubbles, the button to the newest message, and every tooltip in Pi Roam.
- **Settings and set-up screens**: the model rows work and look as the built-in ones.

On a phone the menus and dialogs stay the sheets they are. With forced colours, the page around the composer keeps its built-in lines, tabs, menus and dialogs.

When another plugin adds a button beside Send, the ring and the model stay below the card.

## Install

It needs Pi Roam 1.10 or newer. Clone this repository, then add its folder on the Plugins page (**Add plugin**), or in a terminal:

```sh
pi-roam plugin install <folder of the clone>
```

Pi loads the plugin from that folder, so keep it there.

The look is written against attributes and class names of Pi Roam's own markup (`data-composer-field` and others). If an update changes them, that part goes back to the built-in look. `npm test` tells which ones are gone from the Pi Roam that `package.json` names: raise `@earendil-works/pi-roam` there first. Turn the plugin off on the Plugins page to undo all of it.

## Work on it

[![CI](https://github.com/Lightbridge-KS/pi-soft-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/Lightbridge-KS/pi-soft-ui/actions/workflows/ci.yml)

The checks need Node 26.15.1 or newer. In the repository's folder:

```sh
npm install --ignore-scripts
npm run format
npm run check
npm test
```

After an edit, press Apply on the Plugins page. After a change to `package.json`, Pi asks for an install: run `npm install --ignore-scripts`, then restart Pi.

| In `src/` | What |
| --- | --- |
| `web.tsx`, `server.ts` | where Pi starts the plugin: on the page and on the server |
| `shades.module.css` | the colours of the page, the sidebar and what opens over them, and the hairlines: change them here |
| `frame.module.css` | the sidebar, the page's corner, the lines and the tabs |
| `popups.module.css` | menus, lists of choices, the command menu and dialogs |
| `look.module.css` | the look of every composer: the card, its buttons, the start screen's tray |
| `round.module.css` | round corners on what opens from the composer and stands around it |
| `sidebar/` | the sidebar's foot, the Inbox's row, and the buttons at the window's top left |
| `session/` | the ring and its card, in place of a session composer's row of figures |
| `card/` | the composer's model button and its card: the slider (`level-view.tsx`), the models (`models-view.tsx`) with their rail and rows; the blue is `--soft-accent` in `shades.module.css` |
| `list/` | the model rows in settings and set-up screens |
| `models/` | grouping and searching the models, the thinking levels, the state of a searched list |
| `favorites/` | the favorites: the stored preference and its use on the page |
| `plugin.ts`, `messages.ts` | the plugin's name and the texts people read |

## Release it

GitHub runs the checks on every pull request and on `main`, and drafts a release from a tag:

1. Set the version in `plugin.json`, and the same one with `npm version <version> --no-git-tag-version`, which writes `package.json` and `package-lock.json`. The first release, 0.1.0, has it already.
2. In `CHANGELOG.md`, rename `## [Unreleased]` to `## [<version>] - <year-month-day>`. `node scripts/release-notes.ts v<version>` prints the notes, or says what does not agree yet.
3. Commit, push, and wait for the checks on `main`.
4. Tag that commit and push the tag:

   ```sh
   git tag -a v<version> -m "Soft UI <version>"
   git push origin v<version>
   ```

5. Read the draft on the [releases page](https://github.com/Lightbridge-KS/pi-soft-ui/releases) and publish it.

To rehearse, start the **Release** workflow by hand on `main`: it runs the checks and shows the coming notes in its summary, and makes no release.

## License

[MIT](LICENSE)
