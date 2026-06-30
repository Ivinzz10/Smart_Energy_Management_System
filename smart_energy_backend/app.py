from flask_cors import CORS
from flask import Flask, jsonify
from firebase_listener import get_live_data
from analytics.phase10_faults import run_phase10_faults
from analytics.phase11_optimization import run_phase11_optimization
from datetime import datetime
from billing.phase9_billing import calculate_window_bill
import pandas as pd
from prediction.lstm_predictor import predict_next_30_days
from model_loader import load_lstm_model, load_scaler
from data_utils import get_last_hourly_energy
import time


app = Flask(__name__)
CORS(app)

# Cache Firebase data for 5 seconds to avoid multiple fetches
_firebase_cache = None
_firebase_cache_time = 0
CACHE_DURATION = 5  # seconds

# Cache LSTM prediction for 60 seconds (expensive computation)
_prediction_cache = None
_prediction_cache_time = 0
PREDICTION_CACHE_DURATION = 60  # seconds

def get_cached_live_data():
    global _firebase_cache, _firebase_cache_time
    current_time = time.time()
    
    # Return cached data if it's still fresh
    if _firebase_cache is not None and (current_time - _firebase_cache_time) < CACHE_DURATION:
        return _firebase_cache
    
    # Fetch fresh data and cache it
    _firebase_cache = get_live_data()
    _firebase_cache_time = current_time
    return _firebase_cache

def get_cached_prediction():
    """Cache LSTM prediction results to avoid expensive recomputation"""
    global _prediction_cache, _prediction_cache_time
    current_time = time.time()
    
    # Return cached prediction if still fresh
    if _prediction_cache is not None and (current_time - _prediction_cache_time) < PREDICTION_CACHE_DURATION:
        return _prediction_cache
    
    # Compute new prediction
    model = load_lstm_model()
    scaler = load_scaler()
    live_data = get_live_data()
    last_hourly_energy = get_last_hourly_energy(live_data, hours=24)

    if len(last_hourly_energy) == 0:
        return {"error": "No live energy data available for prediction"}

    # If fewer than 24 hourly points exist, pad with the oldest available value
    # so the model always receives a 24-step lookback window.
    if len(last_hourly_energy) < 24:
        pad_value = last_hourly_energy[0]
        padding = [pad_value] * (24 - len(last_hourly_energy))
        last_hourly_energy = padding + last_hourly_energy

    # Predict next 30 days
    pred_df = predict_next_30_days(model, scaler, last_hourly_energy)
    daily_energy, daily_bill = calculate_window_bill(pred_df)

    monthly_energy = daily_energy
    monthly_bill = daily_bill

    # 🔧 CALIBRATION
    training_hourly_mean = 210.74
    live_hourly_energy = get_last_hourly_energy(live_data, hours=720)
    if live_hourly_energy and len(live_hourly_energy) > 0:
        live_hourly_mean = sum(live_hourly_energy) / len(live_hourly_energy)
        calibration_factor = live_hourly_mean / training_hourly_mean
        monthly_energy_calibrated = monthly_energy * calibration_factor
        monthly_bill_calibrated = monthly_bill * calibration_factor
    else:
        monthly_energy_calibrated = monthly_energy
        monthly_bill_calibrated = monthly_bill
        calibration_factor = 1.0

    result = {
        "model": "LSTM",
        "predicted_monthly_energy_kwh": round(monthly_energy_calibrated, 2),
        "predicted_monthly_bill_rs": round(monthly_bill_calibrated, 2),
        "prediction_basis": "30-day LSTM forecast calibrated to live data patterns",
        "calibration_note": f"Applied {calibration_factor:.2%} adjustment based on current usage vs training data",
        "uncalibrated_values": {
            "energy_kwh": round(monthly_energy, 2),
            "bill_rs": round(monthly_bill, 2)
        }
    }
    
    # Cache the result
    _prediction_cache = result
    _prediction_cache_time = current_time
    return result

@app.route("/")
def home():
    return "Backend is running"

@app.route("/api/live/status")
def live_status():
    data = get_cached_live_data()
    faults = run_phase10_faults(data)
    return jsonify(faults)

@app.route("/api/live/optimization")
def live_optimization():
    data = get_cached_live_data()
    optimization = run_phase11_optimization(data)
    return jsonify(optimization)

@app.route("/api/predict/monthly")
def predict_monthly():
    result = get_cached_prediction()
    
    if "error" in result:
        return jsonify(result), 400
    
    return jsonify(result)




@app.route("/api/live/raw")
def live_raw():
    data = get_cached_live_data()
    return jsonify(data)


@app.route("/api/energy/timeseries")
def energy_timeseries():
    """
    Returns hourly aggregated energy consumption (Wh) for visualization.
    Frontend can directly sum these values to get daily/weekly totals.
    """
    raw_data = get_cached_live_data()

    fan_data = raw_data.get("fan_device_2", {}).get("readings", {})
    fridge_data = raw_data.get("fridge_device_1", {}).get("readings", {})
    iron_data = raw_data.get("iron_device_3", {}).get("readings", {})

    # Collect all timestamps and parse them
    from datetime import datetime
    from collections import defaultdict
    
    # Thresholds to determine if device is actually on
    FAN_OFF_THRESHOLD = 0.1  # Amps
    FRIDGE_OFF_THRESHOLD = 0.1  # Amps
    IRON_OFF_THRESHOLD = 0.2  # Amps
    
    hourly_data = defaultdict(lambda: {"fan": 0, "fridge": 0, "iron": 0})

    # Aggregate fan energy by hour (with threshold filtering)
    for ts, reading in fan_data.items():
        try:
            dt = datetime.fromisoformat(ts.replace("+0530", "+05:30"))
            hour_key = dt.strftime("%Y-%m-%d %H:00")
            
            # Check if fan is actually on
            current = reading.get("current_avg_A", 0)
            if current >= FAN_OFF_THRESHOLD:
                energy = reading.get("energy_Wh", 0)
                hourly_data[hour_key]["fan"] += energy
        except:
            continue

    # Aggregate fridge energy by hour (with threshold filtering)
    for ts, reading in fridge_data.items():
        try:
            dt = datetime.fromisoformat(ts.replace("+0530", "+05:30"))
            hour_key = dt.strftime("%Y-%m-%d %H:00")
            
            # Check if fridge compressor is on
            current = reading.get("current_avg_A", 0)
            if current >= FRIDGE_OFF_THRESHOLD:
                energy = reading.get("energy_Wh", 0)
                hourly_data[hour_key]["fridge"] += energy
        except:
            continue

    # Aggregate iron energy by hour (with threshold filtering)
    for ts, reading in iron_data.items():
        try:
            dt = datetime.fromisoformat(ts.replace("+0530", "+05:30"))
            hour_key = dt.strftime("%Y-%m-%d %H:00")
            
            # Check if iron is actually on
            current = reading.get("current_avg_A", 0)
            if current >= IRON_OFF_THRESHOLD:
                energy = reading.get("energy_Wh", 0)
                hourly_data[hour_key]["iron"] += energy
        except:
            continue

    # Build timeseries response
    timeseries = []
    for hour_key in sorted(hourly_data.keys()):
        data = hourly_data[hour_key]
        total = data["fan"] + data["fridge"] + data["iron"]
        
        timeseries.append({
            "time": hour_key,
            "fan": round(data["fan"], 2),
            "fridge": round(data["fridge"], 2),
            "iron": round(data["iron"], 2),
            "total": round(total, 2)
        })

    # Return last 48 hours of data
    return jsonify(timeseries[-48:])


if __name__ == "__main__":
    app.run(debug=True)
