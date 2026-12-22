<div align="center">
  <h1>🌿 Planty</h1>
  <p><strong>A watering calendar for your houseplants</strong><br>
  See which plants need a moisture check today and keep a record of what you watered.</p>
  <p>
    <a href="https://github.com/Duneholy/planty/releases/latest"><strong>Download Planty</strong></a> ·
    <a href="#smart-watering-interval">Smart watering interval</a> ·
    <a href="#installation">Installation</a> ·
    <a href="README.ru.md" lang="ru">Русский</a>
  </p>
  <img src="docs/screenshots/home.png" alt="December calendar with watering history, today’s checks and three illustrated plant cards" width="920">
  <p><sub>All screenshots use demo profiles and sample readings.</sub></p>
</div>

## Smart watering interval

Open a plant card and look for **💧 Watering interval → Smart**. Planty starts with the plant’s usual interval and adjusts it for seasonal growth, temperature and humidity. The card shows the calculation and what to check before you water.

For the Monstera below, the starting interval is 7 days. Winter slows growth, while dry indoor air speeds up drying. Planty rounds **7 × 1.35 × 1 × 0.9** to **9 days**. When the reminder appears, check the top layer of soil. If it’s still damp, skip watering.

<p align="center">
  <img src="docs/screenshots/interval.png" alt="Monstera at 23 °C and 43% humidity with a suggested nine-day check interval" width="640">
</p>

- **Plant type.** A fern needs more frequent checks than a succulent. For a moth orchid, look at the roots and bark. For bulbs, check whether the leaves have died back.
- **Location.** Optional coordinates set the hemisphere and enable local weather. Planty skips the seasonal adjustment in the tropics and when the latitude is unknown.
- **Indoor conditions.** Enter the temperature and humidity near the plant for a better estimate. Outdoor readings carry less weight, and a cold day outside won’t delay checks in a heated room.
- **Manual mode.** Set a fixed interval of 1–60 days for any plant. You can switch back to Smart at any time.

The multipliers are estimates. Pot size, light and the potting mix also affect how quickly a plant dries out. [University of Minnesota watering guide](https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/watering-houseplants) · [RHS winter care guide](https://www.rhs.org.uk/plants/types/houseplants/winter-interest-houseplants-care)

## Getting started

1. Enter a profile name and select **Create profile**. Each installation supports up to three profiles. Use **Settings → Log out** to pick another profile with one click.
2. Select **＋ Plant** and choose from 50 illustrated entries, or select **Other** for a plant of your own. Add the date it came home.
3. Record the last watering in the plant card. The calendar shows previous waterings and the next check. Add notes as the plant grows.
4. Open **Swipe** to work through today’s plants. Swipe right to record a watering or left to skip it.

<p align="center">
  <img src="docs/screenshots/profiles.png" alt="Choose Anna or Max, or add another profile" width="38%">
  <img src="docs/screenshots/plants.png" alt="Add a plant from the illustrated catalog" width="52%">
</p>

Each profile has its own collection, calendar, notes and settings. **Anyone who can reach the app can open any profile without a password.** Keep shared installations on a trusted network.

### Optional AI assistance

Choose OpenRouter, OpenAI or GigaChat in **Settings** and enter your API key. Ask about a plant’s care, or use a Latin name to fill in care details for **Other**. The server stores the key and sends your questions and relevant plant details to the selected provider. The calendar and watering estimates work offline.

<p align="center">
  <img src="docs/screenshots/swipes.png" alt="Check soil moisture and choose Skip or Watered" width="40%">
  <img src="docs/screenshots/settings-llm.png" alt="Language, time zone, weather and AI settings" width="40%">
</p>

## Installation

Download the package for your system from [GitHub Releases](https://github.com/Duneholy/planty/releases/latest). Each package includes its own runtime.

- **macOS · Apple silicon and Intel** — Open the universal DMG and run **Install Planty.command**. Choose **Open** if prompted. The installer copies Planty to Applications, clears the download quarantine flag and opens the app.
- **Windows · x64** — Extract the Windows ZIP, open the Planty folder and double-click **Planty.bat**.
- **Linux · x64 or ARM64** — Extract the matching `.tar.gz` archive. Open the Planty folder in a terminal and run `./Planty.sh`. Choose ARM64 for 64-bit Raspberry Pi OS.

On Windows and Linux, the launcher opens the app in your browser. If needed, visit [127.0.0.1:3000](http://127.0.0.1:3000). Close the launcher or press Ctrl+C to stop the server.

### Run from source

With Node.js 18 or later and npm installed, run these commands from the repository root.

```sh
npm ci
npm start
```

The server listens on `127.0.0.1:3000` by default. To share Planty over Tailscale, set `HOST` to the server’s Tailscale address before starting it. Use `PORT` to change the port and `PLANT_DATA_DIR` to select a data folder.

### Updating and backups

Quit Planty and back up the entire `data/` folder before updating. For Windows and Linux, copy it into the new Planty folder before launching. The macOS app keeps its data under `~/Library/Application Support/Planty/data/`. Existing accounts become profiles with their plants, watering history, notes and settings.

[MIT](LICENSE) © Yury Mikhno, 2026
