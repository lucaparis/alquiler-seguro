import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * Isotipo de Alquiler Seguro: "la gota y el límite".
 * Una gota llena de agua hasta un nivel, con dos marcas a los costados como
 * las de un pluviómetro: es el límite del gráfico de campañas. Cuenta el
 * mecanismo del producto (se mira cuánto llovió contra un límite) sin texto.
 *
 * Usa currentColor: hereda el color de marca (text-primary), así se adapta
 * a la marca blanca de cada aseguradora y al modo oscuro.
 */
export function Isotipo({
  className,
  titulo,
}: {
  className?: string
  /** Si se pasa, el SVG se anuncia como imagen; si no, es decorativo. */
  titulo?: string
}) {
  const clipId = React.useId()
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={cn("size-8 shrink-0", className)}
      role={titulo ? "img" : undefined}
      aria-hidden={titulo ? undefined : true}
      aria-label={titulo}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={GOTA} />
        </clipPath>
      </defs>
      {/* Agua: de la línea del límite para abajo */}
      <rect
        x="0"
        y="19"
        width="32"
        height="14"
        fill="currentColor"
        clipPath={`url(#${clipId})`}
      />
      {/* Contorno de la gota */}
      <path
        d={GOTA}
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinejoin="round"
      />
      {/* Las marcas del límite, como en un pluviómetro */}
      <path
        d="M1.5 19H4M28 19H30.5"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
      />
    </svg>
  )
}

const GOTA =
  "M16 2.75C16 2.75 6.75 12.9 6.75 19.6a9.25 9.25 0 0 0 18.5 0C25.25 12.9 16 2.75 16 2.75Z"

/**
 * Logo completo: isotipo + nombre. "Alquiler" en peso medio y "Seguro" en
 * negrita, misma familia (Bricolage Grotesque).
 */
export function Logo({
  className,
  tamanio = "md",
}: {
  className?: string
  tamanio?: "sm" | "md" | "lg"
}) {
  const t = {
    sm: { iso: "size-6", texto: "text-lg" },
    md: { iso: "size-8", texto: "text-xl" },
    lg: { iso: "size-14", texto: "text-4xl" },
  }[tamanio]

  return (
    <span
      className={cn("inline-flex items-center gap-2", className)}
      role="img"
      aria-label="Alquiler Seguro"
    >
      <Isotipo className={cn("text-primary", t.iso)} />
      <span
        className={cn(
          "font-heading leading-none tracking-tight whitespace-nowrap",
          t.texto
        )}
        aria-hidden
      >
        <span className="font-medium">Alquiler</span>{" "}
        <span className="font-extrabold">Seguro</span>
      </span>
    </span>
  )
}

/** Ícono de app: isotipo claro sobre un cuadrado de marca. */
export function IconoApp({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground",
        className
      )}
      role="img"
      aria-label="Alquiler Seguro"
    >
      <Isotipo className="size-[70%]" />
    </span>
  )
}

/**
 * Co-branding: la aseguradora es la marca principal y Alquiler Seguro va como
 * producto. Ej: [logo La Segunda]  ·  Alquiler Seguro
 */
export function LogoConAseguradora({
  aseguradora,
  className,
}: {
  aseguradora: React.ReactNode
  className?: string
}) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      {aseguradora}
      <span className="h-6 w-px bg-border" aria-hidden />
      <Logo tamanio="sm" />
    </span>
  )
}
