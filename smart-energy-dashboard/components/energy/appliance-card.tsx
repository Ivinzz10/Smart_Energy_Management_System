"use client"

import type React from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

export function ApplianceCard({
  name,
  icon,
  currentA,
  powerW,
  pf,
  isOn,
  onToggle,
}: {
  name: string
  icon?: React.ReactNode
  currentA: number
  powerW: number
  pf: number
  isOn: boolean
  onToggle: (next: boolean) => void
}) {
  return (
    <Card className="bg-card">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-base font-medium flex items-center gap-2">
          {icon}
          <span className="text-pretty">{name}</span>
        </CardTitle>
        <div className="flex items-center gap-2">
          <span
            className={cn("inline-block h-2.5 w-2.5 rounded-full", isOn ? "bg-primary" : "bg-muted-foreground")}
            aria-label={isOn ? "Status: ON" : "Status: OFF"}
          />
          <Switch checked={isOn} onCheckedChange={onToggle} aria-label={`Toggle ${name}`} />
        </div>
      </CardHeader>
      <CardContent className="grid grid-cols-3 gap-3 pt-0">
        <Metric label="Current" value={`${currentA.toFixed(2)} A`} />
        <Metric label="Power" value={`${powerW.toFixed(0)} W`} />
        <Metric label="Power Factor" value={pf.toFixed(2)} />
      </CardContent>
    </Card>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border/50 bg-secondary p-3">
      <div className="text-muted-foreground text-xs">{label}</div>
      <div className="font-mono text-sm font-semibold tabular-nums">{value}</div>
    </div>
  )
}
