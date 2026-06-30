"use client";

import type React from "react"

import { useCallback, useMemo, useState, useEffect } from "react"
import { FanIcon, Snowflake, Activity, Zap, TrendingUp, Calendar } from "lucide-react"
import { Separator } from "@/components/ui/separator"
import { ApplianceCard } from "@/components/energy/appliance-card"
import { AnalyticsSection } from "@/components/energy/analytics"
import { CostPrediction } from "@/components/energy/cost-prediction"
import { fetchLiveStatus, fetchOptimization, fetchEnergyTimeseries, fetchMonthlyPrediction, fetchRawLiveData } from "@/lib/api";

type ApplianceKey = "fan" | "fridge" | "iron"


type Appliance = {
  key: ApplianceKey
  name: string
  baseCurrentA: number
  basePowerW: number
  pf: number
  isOn: boolean
  icon: React.ReactNode
}

type DataPoint = {
  time: string
  fan: number
  fridge: number
  iron: number
  total: number
}

const initialAppliances: Appliance[] = [
  {
    key: "fan",
    name: "Fan",
    baseCurrentA: 0.25,
    basePowerW: 55,
    pf: 0.75,
    isOn: true,
    icon: <FanIcon className="h-4 w-4" aria-hidden="true" />,
  },
  {
    key: "fridge",
    name: "Fridge",
    baseCurrentA: 0.7,
    basePowerW: 110,
    pf: 0.9,
    isOn: true,
    icon: <Snowflake className="h-4 w-4" aria-hidden="true" />,
  },
  {
    key: "iron",
    name: "Iron",
    baseCurrentA: 3.0,
    basePowerW: 700,
    pf: 0.95,
    isOn: false,
    icon: <Zap className="h-4 w-4" aria-hidden="true" />,
  },
]

// Generate 24 hourly points of mock data
function generateMockData(appliances: Appliance[]): DataPoint[] {
  const hours = Array.from({ length: 24 }, (_, i) => i)
  return hours.map((h) => {
    // simple cycles: fridge always on, fan mostly on daytime, iron runs for 2 hours (e.g., 11–12)

    const fanOn = appliances.find((a) => a.key === "fan")?.isOn ?? true
    const fridgeOn = appliances.find((a) => a.key === "fridge")?.isOn ?? true
    const ironOn = h === 11 || h === 12 ? true : (appliances.find((a) => a.key === "iron")?.isOn ?? false)

    const fanW = fanOn ? 45 + (h >= 8 && h <= 20 ? 15 : 0) : 0
    const fridgeW = fridgeOn ? 90 + (h % 3 === 0 ? 30 : 0) : 0
    const ironW = ironOn ? 600 + (h % 2 === 0 ? 80 : 0) : 0

    const total = fanW + fridgeW + ironW
    return {
      time: `${h.toString().padStart(2, "0")}:00`,
      fan: fanW,
      fridge: fridgeW,
      iron: ironW,
      total,
    }
  })
}

export default function Page() {
  const [liveStatus, setLiveStatus] = useState<any>(null)
  const [rawLiveData, setRawLiveData] = useState<any>(null)
  const [optimization, setOptimization] = useState<any>(null)
  const [backendError, setBackendError] = useState<string | null>(null)
  const [prediction, setPrediction] = useState<any>(null)
  const [predictionError, setPredictionError] = useState<string | null>(null)
  const [isLoadingStatus, setIsLoadingStatus] = useState(true)
  const [isLoadingPrediction, setIsLoadingPrediction] = useState(true)
 
  const [appliances, setAppliances] = useState<Appliance[]>(initialAppliances)
  const [logs, setLogs] = useState<string[]>(["System initialized", "Fridge current: 0.7A", "Fan turned ON"])

  const handleToggle = useCallback((key: ApplianceKey, nextOn: boolean) => {
    setAppliances((prev) => prev.map((a) => (a.key === key ? { ...a, isOn: nextOn } : a)))
    setLogs((prev) => [
      `[${new Date().toLocaleTimeString()}] ${key === "fan" ? "Fan" : key === "fridge" ? "Fridge" : "Iron"} turned ${nextOn ? "ON" : "OFF"}`,
      ...prev,
    ])
  }, [])

  const addLog = useCallback((message: string) => {
    setLogs((prev) => [`[${new Date().toLocaleTimeString()}] ${message}`, ...prev])
  }, [])

  const [data, setData] = useState<DataPoint[]>([])
  const [loadingData, setLoadingData] = useState(true)


  // Weighted average PF based on power share; fall back to simple average
  const totalPF = useMemo(() => {
    const powerByKey: Record<ApplianceKey, number> = {
      fan: appliances.find((a) => a.key === "fan")?.isOn ? (data.at(-1)?.fan ?? 0) : 0,
      fridge: appliances.find((a) => a.key === "fridge")?.isOn ? (data.at(-1)?.fridge ?? 0) : 0,
      iron: appliances.find((a) => a.key === "iron")?.isOn ? (data.at(-1)?.iron ?? 0) : 0,
    }
    const total = powerByKey.fan + powerByKey.fridge + powerByKey.iron
    if (!total) return 0.85
    const pfMap: Record<ApplianceKey, number> = {
      fan: appliances.find((a) => a.key === "fan")?.pf ?? 0.8,
      fridge: appliances.find((a) => a.key === "fridge")?.pf ?? 0.9,
      iron: appliances.find((a) => a.key === "iron")?.pf ?? 0.95,
    }
    return (powerByKey.fan * pfMap.fan + powerByKey.fridge * pfMap.fridge + powerByKey.iron * pfMap.iron) / total
  }, [appliances, data])

  // Daily totals (assume each data point is one hour)
  const dailyKwh = useMemo(() => {
    const wattHours = data.reduce((sum, d) => sum + d.total, 0) // W per hour summed across 24 hours
    return +(wattHours / 1000).toFixed(2)
  }, [data])

  const costPerKwh = 6 // ₹
  const estimatedCost = useMemo(() => +(dailyKwh * costPerKwh).toFixed(2), [dailyKwh])

  const predictedNextHourKwh = useMemo(() => {
    const last = data.slice(-3)
    if (!last.length) return 0.4
    const avgW = last.reduce((s, d) => s + d.total, 0) / last.length
    return +(avgW / 1000).toFixed(2)
  }, [data])

  const totalsByDevice = useMemo(() => {
    const sum = (k: "fan" | "fridge" | "iron") =>
      data.reduce((acc, d) => acc + d[k], 0) / 1000

    return {
      fan: +sum("fan").toFixed(2),
      fridge: +sum("fridge").toFixed(2),
      iron: +sum("iron").toFixed(2),
}
  }, [data])
useEffect(() => {
  async function loadLiveStatus() {
    setIsLoadingStatus(true)

    const [statusRes, optRes, rawRes] = await Promise.allSettled([
      fetchLiveStatus(),
      fetchOptimization(),
      fetchRawLiveData(),
    ])

    let errorMsg: string | null = null

    if (statusRes.status === "fulfilled") {
      setLiveStatus(statusRes.value)
    } else {
      console.error("Live status fetch error:", statusRes.reason)
      errorMsg = (statusRes.reason as Error)?.message ?? "Failed to load status"
    }

    if (optRes.status === "fulfilled") {
      setOptimization(optRes.value)
    } else {
      console.error("Optimization fetch error:", optRes.reason)
      errorMsg = errorMsg ?? (optRes.reason as Error)?.message ?? "Failed to load optimization"
    }

    if (rawRes.status === "fulfilled") {
      setRawLiveData(rawRes.value)
    } else {
      console.error("Raw live data fetch error:", rawRes.reason)
      errorMsg = errorMsg ?? (rawRes.reason as Error)?.message ?? "Failed to load raw data"
    }

    setBackendError(errorMsg)
    setIsLoadingStatus(false)
  }

  loadLiveStatus()
  const interval = setInterval(loadLiveStatus, 10000)
  return () => clearInterval(interval)
}, [])

useEffect(() => {
  async function loadTimeseries() {
    try {
      console.log("Fetching energy timeseries...")
      const timeseries = await fetchEnergyTimeseries()
      console.log("Timeseries data:", timeseries)

      // VERY IMPORTANT: limit data size
      const trimmed = Array.isArray(timeseries) ? timeseries.slice(-24) : []

      setData(trimmed)
      setLoadingData(false)
    } catch (err) {
      console.error("Timeseries fetch failed:", err)
      setLoadingData(false)
      addLog(`Error loading timeseries: ${err instanceof Error ? err.message : "Unknown error"}`)
    }
  }

  loadTimeseries()
  const interval = setInterval(loadTimeseries, 30000)
  return () => clearInterval(interval)
}, [addLog])

// Monthly prediction (30-day forecast)
useEffect(() => {
  async function loadPrediction() {
    setIsLoadingPrediction(true)
    try {
      const res = await fetchMonthlyPrediction()
      setPrediction(res)
      setPredictionError(null)
    } catch (err: any) {
      setPredictionError(err.message)
      // KEEP old prediction visible if fetch fails
    } finally {
      setIsLoadingPrediction(false)
    }
  }

  loadPrediction()
  const interval = setInterval(loadPrediction, 60000)
  return () => clearInterval(interval)
}, [])



  return (
    <main className="min-h-dvh px-4 py-6 md:px-6 lg:px-8">
      <header className="mb-6 md:mb-8">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" aria-hidden="true" />
          <h1 className="text-balance text-2xl font-semibold tracking-tight md:text-3xl">
            Smart Home Energy Optimization Dashboard
          </h1>
        </div>
        <p className="text-muted-foreground mt-1 text-sm">Powered by IoT and Machine Learning.</p>
      </header>

      {/* Overview Cards */}
      <section aria-labelledby="overview-title" className="mb-6 md:mb-8">
        <h2 id="overview-title" className="sr-only">
          Overview
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {appliances.map((a) => {
            // Get real live data from backend
            let displayCurrent = 0
            let displayPower = 0
            let displayPF = a.pf

            if (rawLiveData) {
              // Map device keys to Firebase device names
              const deviceMap: Record<string, string> = {
                fan: "fan_device_2",
                fridge: "fridge_device_1",
                iron: "iron_device_3"
              }
              const deviceName = deviceMap[a.key]
              const deviceData = rawLiveData[deviceName]

              if (deviceData?.readings) {
                // Get the most recent reading
                const timestamps = Object.keys(deviceData.readings).sort().reverse()
                const latestTimestamp = timestamps[0]
                
                if (latestTimestamp) {
                  const latestReading = deviceData.readings[latestTimestamp]
                  displayCurrent = latestReading?.current_avg_A || 0
                  displayPower = latestReading?.power_W || 0
                  // Calculate PF from power factor if available, otherwise use default
                  if (latestReading?.power_factor) {
                    displayPF = latestReading.power_factor
                  }
                }
              }
            }

            return (
              <ApplianceCard
                key={a.key}
                name={a.name}
                icon={a.icon}
                currentA={displayCurrent}
                powerW={displayPower}
                pf={displayPF}
                isOn={a.isOn}
                onToggle={(next) => handleToggle(a.key, next)}
              />
            )
          })}
        </div>
      </section>

      <Separator className="my-6" />

      {/* Analytics */}
      <section aria-labelledby="analytics-title" className="mb-6 md:mb-8">
  <h2 id="analytics-title" className="sr-only">Analytics</h2>

  {loadingData ? (
    <p className="text-sm text-muted-foreground">
      Loading energy consumption data…
    </p>
  ) : (
    <AnalyticsSection data={data} totalPF={totalPF} />
  )}
</section>

      {/* 30-Day Energy Forecast */}
      <section aria-labelledby="forecast-title" className="mb-6 md:mb-8">
        <div className="flex items-center justify-between mb-3">
          <h2 id="forecast-title" className="text-xl font-semibold">30-Day Energy Forecast</h2>
          {predictionError && <span className="text-sm text-red-500">{predictionError}</span>}
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-border/50 bg-card p-4">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Predicted Energy</span>
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="text-2xl font-bold mt-2">
              {prediction?.predicted_monthly_energy_kwh?.toFixed(2) ?? "--"} kWh
            </div>
            <p className="text-xs text-muted-foreground mt-1">Next 30 days</p>
          </div>

          <div className="rounded-lg border border-border/50 bg-card p-4">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Estimated Bill</span>
              <Calendar className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="text-2xl font-bold mt-2">
              ₹{prediction?.predicted_monthly_bill_rs?.toFixed(2) ?? "--"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">TOD-adjusted rate</p>
          </div>

          <div className="rounded-lg border border-border/50 bg-card p-4">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Model Info</span>
              <Activity className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="text-sm font-semibold mt-2">LSTM</div>
            <p className="text-xs text-muted-foreground mt-1">
              {prediction?.calibration_note ?? "Calibration pending"}
            </p>
          </div>
        </div>
      </section>



      {/* Cost & Prediction */}
      <section aria-labelledby="cost-title" className="mb-6 md:mb-8">
        <h2 id="cost-title" className="sr-only">
          Cost and Prediction
        </h2>
        <CostPrediction
          totalDailyKwh={dailyKwh}
          estimatedCost={estimatedCost}
          predictedNextHourKwh={predictedNextHourKwh}
          perDeviceKwh={totalsByDevice}
        />
      </section>

      {/* Live Status Panel */}
<section aria-labelledby="live-status-title" className="mb-10 md:mb-12">
  <h2 id="live-status-title" className="sr-only">
    Live Status
  </h2>

  {backendError && (
    <p className="text-red-500 text-sm">{backendError}</p>
  )}

  {liveStatus ? (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <div className="rounded-lg border p-4">
        <h3 className="font-medium">Fan</h3>
        <p
          className={
            liveStatus.fan === "Healthy"
              ? "text-green-600"
              : "text-yellow-600"
          }
        >
          {liveStatus.fan}
        </p>
      </div>

      <div className="rounded-lg border p-4">
        <h3 className="font-medium">Fridge</h3>
        <p className="text-yellow-600">
          {liveStatus.fridge}
        </p>
      </div>

      <div className="rounded-lg border p-4">
        <h3 className="font-medium">Iron</h3>
        <p
          className={
            liveStatus.iron === "Normal"
              ? "text-green-600"
              : "text-red-600"
          }
        >
          {liveStatus.iron}
        </p>
      </div>
    </div>
  ) : (
    <p className="text-sm text-muted-foreground">Loading live status…</p>
  )}
</section>
{/* Optimization Recommendation */}
{optimization && (
  <section className="mb-10 md:mb-12">
    <h2 className="text-lg font-semibold mb-3">
      Energy Optimization Recommendation
    </h2>

    <div className="rounded-xl border border-green-500/40 bg-green-500/5 p-5">
      <p className="text-sm text-muted-foreground">
        Appliance: <span className="font-medium">{optimization.appliance}</span>
      </p>

      <p className="mt-2">
        {optimization.recommendation}
      </p>

      <p className="mt-3 font-semibold text-green-600">
        Estimated Savings: ₹{optimization.estimated_savings_rs}
      </p>
    </div>
  </section>
)}



      <footer className="text-muted-foreground text-xs">
        Developed as part of B.Tech Final Year Project by Group 3.
      </footer>
    </main>
  )
}
