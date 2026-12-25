# TideLight

An English, more interactive theme for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH).

TideLight is a modified version of [LumaTide 0.3.6](https://github.com/Xintao-H/dsh-lumatide) by Xintao-H, which is based on Obsidian Prism by [RMvdesi](https://github.com/RMvdesi/obsidian-prism). It is not an official release of either project, and it is not made by DeepSeek.

![TideLight home screen in the dark theme, with sample chats](assets/previews/home-dark.jpg)

![TideLight home screen in the light theme, with sample chats](assets/previews/home-light.jpg)

## What is different from LumaTide

- **English interface.** The home screen, settings, menus and messages are in English. Translation tools translate to English.
- **Quick-start cards.** Click a card to fill the message box. It never sends for you. You can edit, add and remove cards.
- **Clickable activity map.** Click a day to see its chats, then click a chat to open it.
- **Breakable glass.** Click empty glass on the activity card to crack it, and again to break it. Each pane hides a second chart. Clicking a day still opens its chats.
- **Opening animation.** A humpback whale surfaces under the aurora, and the water drains away to show the app. Light themes get a sunrise version. It plays once when the app opens. Click or press a key to skip it.
- **Livelier sidebar.** Aurora light that gathers beside the open chat, a strip showing your last 14 days, and project colours that match the home charts.
- **Jumping pets.** The pixel pets jump around by themselves. They wait while you type or while DeepSeek is working. Turn them off in the Interaction settings.
- **Projects tab** with your chats per project.
- **Recent chats tab** and a **day streak** on the home screen.
- **Small touches.** A greeting that follows the time of day, cards that lean towards your pointer, and a whale that gives tips when you click it.
- **Home settings.** Turn the cards, the tilt, the breakable glass, the activity card, the opening or any of the sidebar extras off.

Everything else from LumaTide is still here: colour themes, aurora, ripples, pixel pets, the context meter and the effort slider.

## Install

You need [Git](https://git-scm.com/downloads).

1. In DSH, turn off or remove `dsh-lumatide` if you have it. Do not run both at once.
2. Open **Plugins → Add plugin**.
3. Paste `https://github.com/gmx369x/dsh-tidelight` and add it.
4. Quit DSH completely, including its tray icon, then open it again.

Your LumaTide settings carry over. To remove TideLight, turn it off or remove it on the Plugins page.

## Settings

Open **Settings → General → TideLight**. The **Home** tab holds the new options.

## Change it yourself

Edit the files in `src/`, then build. You need [Node.js](https://nodejs.org). There is nothing else to install.

```
node scripts/build.mjs
```

This rebuilds `lib/client.js`, the file DSH loads. Commit it together with your changes, or people who install from GitHub will not get them.

Install from GitHub, not from your working folder. DSH links to a local folder, and replacing that link can delete files inside it.

| File | What it holds |
|---|---|
| `src/home-kit.js`, `src/home-kit.css` | Quick-start cards, tips, chat lists |
| `src/break-glass.js`, `src/break-glass.css` | Breakable glass and the charts under it |
| `src/tide-rise.js`, `src/tide-rise.css`, `assets/whale-night.mp4` | Opening animation |
| `src/side-tide.js`, `src/side-tide.css` | Sidebar glow, activity strip and project colours |
| `src/pet-play.js`, `src/pet-timer.js` | Jumping pets |
| `src/studio-home.js` | Home screen, activity map, trends |
| `src/panel.js` | Settings |
| `src/state.js` | Default settings and theme names |
| `vendor/` | Original effect engines from Obsidian Prism |

## Privacy

Cards and settings are stored on your PC. TideLight sends text to your chosen model only when you use the translate, side chat or Chat features.

## Licence and credits

[GPL-3.0-only](LICENSE). If you share a changed version, keep the same licence, share its source, keep the credits, and say what you changed and when. See [NOTICE](NOTICE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

The whale in the opening film is based on [High-Poly Humbpack Whale](https://sketchfab.com/3d-models/high-poly-humbpack-whale-5a6a09f1c27e4d0f890f2a30c10d7a81) by [K9239](https://sketchfab.com/K9239), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). It was posed, animated, lit and rendered for TideLight.

- Obsidian Prism, the original work: Copyright (C) 2026 RMvdesi and contributors
- LumaTide, the DSH version: Xintao-H
- TideLight changes: 2026-12-25 and 2026-12-26
