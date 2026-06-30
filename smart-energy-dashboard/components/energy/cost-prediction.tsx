"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function CostPrediction({
  totalDailyKwh,
  estimatedCost,
  predictedNextHourKwh,
  perDeviceKwh,
}: {
  totalDailyKwh: number
  estimatedCost: number
  predictedNextHourKwh: number
  perDeviceKwh: { fan: number; fridge: number; iron: number }
}) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
      <KpiCard title="Total Daily Usage" value={`${(totalDailyKwh ?? 0).toFixed(2)} kWh`} />
      <KpiCard title="Estimated Daily Cost" value={`₹${(estimatedCost ?? 0).toFixed(2)}`} />
      <KpiCard title="Predicted Next Hour" value={`${(predictedNextHourKwh ?? 0).toFixed(2)} kWh`} />
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Per-Device (kWh)</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-2 pt-0">
          <MiniStat label="Fan" value={`${(perDeviceKwh.fan ?? 0).toFixed(2)}`} />
          <MiniStat label="Fridge" value={`${(perDeviceKwh.fridge ?? 0).toFixed(2)}`} />
          <MiniStat label="Iron" value={`${(perDeviceKwh.iron ?? 0).toFixed(2)}`} />
        </CardContent>
      </Card>
    </div>
  )
}

function KpiCard({ title, value }: { title: string; value: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="font-mono text-xl font-semibold tabular-nums">{value}</div>
      </CardContent>
    </Card>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border/50 bg-secondary p-3">
      <div className="text-muted-foreground text-xs">{label}</div>
      <div className="font-mono text-sm font-semibold tabular-nums">{value}</div>
    </div>
  )
}
