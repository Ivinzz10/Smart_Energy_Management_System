import pandas as pd
def get_last_hourly_energy(live_data, hours=24):
    records = []

    for device in live_data.values():
        for ts, reading in device.get("readings", {}).items():
            energy = reading.get("energy_Wh")
            if energy is not None:
                records.append((ts, energy))

    if not records:
        print("DEBUG: No energy records found")
        return []

    df = pd.DataFrame(records, columns=["timestamp", "energy_Wh"])
    df["timestamp"] = pd.to_datetime(df["timestamp"])
    df = df.sort_values("timestamp")

    # 🔥 HOURLY AGGREGATION
    hourly = (
        df.set_index("timestamp")
          .resample("H")
          .sum()
          .dropna()
    )

    return hourly["energy_Wh"].tail(hours).tolist()

