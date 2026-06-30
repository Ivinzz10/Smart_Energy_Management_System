"use client"

import type React from "react"

import { useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

type Appliance = {
  key: "fan" | "fridge" | "washer"
  name: string
  baseCurrentA: number
  basePowerW: number
  pf: number
  isOn: boolean
  icon: React.ReactNode
}

export function LiveActivity({
  logs,
  addLog,
  appliances,
}: {
  logs: string[]
  addLog: (message: string) => void
  appliances: Appliance[]
}) {
  // Mock live updates every ~7 seconds
  useEffect(() => {
    const id = setInterval(() => {
      const a = appliances[Math.floor(Math.random() * appliances.length)]
      if (!a) return
      const valueA = a.isOn ? a.baseCurrentA : 0
      addLog(`${a.name} current: ${valueA.toFixed(2)}A`)
    }, 7000)
    return () => clearInterval(id)
  }, [appliances, addLog])

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Live Status</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div
          className="max-h-60 overflow-auto rounded-md border border-border/50 bg-secondary p-3"
          aria-live="polite"
          role="log"
        >
          <ul className="space-y-2 text-xs">
            {logs.slice(0, 30).map((l, i) => (
              <li key={i} className="font-mono tabular-nums">
                {l}
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}
