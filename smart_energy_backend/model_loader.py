from tensorflow.keras.models import load_model
import joblib
import os

MODEL_PATH = os.path.join("models", "monthly_energy_lstm1.keras")
SCALER_PATH = os.path.join("models", "energy_scaler1.pkl")

_model = None
_scaler = None

def load_lstm_model():
    global _model
    if _model is None:
        _model = load_model(MODEL_PATH, compile=False)
    return _model

def load_scaler():
    global _scaler
    if _scaler is None:
        _scaler = joblib.load(SCALER_PATH)
    return _scaler
