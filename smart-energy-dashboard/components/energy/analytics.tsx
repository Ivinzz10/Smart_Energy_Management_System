"use client"

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import {
  Line,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Bar,
  BarChart,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

type DataPoint = {
  time: string
  fan: number
  fridge: number
  iron: number
  total: number
}

export function AnalyticsSection({
  data,
  totalPF,
}: {
  data: DataPoint[]
  totalPF: number
}) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Line chart: total power over time */}
      <Card className="lg:col-span-2">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Power Consumption Over Time</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <ChartContainer
            config={{
              total: { label: "Total", color: "var(--color-chart-1)" },
            }}
            className="h-64"
          >
            <LineChart data={data} margin={{ left: 8, right: 12, top: 8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis width={48} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}W`} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    indicator="line"
                    labelKey="total"
                    formatter={(value) => <span>{Number(value).toFixed(0)} W</span>}
                  />
                }
              />
              <Line type="monotone" dataKey="total" stroke="var(--color-total)" strokeWidth={2} dot={false} />
            </LineChart>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Gauge: total PF */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Total Power Factor</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="relative mx-auto flex h-64 w-full items-center justify-center">
            <ChartContainer
              config={{
                pf: { label: "PF", color: "var(--color-chart-3)" },
              }}
              className="h-56 w-56"
            >
              <RadialBarChart
                data={[{ name: "pf", value: Math.max(0, Math.min(1, totalPF)) * 100 }]}
                innerRadius="70%"
                outerRadius="100%"
                startAngle={90}
                endAngle={-270}
              >
                <PolarAngleAxis type="number" domain={[0, 100]} tick={false} axisLine={false} />
                <RadialBar dataKey="value" cornerRadius={8} fill="var(--color-pf)" background />
              </RadialBarChart>
            </ChartContainer>
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="text-muted-foreground text-xs">PF</div>
                <div className="font-mono text-2xl font-semibold">{totalPF.toFixed(2)}</div>
                <div className="text-muted-foreground text-xs">0 – 1</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bar chart: device comparison */}
      <Card className="lg:col-span-3">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Device Energy Comparison</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <ChartContainer
            config={{
              fan: { label: "Fan", color: "var(--color-chart-2)" },
              fridge: { label: "Fridge", color: "var(--color-chart-4)" },
              iron: { label: "Iron", color: "var(--color-chart-5)" },
            }}
            className="h-72"
          >
            <BarChart data={data} margin={{ left: 8, right: 12, top: 8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis width={48} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}W`} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    indicator="dot"
                    formatter={(value, name) => (
                      <span>
                        {name}: {Number(value).toFixed(0)} W
                      </span>
                    )}
                  />
                }
              />
              <ChartLegend content={({ payload }) => <ChartLegendContent payload={payload as any} />} />
              <Bar dataKey="fan" stackId="a" fill="var(--color-fan)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="fridge" stackId="a" fill="var(--color-fridge)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="iron" stackId="a" fill="var(--color-iron)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  )
}
