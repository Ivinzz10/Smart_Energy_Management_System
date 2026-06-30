const BASE_URL = "http://127.0.0.1:5000/api/live";

export async function fetchLiveStatus() {
  const res = await fetch(`${BASE_URL}/status`, {
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch live status");
  }

  return res.json();
}

export async function fetchOptimization() {
  const res = await fetch(`${BASE_URL}/optimization`, {
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch optimization data");
  }

  return res.json();
}

export async function fetchRawLiveData() {
  const res = await fetch(`${BASE_URL}/raw`, {
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch raw live data");
  }

  return res.json();
}

export async function fetchEnergyTimeseries() {
  const res = await fetch("http://127.0.0.1:5000/api/energy/timeseries", {
    cache: "no-store",
    headers: {
      "Accept": "application/json",
    }
  })

  if (!res.ok) {
    throw new Error(`Failed to fetch energy timeseries: ${res.status}`)
  }

  return res.json()
}

export async function fetchMonthlyPrediction() {
  const res = await fetch("http://127.0.0.1:5000/api/predict/monthly", {
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch monthly prediction");
  }

  return res.json();
}
