# Bluetooth Battery for Stream Deck

A Stream Deck plugin that shows the battery percentage of a chosen Bluetooth device on a key.

> Status: early development. This repo currently contains Elgato's starter template (a "Counter" action).

## Requirements

- Stream Deck 7.1 or newer
- Node.js 20+ (for building)

## Getting started

```powershell
npm install
npm run build
npx streamdeck link com.vpaone59.bluetooth-battery.sdPlugin
```

Then fully restart the Stream Deck app once so it picks up the plugin. While you develop, `npm run watch` rebuilds
and restarts the plugin every time you save.

## Resources

- [Stream Deck SDK docs](https://docs.elgato.com/streamdeck/sdk/introduction/getting-started)
- [Stream Deck CLI docs](https://docs.elgato.com/streamdeck/cli/intro)
- [Property inspector components (sdpi-components)](https://sdpi-components.dev/docs/components)
