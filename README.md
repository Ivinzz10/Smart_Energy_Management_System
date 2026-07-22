# ⚡ Smart Energy Management System

An AI-powered IoT-based Smart Home Energy Management System that monitors real-time electricity consumption, predicts future energy usage, estimates electricity bills, detects appliance faults, and provides energy optimization recommendations.

The system combines **ESP32-based IoT hardware**, **Firebase**, **Machine Learning (LSTM)**, and a **React dashboard** to help households reduce electricity consumption and make informed energy decisions.

---

## 📌 Features

- 📊 Real-time appliance-level energy monitoring
- 🤖 LSTM-based energy consumption forecasting
- 💰 Electricity bill prediction
- ⚠️ Fault detection for abnormal appliance behavior
- 💡 Personalized energy-saving recommendations
- 📈 Interactive dashboard with live analytics
- ☁️ Firebase cloud integration
- 🔌 ESP32-based IoT data acquisition

---

## 🏗️ System Architecture

```
Sensors (Current + Voltage)
            │
            ▼
        ESP32 Nodes
            │
      Wi-Fi / MQTT
            │
            ▼
 Firebase Realtime Database
            │
            ▼
 Flask Backend APIs
            │
 ┌──────────┴──────────┐
 │                     │
 ▼                     ▼
LSTM Prediction    Fault Detection
 │                     │
 └──────────┬──────────┘
            ▼
 Energy Optimization
            │
            ▼
     React Dashboard
```

---

# 🚀 Technologies Used

## Frontend

- React
- HTML
- CSS
- JavaScript

## Backend

- Python
- Flask
- Flask-CORS

## Machine Learning

- TensorFlow
- Keras
- Scikit-learn
- NumPy
- Pandas

## IoT

- ESP32
- SCT-013 Current Sensor
- ZMPT101B Voltage Sensor

## Database

- Firebase Realtime Database

## Communication

- REST APIs
- MQTT
- Wi-Fi

---

# 📂 Project Structure

```
Smart_Energy_Management_System
│
├── frontend/                 # React Dashboard
├── backend/                  # Flask APIs
├── ml_model/                 # LSTM model
├── preprocessing/            # Data cleaning
├── prediction/               # Forecasting module
├── optimization/             # Energy optimization
├── fault_detection/          # Fault detection logic
├── firebase/                 # Firebase integration
├── esp32/                    # ESP32 firmware
├── datasets/
├── models/
└── README.md
```

---

# ⚙️ Working

### 1. Data Collection

Current and voltage sensors continuously measure electrical parameters of household appliances.

The ESP32 sends these readings to Firebase in real time.

---

### 2. Data Preprocessing

Collected data is cleaned by:

- Removing noise
- Timestamp correction
- OFF-state detection
- Energy validation
- Feature engineering

---

### 3. Energy Prediction

Historical energy consumption data is used to train an LSTM model.

The trained model predicts future household energy consumption.

---

### 4. Bill Prediction

Predicted energy consumption is multiplied by tariff rates to estimate the future electricity bill.

---

### 5. Fault Detection

The backend continuously analyzes incoming sensor data to detect:

- Overcurrent
- Abnormal appliance behavior
- Power inconsistencies
- Energy leakage

---

### 6. Energy Optimization

Based on:

- Predicted consumption
- Appliance usage patterns
- Electricity tariff

the system recommends energy-saving strategies for reducing electricity costs.

---

# 📊 Dashboard Features

- Live voltage monitoring
- Live current monitoring
- Power consumption graphs
- Appliance-wise statistics
- Daily energy usage
- Monthly energy usage
- Predicted electricity bill
- Energy forecasting
- Fault alerts
- Optimization recommendations

---

# 📈 Machine Learning Model

The forecasting engine uses a Long Short-Term Memory (LSTM) Neural Network.

### Input

- Historical energy consumption
- Time-series features
- Power usage

### Output

- Future energy consumption
- Estimated electricity bill

---

# 🔧 Hardware Components

- ESP32 Development Board
- SCT-013 Current Sensor
- ZMPT101B Voltage Sensor
- Relay Module
- Breadboard
- Jumper Wires
- Household Appliances

---

# 🛠️ Installation

## Clone Repository

```bash
git clone https://github.com/Ivinzz10/Smart_Energy_Management_System.git
```

## Backend

```bash
cd backend

pip install -r requirements.txt

python app.py
```

## Frontend

```bash
cd frontend

npm install

npm run dev
```

---

# 📸 Screenshots

Add screenshots here.

Example:

```
screenshots/

dashboard.png

prediction.png

optimization.png

bill_prediction.png
```

---

# 📊 Future Improvements

- Mobile application
- Smart scheduling using Reinforcement Learning
- Solar energy integration
- Smart battery management
- Voice assistant integration
- Multi-home support
- Edge AI inference on ESP32
- Smart plug integration

---

# 🎯 Applications

- Smart Homes
- Residential Energy Monitoring
- Smart Buildings
- Home Automation
- Energy Cost Optimization
- Sustainable Energy Management

---

# 👨‍💻 Authors

- Ivin Sunny
- Abhinav M
- Adith R Nambiar
- Adwaith K

Department of Computer Science and Engineering

Vimal Jyothi Engineering College

---

# 📚 Publication

This project was accepted for presentation at the

**International Conference on Cognitive Informatics Engineering and Technology (ICCET 2026).**

---

# 📄 Project Report

The complete project report describing the architecture, implementation, machine learning methodology, and evaluation is included in this repository.

---

# ⭐ Support

If you found this project useful, consider giving it a ⭐ on GitHub.
