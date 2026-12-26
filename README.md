<p align="center"><img src="assets/page/banner.jpg" width="100%" alt="TideLight: make DeepSeek Harness feel alive. A humpback whale surfaces under the northern lights."></p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.4.1-0f766e" alt="Version 1.4.1">
  <img src="https://img.shields.io/badge/DeepSeek_Harness-0.3-2563eb" alt="For DeepSeek Harness 0.3">
  <img src="https://img.shields.io/badge/themes-dark_and_light-7c3aed" alt="Dark and light themes">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-GPL--3.0-64748b" alt="GPL-3.0 licence"></a>
</p>

<p align="center"><a href="#install">Install</a> · <a href="#break-the-glass">Break the glass</a> · <a href="#the-opening">The opening</a> · <a href="#everything-it-adds">Everything it adds</a> · <a href="#settings">Settings</a> · <a href="#licence-and-credits">Credits</a></p>

TideLight is an English, more interactive theme for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH). It turns the empty home screen into a place that shows what you have been working on, and it moves a little while you do.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="assets/previews/home-light.jpg">
    <img src="assets/previews/home-dark.jpg" width="100%" alt="TideLight home screen: quick-start cards, a clickable activity map, an aurora sidebar and pixel pets">
  </picture>
  <br><sub>The real theme with sample chats. This picture follows your GitHub theme, dark or light.</sub>
</p>

TideLight is a modified version of [LumaTide 0.3.6](https://github.com/Xintao-H/dsh-lumatide) by Xintao-H, which is based on Obsidian Prism by [RMvdesi](https://github.com/RMvdesi/obsidian-prism). It is not an official release of either project, and it is not made by DeepSeek.

## Install

You need [Git](https://git-scm.com/downloads).

1. In DSH, turn off or remove `dsh-lumatide` if you have it. Do not run both at once.
2. Open **Plugins → Add plugin**.
3. Paste this link and add it:
   ```
   https://github.com/gmx369x/dsh-tidelight
   ```
4. Quit DSH completely, including its tray icon, then open it again.

Your LumaTide settings carry over. To remove TideLight, turn it off or remove it on the **Plugins** page.

## Break the glass

Click empty glass on the activity card and it cracks. Click again and it breaks, with a different chart underneath. The **Break** button does it in one click.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="assets/previews/home-dark.jpg">
    <img src="assets/page/break-glass.webp" width="588" alt="The activity map cracks, then breaks into pieces that fall away and show a time-of-day chart">
  </picture>
</p>

Every chart has another one behind it:

| Tab | In front | Behind the glass |
|---|---|---|
| **Overview** | Activity map | Time of day |
| **Trends** | Chats over time | Weekly mix by project |
| **Projects** | Chats by project | Projects through the day |

<p align="center"><img src="assets/page/charts.webp" width="100%" alt="Four charts: chats over time, weekly mix by project, chats by project, and projects through the day"></p>

The **Active days** and **Day streak** boxes break too. They hide your busiest weekdays and your last 14 days.

## The opening

A humpback whale surfaces under the northern lights, then the water drains away to show the app. It plays once when the app starts, as soon as the app has finished loading its plugins, and takes about 3 seconds. Closing the window with X only hides the app, so opening it again does not play it. Click or press a key to skip it. Light themes get a sunrise version.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="assets/page/banner.jpg">
    <img src="assets/page/opening.webp" width="100%" alt="The opening: the whale rises and blows, then the water drains away and the home screen appears">
  </picture>
</p>

## Everything it adds

| | What you get |
|---|---|
| 🌐 **English** | The home screen, settings, menus and messages are in English. Translation tools translate to English |
| ⚡ **Quick-start cards** | Click a card to fill the message box. It never sends for you. Add, edit or remove cards |
| 🗓️ **Activity map** | Click a day to see its chats, then click a chat to open it |
| 📊 **Projects and recent chats** | Two more tabs on the home screen, and a day streak |
| 🌌 **Aurora sidebar** | Light gathers beside the open chat, and project colours match the charts |
| 🧪 **14-day strip** | Your last two weeks as little tubes at the bottom of the sidebar |
| 👾 **Jumping pets** | They jump by themselves, and wait while you type or DeepSeek is working |
| 🐋 **Small touches** | A greeting for the time of day, cards that lean towards your pointer, and a whale that gives tips |

Everything else from LumaTide is still here: colour themes, aurora, ripples, pixel pets, the context meter and the effort slider.

## Settings

Open **Settings → General → TideLight**. The **Home** tab can turn off the cards, the tilt, the breakable glass, the activity card, the opening and each sidebar extra. Jumping pets are in the **Interaction** settings.

**Prefer less movement?** Turn **Motion** off. The charts then swap without any effect.

## Privacy

Cards and settings are stored on your PC. TideLight sends text to your chosen model only when you use the translate, side chat or Chat features.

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

## Licence and credits

[GPL-3.0-only](LICENSE). If you share a changed version, keep the same licence, share its source, keep the credits, and say what you changed and when. See [NOTICE](NOTICE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

The whale in the opening film, the banner and the market icon is based on [High-Poly Humbpack Whale](https://sketchfab.com/3d-models/high-poly-humbpack-whale-5a6a09f1c27e4d0f890f2a30c10d7a81) by [K9239](https://sketchfab.com/K9239), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). It was posed, animated, lit and rendered for TideLight.

- Obsidian Prism, the original work: Copyright (C) 2026 RMvdesi and contributors
- LumaTide, the DSH version: Xintao-H
- TideLight changes: 2026-12-25 and 2026-12-26
