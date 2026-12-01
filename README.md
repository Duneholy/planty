<div align="center">

  <h1>🌿 Planty</h1>
  <p><strong>A simple, fast app for plant and pet care</strong></p>
  <p>A streamlined interface with a calendar, today’s tasks, and care cards.</p>
  <p><strong>Author:</strong> Yury Mikhno</p>

</div>

<div align="center">

[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)

</div>

---

<p align="center">
  <img src="docs/screenshots/home.png" alt="Home screen showing the calendar, weather, and today’s tasks" width="920" />
</p>

Open Planty to see which plants need watering and which pets need feeding. Your data stays on your computer.

---

## Features

* **Task cards.** See everything that’s due in one deck. Swipe to mark a task as done or skip it.
* **Care at a glance.** Browse a plant catalog with pictures and care instructions, track tasks for each pet, and check your calendar and local weather.
* **Flexible watering schedules.** Planty calculates watering intervals based on the season and weather. You can also set the interval in days yourself.
* **Custom plants.** Select “Other” and enter the plant’s Latin name to generate care instructions with AI.
* **Ask the botanist.** Use OpenRouter, OpenAI, or Sber. Your API key is stored locally. The calendar works without an API key.
* **Available in English and Russian.**

<p align="center">
  <img src="docs/screenshots/swipes.png" alt="Today’s task deck" width="720" />
</p>

<p align="center">
  <img src="docs/screenshots/plants.png" alt="Selecting a plant from the catalog" width="720" />
</p>

<p align="center">
  <img src="docs/screenshots/interval.png" alt="Watering interval" width="720" />
</p>

<p align="center">
  <img src="docs/screenshots/settings-llm.png" alt="Language and botanist settings" width="720" />
</p>

---

## Installation and launch

Download Planty from the [releases page](https://github.com/Duneholy/planty/releases). Node.js is bundled.

### Windows

Download and extract the archive, then double-click **`Planty.bat`**. Your browser opens automatically. Close the launcher window to stop Planty.

### macOS

Download **`Planty-1.0.2-universal.dmg`** from the [releases page](https://github.com/Duneholy/planty/releases).

1. Open the disk image.
2. Run **`Install Planty.command`**. If macOS prompts you the first time, choose “Open.”
3. The installer copies Planty to Applications, clears the download quarantine flag, and opens the app.

After installation, open Planty from Applications. It runs in its own window.

---

## Getting started

1. Launch Planty and create a local account.
2. Enter your home coordinates to get local weather.
3. Add your plants and any pets you care for.
4. Open the task deck each day to see what’s due.

---

## Project structure

```
server.js          # app and calendar
lib/               # accounts, weather, botanist, and care tips
public/            # user interface
Planty.bat         # Windows launcher
desktop/main.js    # macOS app window
data/              # user data, created locally and excluded from the repository
```

Planty uses **Node.js** and **Express**.

---

## License

[MIT](LICENSE) © Yury Mikhno, 2026
