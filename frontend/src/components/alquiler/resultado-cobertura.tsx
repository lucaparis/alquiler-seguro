import { CloudRainIcon, ShieldCheckIcon, WheatIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { formatMm, formatPesos } from "@/lib/formato"
import type { Cobertura } from "@/lib/tipos"

/**
 * Patrón principal de la app: la respuesta a "¿cuánto pago y qué me cubre?".
 * Jerarquía: 1) cuota anual (lo que paga), 2) cuota por ha, 3) tres datos de apoyo.
 */
export function ResultadoCobertura({ cobertura }: { cobertura: Cobertura }) {
  return (
    <Card className="gap-0 rounded-2xl py-0">
      <CardHeader className="gap-1 px-6 pt-6 pb-5">
        <p className="text-sm font-semibold text-muted-foreground">
          Tu cuota del seguro
        </p>
        <CardTitle className="font-heading text-4xl font-bold sm:text-5xl">
          <span className="cifra">{formatPesos(cobertura.cuota_anual)}</span>
          <span className="ml-2 inline-block align-middle text-lg font-medium whitespace-nowrap text-muted-foreground">
            por año
          </span>
        </CardTitle>
        <p className="text-base text-muted-foreground">
          Son{" "}
          <strong className="cifra text-foreground">
            {formatPesos(cobertura.cuota_por_ha)}
          </strong>{" "}
          por hectárea.
        </p>
      </CardHeader>

      <Separator />

      <CardContent className="grid gap-5 px-6 py-5 sm:grid-cols-3">
        <Dato
          icono={<ShieldCheckIcon />}
          titulo="Te cubre"
          valor={formatPesos(cobertura.alquiler_total)}
          detalle="El alquiler completo del campo"
        />
        <Dato
          icono={<CloudRainIcon />}
          titulo="Cobrás si llueve menos de"
          valor={formatMm(cobertura.limite_mm)}
          detalle={`Lo normal en tu zona son ${formatMm(cobertura.normal_mm)} (dic a feb)`}
        />
        <Dato
          icono={<WheatIcon />}
          titulo="Habría pagado"
          valor={`${cobertura.veces_que_pago} de ${cobertura.campanias_analizadas}`}
          detalle="veranos desde 1980"
        />
      </CardContent>
    </Card>
  )
}

function Dato({
  icono,
  titulo,
  valor,
  detalle,
}: {
  icono: React.ReactNode
  titulo: string
  valor: string
  detalle: string
}) {
  return (
    <div className="flex gap-3">
      <span
        className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground [&_svg]:size-5"
        aria-hidden
      >
        {icono}
      </span>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{titulo}</p>
        <p className="cifra font-heading text-xl font-bold">{valor}</p>
        <p className="text-sm text-muted-foreground">{detalle}</p>
      </div>
    </div>
  )
}

/** Estado de carga: mismo esqueleto que la tarjeta final, sin saltos. */
export function ResultadoCoberturaCargando() {
  return (
    <Card
      className="gap-0 rounded-2xl py-0"
      role="status"
      aria-busy
      aria-label="Calculando tu cuota"
    >
      <div className="flex flex-col gap-3 px-6 pt-6 pb-5">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-4 w-48" />
      </div>
      <Separator />
      <div className="grid gap-5 px-6 py-5 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="size-9 rounded-lg" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-3.5 w-full" />
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

/** Badge de una campaña: "Cobró" (sequía) o "No cobró". */
export function BadgeCampania({ pago }: { pago: number }) {
  return pago > 0 ? (
    <Badge variant="sequia">Sequía · cobró</Badge>
  ) : (
    <Badge variant="lluvia">Llovió bien</Badge>
  )
}
