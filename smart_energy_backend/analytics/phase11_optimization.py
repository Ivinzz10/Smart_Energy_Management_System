def run_phase11_optimization(device_data):
    iron_readings = device_data.get("iron_device_3", {}).get("readings", {})

    total_energy_Wh = 0.0

    for v in iron_readings.values():
        if isinstance(v, dict):
            energy = v.get("energy_Wh")
            if isinstance(energy, (int, float)):
                total_energy_Wh += energy

    # Tariff assumptions
    BASE_RATE = 8.1
    PEAK_PENALTY = 0.25

    estimated_savings = (total_energy_Wh / 1000) * BASE_RATE * PEAK_PENALTY

    return {
        "appliance": "Iron",
        "recommendation": "Shift iron usage to off-peak hours (10 PM – 6 AM)",
        "estimated_savings_rs": round(estimated_savings, 2),
    }

