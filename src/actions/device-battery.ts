import streamDeck, { action, type KeyDownEvent, SingletonAction, type WillAppearEvent } from "@elgato/streamdeck";

import { getBluetoothDevices } from "../bluetooth";

/**
 * Settings saved for each key. Stream Deck stores these for us.
 */
type BatterySettings = {
	deviceId?: string;
};

/**
 * Shows the battery level of a Bluetooth device. For now it just says hello.
 */
@action({ UUID: "com.vpaone59.bluetooth-battery.device" })
export class DeviceBattery extends SingletonAction<BatterySettings> {
	override async onWillAppear(ev: WillAppearEvent<BatterySettings>): Promise<void> {
		if (ev.action.isKey()) {
			await ev.action.setTitle("Hello");
		}
	}

	override async onKeyDown(ev: KeyDownEvent<BatterySettings>): Promise<void> {
		try {
			const devices = await getBluetoothDevices(true);
			streamDeck.logger.info(`Found ${devices.length} Bluetooth devices`, devices);
			await ev.action.showOk();
		} catch (e) {
			streamDeck.logger.error("Failed to read Bluetooth devices", e);
			await ev.action.showAlert();
		}
	}
}
