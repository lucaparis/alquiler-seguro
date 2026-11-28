import { CloudRainIcon, SunIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { formatMm } from "@/lib/formato"
import type { UltimaCampania } from "@/lib/tipos"

/**
 * "¿Qué hubiera pasado el verano pasado?". Es la prueba concreta del seguro.
 * Fondo de dato (sequía o lluvia), no de marca.
 */
export function AvisoUltimaCampania({ datos }: { datos: UltimaCampania }) {
  const cobra = datos.habria_cobrado
  return (
    <div
      role="status"
      className={cn(
        "flex items-start gap-4 rounded-2xl p-5",
        cobra
          ? "bg-sequia-suave text-sequia-foreground"
          : "bg-lluvia-suave text-lluvia-foreground"
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full [&_svg]:size-6",
          cobra ? "bg-sequia text-background" : "bg-lluvia text-background"
        )}
      >
        {cobra ? <SunIcon /> : <CloudRainIcon />}
      </span>
      <div className="min-w-0">
        <p className="font-heading text-xl font-bold text-foreground">
          {cobra
            ? "El verano pasado habrías cobrado"
            : "El verano pasado no habrías cobrado"}
        </p>
        <p className="mt-1 text-base">
          En la campaña {datos.campania} llovieron{" "}
          <strong className="cifra">{formatMm(datos.lluvia_mm)}</strong>
          {cobra ? ", menos que el límite de " : ", más que el límite de "}
          <strong className="cifra">{formatMm(datos.limite_mm)}</strong>.
        </p>
      </div>
    </div>
  )
}
