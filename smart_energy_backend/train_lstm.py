import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import joblib
from sklearn.preprocessing import MinMaxScaler
from sklearn.metrics import mean_absolute_error, mean_squared_error

from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import LSTM, Dense, Input, Dropout
from tensorflow.keras.callbacks import EarlyStopping

# =========================
# CONFIG
# =========================
DATA_PATH = "data/total_home_hourly_new.csv"
MODEL_PATH = "models/monthly_energy_lstm1.keras"
SCALER_PATH = "models/energy_scaler1.pkl"

LOOKBACK = 24
SPLIT_RATIO = 0.8

START_DATE = "2025-11-16"
END_DATE   = "2025-12-12"

# =========================
# LOAD DATA
# =========================
df = pd.read_csv(
    DATA_PATH,
    parse_dates=["timestamp"],
    index_col="timestamp"
)

df = df.loc[START_DATE:END_DATE]

print("Filtered dataset shape:", df.shape)
print("Date range:", df.index.min(), "→", df.index.max())

energy = df["total_energy_Wh"]

# =========================
# TRAIN / TEST SPLIT
# =========================
split_idx = int(len(energy) * SPLIT_RATIO)

train = energy.iloc[:split_idx]
test  = energy.iloc[split_idx:]

print("Train samples:", len(train))
print("Test samples :", len(test))

# =========================
# NAIVE BASELINE
# =========================
y_pred_naive = test.shift(1).dropna()
y_test_naive = test.loc[y_pred_naive.index]

mae_naive = mean_absolute_error(y_test_naive, y_pred_naive)
rmse_naive = np.sqrt(mean_squared_error(y_test_naive, y_pred_naive))

print("\nTOTAL HOME (FILTERED) – Naive Forecast")
print("MAE :", mae_naive)
print("RMSE:", rmse_naive)

# =========================
# SCALING
# =========================
values = energy.values.reshape(-1, 1)

train_data = values[:split_idx]
test_data  = values[split_idx:]

scaler = MinMaxScaler()
train_scaled = scaler.fit_transform(train_data)
test_scaled  = scaler.transform(test_data)

# SAVE SCALER (IMPORTANT)
joblib.dump(scaler, SCALER_PATH)
print("Scaler saved to:", SCALER_PATH)

# =========================
# SEQUENCE CREATION
# =========================
def create_sequences(data, lookback):
    X, y = [], []
    for i in range(lookback, len(data)):
        X.append(data[i - lookback:i, 0])
        y.append(data[i, 0])
    return np.array(X), np.array(y)

X_train, y_train = create_sequences(train_scaled, LOOKBACK)
X_test,  y_test  = create_sequences(test_scaled, LOOKBACK)

X_train = X_train.reshape((X_train.shape[0], LOOKBACK, 1))
X_test  = X_test.reshape((X_test.shape[0], LOOKBACK, 1))

print("LSTM Train shape:", X_train.shape)
print("LSTM Test shape :", X_test.shape)

# =========================
# MODEL
# =========================
model = Sequential([
    Input(shape=(LOOKBACK, 1)),
    LSTM(32),
    Dropout(0.2),
    Dense(1)
])

model.compile(
    optimizer="adam",
    loss="mae"
)

model.summary()

# =========================
# TRAINING
# =========================
early_stop = EarlyStopping(
    monitor="val_loss",
    patience=5,
    restore_best_weights=True
)

history = model.fit(
    X_train, y_train,
    epochs=30,
    batch_size=16,
    validation_split=0.1,
    callbacks=[early_stop],
    verbose=1
)

# =========================
# EVALUATION
# =========================
y_pred_scaled = model.predict(X_test)

y_pred = scaler.inverse_transform(y_pred_scaled)
y_true = scaler.inverse_transform(y_test.reshape(-1, 1))

mae_lstm = mean_absolute_error(y_true, y_pred)
rmse_lstm = np.sqrt(mean_squared_error(y_true, y_pred))

print("\nTOTAL HOME (FILTERED) – LSTM Forecast")
print("MAE :", mae_lstm)
print("RMSE:", rmse_lstm)

# =========================
# PLOT
# =========================
plt.figure(figsize=(12, 5))
plt.plot(y_true[:100], label="Actual")
plt.plot(y_pred[:100], label="Predicted")
plt.title("Total Home Energy Forecast (Filtered Period)")
plt.xlabel("Hours")
plt.ylabel("Energy (Wh)")
plt.legend()
plt.grid(True)
plt.tight_layout()
plt.show()

# =========================
# SAVE MODEL
# =========================
model.save(MODEL_PATH)
print("Model saved to:", MODEL_PATH)
