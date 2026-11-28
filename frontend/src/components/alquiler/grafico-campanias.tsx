import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import { formatMm, formatPesos } from "@/lib/formato"
import type { Campania } from "@/lib/tipos"

const chartConfig = {
  lluvia_mm: { label: "Lluvia", color: "var(--lluvia)" },
  sequia: { label: "Sequía (cobró)", color: "var(--sequia)" },
} satisfies ChartConfig

/**
 * Lluvia de cada verano (dic a feb) con la línea del límite.
 * Barra naranja = el seguro pagaba; azul = llovió bien.
 * El color no es la única señal: la leyenda y el tooltip lo dicen en texto.
 */
export function GraficoCampanias({
  campanias,
  limite_mm,
}: {
  campanias: Campania[]
  limite_mm: number
}) {
  const data = campanias.map((c) => ({ ...c, corto: c.campania.slice(2) }))
  const pagos = campanias.filter((c) => c.pago > 0)

  return (
    <figure className="flex flex-col gap-3">
      <p className="text-sm font-semibold text-muted-foreground">
        Lluvia de diciembre a febrero, en mm
      </p>
      <ChartContainer
        config={chartConfig}
        className="aspect-auto h-72 w-full sm:h-80"
      >
        <BarChart
          data={data}
          margin={{ top: 24, right: 8, left: -8, bottom: 0 }}
          barCategoryGap={2}
        >
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis
            dataKey="corto"
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            minTickGap={24}
            tick={{ fontSize: 13 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 13 }}
            width={40}
          />
          <ChartTooltip
            cursor={{ fill: "var(--muted)" }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const c = payload[0].payload as Campania
              return (
                <div className="rounded-lg border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
                  <p className="font-semibold">Campaña {c.campania}</p>
                  <p className="cifra">Llovió {formatMm(c.lluvia_mm)}</p>
                  <p
                    className={
                      c.pago > 0
                        ? "font-semibold text-sequia-foreground"
                        : "text-muted-foreground"
                    }
                  >
                    {c.pago > 0
                      ? `El seguro pagaba ${formatPesos(c.pago)}`
                      : "No pagaba"}
                  </p>
                </div>
              )
            }}
          />
          <Bar dataKey="lluvia_mm" radius={[4, 4, 0, 0]}>
            {data.map((c) => (
              <Cell
                key={c.campania}
                fill={c.pago > 0 ? "var(--sequia)" : "var(--lluvia)"}
              />
            ))}
          </Bar>
          <ReferenceLine
            y={limite_mm}
            stroke="var(--foreground)"
            strokeDasharray="6 4"
            strokeWidth={1.5}
            label={<EtiquetaLimite texto={`Límite ${formatMm(limite_mm)}`} />}
          />
        </BarChart>
      </ChartContainer>

      <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-lluvia" aria-hidden /> Llovió
          bien
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-sequia" aria-hidden /> Sequía:
          el seguro pagaba
        </span>
        <span className="flex items-center gap-2">
          <span
            className="h-0 w-5 border-t-2 border-dashed border-foreground"
            aria-hidden
          />{" "}
          Límite
        </span>
        <span className="sr-only">
          Pagó en {pagos.length} campañas:{" "}
          {pagos.map((p) => p.campania).join(", ")}.
        </span>
      </figcaption>
    </figure>
  )
}

/** Etiqueta del límite con fondo, para que no se pierda entre las barras. */
function EtiquetaLimite({
  texto,
  viewBox,
}: {
  texto: string
  viewBox?: { x?: number; y?: number; width?: number }
}) {
  if (!viewBox) return null
  const ancho = texto.length * 7.6 + 16
  const x = (viewBox.x ?? 0) + (viewBox.width ?? 0) - ancho
  const y = (viewBox.y ?? 0) - 26
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={ancho}
        height={22}
        rx={6}
        fill="var(--foreground)"
      />
      <text
        x={x + ancho / 2}
        y={y + 15}
        textAnchor="middle"
        fill="var(--background)"
        fontSize={13}
        fontWeight={600}
      >
        {texto}
      </text>
    </g>
  )
}
