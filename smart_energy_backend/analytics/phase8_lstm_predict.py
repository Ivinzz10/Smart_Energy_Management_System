import numpy as np

LOOKBACK = 12

def predict_monthly_energy(model, scaler, last_hourly_energy, debug=False):
    input_seq = np.array(last_hourly_energy[-12:]).reshape(-1, 1)
    input_scaled = scaler.transform(input_seq)
    X = input_scaled.reshape(1, 12, 1)

    pred_scaled = model.predict(X, verbose=0)
    pred_hourly_wh = scaler.inverse_transform(pred_scaled)[0][0]

    daily_wh = pred_hourly_wh * 24
    monthly_kwh = (daily_wh * 30) / 1000

    if debug:
        return monthly_kwh, pred_hourly_wh

    return monthly_kwh



