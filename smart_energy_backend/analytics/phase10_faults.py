def run_phase10_faults(device_data):
    """
    device_data: dict from Firebase (devices node)
    returns: dict with appliance health status
    """

    result = {}

    # ---------------- FAN ----------------
    fan_readings = device_data.get("fan_device_2", {}).get("readings", {})
    fan_currents = [
        v.get("current_avg_A", 0)
        for v in fan_readings.values()
        if isinstance(v, dict)
    ]

    result["fan"] = "Healthy"
    if fan_currents and max(fan_currents) > 0.6:
        result["fan"] = "Overcurrent Warning"

    # ---------------- FRIDGE ----------------
    fridge_readings = device_data.get("fridge_device_1", {}).get("readings", {})
    fridge_currents = [
        v.get("current_avg_A", 0)
        for v in fridge_readings.values()
        if isinstance(v, dict)
    ]

    result["fridge"] = "Healthy"
    if fridge_currents:
        high_load_samples = sum(1 for i in fridge_currents if i > 0.8)
        if high_load_samples > 10:
            result["fridge"] = "Efficiency Warning"

    # ---------------- IRON ----------------
    iron_readings = device_data.get("iron_device_3", {}).get("readings", {})
    iron_currents = [
        v.get("current_avg_A", 0)
        for v in iron_readings.values()
        if isinstance(v, dict)
    ]

    result["iron"] = "Normal"
    if any(0.1 < i < 0.2 for i in iron_currents):
        result["iron"] = "Leakage Suspected"

    return result
