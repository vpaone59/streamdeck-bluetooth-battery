import streamDeck from "@elgato/streamdeck";

import { DeviceBattery } from "./actions/device-battery";

// We can enable "trace" logging so that all messages between the Stream Deck, and the plugin are recorded. When storing sensitive information
streamDeck.logger.setLevel("trace");

// Register the device battery action.
streamDeck.actions.registerAction(new DeviceBattery());

// Finally, connect to the Stream Deck.
streamDeck.connect();
