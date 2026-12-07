import { getBluetoothDevices } from "../src/bluetooth.ts";

const devices = await getBluetoothDevices();
console.table(devices);
