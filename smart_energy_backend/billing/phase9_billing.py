BASE_SLAB_RATE = 7.10  # ₹/kWh

def get_tod_multiplier(hour):
    if 6 <= hour < 18:
        return 0.90
    elif 18 <= hour < 22:
        return 1.25
    else:
        return 1.00

def calculate_window_bill(pred_df):
    """
    Calculates energy and electricity cost for the FULL prediction window
    (not daily, not monthly — exactly the duration of pred_df)

    pred_df must contain:
      - datetime index (hourly)
      - predicted_energy_Wh column
    """

    # Convert Wh → kWh
    pred_df["energy_kWh"] = pred_df["predicted_energy_Wh"] / 1000.0

    # Time-of-day billing
    pred_df["hour"] = pred_df.index.hour
    pred_df["tod_multiplier"] = pred_df["hour"].apply(get_tod_multiplier)

    # Effective tariff
    pred_df["effective_rate"] = BASE_SLAB_RATE * pred_df["tod_multiplier"]

    # Hourly cost
    pred_df["hourly_cost"] = pred_df["energy_kWh"] * pred_df["effective_rate"]

    # TOTAL for the prediction window
    window_energy_kwh = pred_df["energy_kWh"].sum()
    window_bill_rs = pred_df["hourly_cost"].sum()

    return float(window_energy_kwh), float(window_bill_rs)

