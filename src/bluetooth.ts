import { execFile } from "node:child_process";

/**
 * A Bluetooth device that Windows reports a battery level for.
 */
export type BluetoothDevice = {
	/** The device's Bluetooth MAC address. */
	id: string;
	/** Friendly name, e.g. "Bose QC 2 HP". */
	name: string;
	/** Battery percentage, 0-100. */
	battery: number;
};

/**
 * Windows stores the battery level shown in Settings as the PnP device property
 * DEVPKEY_Bluetooth_Battery = {104EA319-6EE2-4701-BD47-8DDBF425BBE5} 2.
 * Devices with vendor-specific battery reporting (some Logitech/Razer/AirPods) won't appear.
 */
const PS_SCRIPT = `
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$ErrorActionPreference = 'SilentlyContinue'
$ProgressPreference = 'SilentlyContinue'
$key = '{104EA319-6EE2-4701-BD47-8DDBF425BBE5} 2'
$names = @{}
Get-PnpDevice -PresentOnly | Where-Object { $_.InstanceId -like 'BTH*' } | ForEach-Object { $names[$_.InstanceId] = $_.FriendlyName }
# Query all devices in ONE call: calling Get-PnpDeviceProperty per device takes ~0.5s each (30s+ total).
$out = Get-PnpDeviceProperty -InstanceId @($names.Keys) -KeyName $key |
  Where-Object { $_.Type -ne 'Empty' -and $null -ne $_.Data } |
  ForEach-Object { [pscustomobject]@{ instanceId = $_.InstanceId; name = $names[$_.InstanceId]; battery = [int]$_.Data } }
ConvertTo-Json -InputObject @($out) -Compress
`;

type RawDevice = { instanceId: string; name: string; battery: number };

/** Suffixes Windows appends to classic Bluetooth profile devices. */
const NAME_SUFFIXES = [/\s+Hands-Free( AG)?$/i, /\s+Avrcp Transport$/i, /\s+Stereo$/i];

const CACHE_MS = 10_000;
let cache: { at: number; devices: BluetoothDevice[] } | undefined;
let inFlight: Promise<BluetoothDevice[]> | undefined;

/**
 * Returns all Bluetooth devices that currently have a battery level. Results are cached for a few
 * seconds, and concurrent callers share a single PowerShell run (it takes ~2 seconds).
 */
export function getBluetoothDevices(force = false): Promise<BluetoothDevice[]> {
	if (!force && cache && Date.now() - cache.at < CACHE_MS) {
		return Promise.resolve(cache.devices);
	}

	inFlight ??= queryDevices()
		.then((devices) => {
			cache = { at: Date.now(), devices };
			return devices;
		})
		.finally(() => (inFlight = undefined));

	return inFlight;
}

function queryDevices(): Promise<BluetoothDevice[]> {
	if (process.platform !== "win32") {
		return Promise.reject(new Error("Bluetooth battery lookup is only implemented for Windows."));
	}

	// -EncodedCommand takes UTF-16LE base64, which sidesteps all command-line quoting issues.
	const encoded = Buffer.from(PS_SCRIPT, "utf16le").toString("base64");

	return new Promise((resolve, reject) => {
		execFile(
			"powershell.exe",
			["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", encoded],
			{ windowsHide: true, timeout: 30_000, encoding: "utf8" },
			(err, stdout) => {
				if (err) return reject(err);
				try {
					const raw = JSON.parse(stdout.trim() || "[]") as RawDevice[];
					resolve(normalize(raw));
				} catch (e) {
					reject(e);
				}
			},
		);
	});
}

/** De-duplicates devices (one physical device can appear under several entries) and cleans up names. */
function normalize(raw: RawDevice[]): BluetoothDevice[] {
	const byId = new Map<string, BluetoothDevice>();

	for (const r of raw) {
		const id = macFromInstanceId(r.instanceId) ?? r.instanceId;
		const name = NAME_SUFFIXES.reduce((n, re) => n.replace(re, ""), r.name ?? "Unknown device").trim();
		if (!byId.has(id)) {
			byId.set(id, { id, name, battery: Math.max(0, Math.min(100, r.battery)) });
		}
	}

	return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Extracts the MAC address from a device instance ID, e.g.
 *   BTHLE\DEV_3CFA06431564\9&5A63BA9&0&3CFA06431564           -> 3CFA06431564
 *   BTHENUM\{...}\9&2A8BBC48&0&68F21FD8A344_C00000000         -> 68F21FD8A344
 */
function macFromInstanceId(instanceId: string): string | undefined {
	const last = instanceId.split("\\").pop() ?? "";
	return /&([0-9A-F]{12})(?:_|$)/i.exec(last)?.[1]?.toUpperCase();
}
