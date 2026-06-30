import firebase_admin
from firebase_admin import credentials, db
from datetime import datetime, timedelta, timezone

# Initialize Firebase app (only once)
cred = credentials.Certificate("serviceAccountKey.json")

firebase_admin.initialize_app(cred, {
    "databaseURL": "https://energy-optimizer-ec9f2-default-rtdb.asia-southeast1.firebasedatabase.app/"
})
# 🔧 Calibration constants
FRIDGE_USED_CALIB = 19
FRIDGE_TRUE_CALIB = 27   # Matches preprocessing (Phase 4)
FRIDGE_CORRECTION_FACTOR = FRIDGE_USED_CALIB / FRIDGE_TRUE_CALIB
LIVE_DATA_DAYS = 30

# Firebase timestamp keys in this project are parsed as +0530 in app.py.
FIREBASE_KEY_TZ = timezone(timedelta(hours=5, minutes=30))


def _build_cutoff_keys(days):
    cutoff_dt = datetime.now(FIREBASE_KEY_TZ) - timedelta(days=days)
    key_no_colon = cutoff_dt.strftime("%Y-%m-%dT%H:%M:%S%z")
    key_with_colon = f"{key_no_colon[:-2]}:{key_no_colon[-2:]}"
    return [key_no_colon, key_with_colon]


def _fetch_recent_readings(device_ref, cutoff_keys):
    for cutoff_key in cutoff_keys:
        readings = device_ref.child("readings").order_by_key().start_at(cutoff_key).get()
        if readings:
            return readings
    return {}


def get_live_data():
    """
    Fetch only the last 30 days of readings from Firebase and apply
    calibration correction for fridge readings (current, power, energy).
    """
    devices_ref = db.reference("devices")
    device_keys = devices_ref.get(shallow=True)

    if not device_keys:
        return {}

    cutoff_keys = _build_cutoff_keys(LIVE_DATA_DAYS)
    data = {}

    for device_name in device_keys.keys():
        device_ref = devices_ref.child(device_name)
        readings = _fetch_recent_readings(device_ref, cutoff_keys)
        data[device_name] = {"readings": readings or {}}

    if not data:
        return data

    # 🔧 Apply calibration correction ONLY to fridge
    for device_name, device in data.items():
        if "fridge" in device_name.lower():
            readings = device.get("readings", {})
            for ts, reading in readings.items():

                if "current_avg_A" in reading:
                    reading["current_avg_A"] *= FRIDGE_CORRECTION_FACTOR

                if "power_W" in reading:
                    reading["power_W"] *= FRIDGE_CORRECTION_FACTOR

                if "energy_Wh" in reading:
                    reading["energy_Wh"] *= FRIDGE_CORRECTION_FACTOR

    return data



