import { action, type KeyDownEvent, SingletonAction, type WillAppearEvent } from "@elgato/streamdeck";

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
		await ev.action.showOk();
	}
}
