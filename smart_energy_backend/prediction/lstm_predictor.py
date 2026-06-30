import numpy as np
import pandas as pd

LOOKBACK = 24  # last 24 hours as input

def predict_next_30_days(model, scaler, last_hourly_energy):
    """
    Predicts NEXT 30 DAYS (720 hours) of hourly energy (Wh)
    using recursive LSTM forecasting with batch optimization.
    """

    PRED_HOURS = 24 * 30  # 30 days for full month
    BATCH_SIZE = 32  # Process multiple predictions at once

    history = list(last_hourly_energy)
    predictions = []

    # Batch predict in chunks to reduce overhead
    for batch_start in range(0, PRED_HOURS, BATCH_SIZE):
        batch_end = min(batch_start + BATCH_SIZE, PRED_HOURS)
        batch_size = batch_end - batch_start

        # Prepare batch of inputs
        batch_inputs = []
        for i in range(batch_size):
            X = np.array(history[-LOOKBACK:]).reshape(1, LOOKBACK, 1)
            X_scaled = scaler.transform(X.reshape(-1, 1)).reshape(X.shape)
            batch_inputs.append(X_scaled[0])

        batch_inputs = np.array(batch_inputs)
        
        # Batch predict
        pred_scaled = model.predict(batch_inputs, verbose=0)
        pred_wh_batch = scaler.inverse_transform(pred_scaled.reshape(-1, 1)).flatten()

        # Add to predictions and history
        for pred_wh in pred_wh_batch:
            pred_wh = max(pred_wh, 0)  # safety clamp
            predictions.append(pred_wh)
            history.append(pred_wh)

    timestamps = pd.date_range(
        start=pd.Timestamp.now().floor("H"),
        periods=PRED_HOURS,
        freq="H"
    )

    return pd.DataFrame(
        {"predicted_energy_Wh": predictions},
        index=timestamps
    )

