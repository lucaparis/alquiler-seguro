import * as React from "react"
import { AlertCircleIcon, MessageCircleIcon, RefreshCwIcon } from "lucide-react"

import { ChatAsistente } from "@/components/alquiler/chat-asistente"
import {
  FormularioCampo,
  type DatosCampo,
} from "@/components/alquiler/formulario-campo"
import {
  MapaCampo,
  textoCoordenadas,
  type CampoDibujado,
} from "@/components/alquiler/mapa-campo"
import { GraficoCampanias } from "@/components/alquiler/grafico-campanias"
import {
  ResultadoCobertura,
  ResultadoCoberturaCargando,
} from "@/components/alquiler/resultado-cobertura"
import { AvisoUltimaCampania } from "@/components/alquiler/ultima-campania"
import { Logo } from "@/components/marca/logo"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { getCobertura, getUltimaCampania, postAsistente } from "@/lib/api"
import type { Cobertura, MensajeChat, UltimaCampania } from "@/lib/tipos"
import { cn } from "@/lib/utils"

export type Ubicacion = { lat: number; lon: number; nombre?: string }

const DATOS_INICIALES: DatosCampo = {
  hectareas: "100",
  quintales_por_ha: "15",
  precio_quintal: "10000",
}

/**
 * Pantalla principal. Acá vive todo el estado y el fetch; los componentes de
 * components/alquiler son presentacionales.
 */
export function InicioPage() {
  const [ubicacion, setUbicacion] = React.useState<Ubicacion | null>(null)
  const [datos, setDatos] = React.useState<DatosCampo>(DATOS_INICIALES)
  const [cobertura, setCobertura] = React.useState<Cobertura | null>(null)
  const [ultimaCampania, setUltimaCampania] =
    React.useState<UltimaCampania | null>(null)
  const [cargando, setCargando] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  // Clave de los datos con que se calculó: si cambian, el resultado queda viejo
  const [calculadoCon, setCalculadoCon] = React.useState<string | null>(null)
  const irAlResultado = React.useRef(false)
  const alertaError = React.useRef<HTMLDivElement>(null)

  const [mensajes, setMensajes] = React.useState<MensajeChat[]>([])
  const [pensando, setPensando] = React.useState(false)

  // El campo dibujado define la ubicación (centroide) y precarga las hectáreas,
  // que quedan editables en el formulario.
  function cambiarCampo(campo: CampoDibujado | null) {
    if (!campo) {
      setUbicacion(null)
      return
    }
    setUbicacion({ lat: campo.centro.lat, lon: campo.centro.lon })
    setDatos((d) => ({
      ...d,
      // El input solo acepta enteros: redondeamos, mínimo 1 ha
      hectareas: String(Math.max(1, Math.round(campo.hectareas))),
    }))
  }

  const claveActual = ubicacion ? claveDeCalculo(ubicacion, datos) : null
  const desactualizado =
    cobertura !== null && !cargando && claveActual !== calculadoCon

  async function calcular() {
    if (!ubicacion) return
    const params = {
      lat: ubicacion.lat,
      lon: ubicacion.lon,
      hectareas: Number(datos.hectareas),
      quintales_por_ha: Number(datos.quintales_por_ha),
      precio_quintal: Number(datos.precio_quintal),
    }
    if (
      !params.hectareas ||
      !params.quintales_por_ha ||
      !params.precio_quintal
    ) {
      setError("Completá las hectáreas, los quintales y el precio")
      return
    }
    const clave = claveDeCalculo(ubicacion, datos)
    setCargando(true)
    setError(null)
    try {
      // La última campaña es un extra: si falla, igual mostramos la cobertura
      const [res, ultima] = await Promise.all([
        getCobertura(params),
        getUltimaCampania(params.lat, params.lon).catch(() => null),
      ])
      setCobertura(res)
      setUltimaCampania(ultima)
      setCalculadoCon(clave)
      irAlResultado.current = true
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos calcular tu cuota")
    } finally {
      setCargando(false)
    }
  }

  // Scroll suave a "Tu cobertura" cuando llega el resultado (ya renderizado)
  React.useEffect(() => {
    if (!cobertura || !irAlResultado.current) return
    irAlResultado.current = false
    const reducido = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    document.getElementById("tu-cobertura")?.scrollIntoView({
      behavior: reducido ? "auto" : "smooth",
      block: "start",
    })
  }, [cobertura])

  function agregarMensaje(m: Omit<MensajeChat, "id">) {
    setMensajes((ms) => [...ms, { id: crypto.randomUUID(), ...m }])
  }

  // El contexto sale del estado de la página: el campo marcado y el formulario
  async function enviarMensaje(texto: string) {
    agregarMensaje({ rol: "productor", texto })
    if (!ubicacion) {
      agregarMensaje({
        rol: "asistente",
        texto: "Primero marcá tu campo en el mapa.",
      })
      return
    }
    setPensando(true)
    try {
      const { respuesta } = await postAsistente({
        mensaje: texto,
        contexto: {
          lat: ubicacion.lat,
          lon: ubicacion.lon,
          hectareas: Number(datos.hectareas),
          quintales_por_ha: Number(datos.quintales_por_ha),
          precio_quintal: Number(datos.precio_quintal),
        },
      })
      agregarMensaje({ rol: "asistente", texto: respuesta })
    } catch {
      agregarMensaje({
        rol: "asistente",
        texto: "No pude responder, probá de nuevo",
        error: true,
      })
    } finally {
      setPensando(false)
    }
  }

  // En celular el error puede quedar bajo el botón flotante: lo centramos
  React.useEffect(() => {
    if (!error) return
    const reducido = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    alertaError.current?.scrollIntoView({
      behavior: reducido ? "auto" : "smooth",
      block: "center",
    })
  }, [error])

  const chat = (className?: string) => (
    <ChatAsistente
      mensajes={mensajes}
      pensando={pensando}
      onEnviar={enviarMensaje}
      className={className}
    />
  )

  const mostrarCobertura = cargando || cobertura !== null

  return (
    <div className="min-h-svh bg-background">
      <Encabezado />

      <main className="mx-auto grid max-w-6xl gap-10 px-4 pt-6 pb-28 sm:px-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:pb-6">
        <div className="flex min-w-0 flex-col gap-10">
          <Seccion numero={1} titulo="Tu campo">
            <MapaCampo onCambiar={cambiarCampo} />
            <Card className="rounded-2xl">
              <CardContent className="flex flex-col gap-6">
                <FormularioCampo
                  valores={datos}
                  onCambio={setDatos}
                  onCalcular={calcular}
                  calculando={cargando}
                  ubicacion={
                    ubicacion
                      ? (ubicacion.nombre ?? textoCoordenadas(ubicacion))
                      : undefined
                  }
                />
                {error && (
                  <Alert variant="destructive" ref={alertaError}>
                    <AlertCircleIcon />
                    <AlertTitle>{error}</AlertTitle>
                    <AlertDescription>Probá de nuevo.</AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </Seccion>

          {mostrarCobertura && (
            <Seccion numero={2} titulo="Tu cobertura" id="tu-cobertura">
              {cargando || !cobertura ? (
                <ResultadoCoberturaCargando />
              ) : (
                <>
                  {desactualizado && (
                    <div
                      role="status"
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed px-4 py-3"
                    >
                      <p className="flex items-center gap-2 text-base font-semibold">
                        <RefreshCwIcon
                          className="size-5 text-primary"
                          aria-hidden
                        />
                        Cambiaste datos: volvé a calcular
                      </p>
                      <Button variant="outline" onClick={calcular}>
                        Volver a calcular
                      </Button>
                    </div>
                  )}
                  <div
                    className={cn(
                      "flex flex-col gap-5",
                      // Resultado viejo: el texto pasa a gris legible (cumple 4.5:1,
                      // importante al sol) y se apagan solo barras e íconos.
                      desactualizado &&
                        "[&_*]:text-muted-foreground! [&_.recharts-bar]:opacity-40 [&_[data-slot=card]_svg]:grayscale"
                    )}
                  >
                    {ultimaCampania && (
                      <AvisoUltimaCampania datos={ultimaCampania} />
                    )}
                    <ResultadoCobertura cobertura={cobertura} />
                    <Card className="rounded-2xl">
                      <CardContent>
                        <GraficoCampanias
                          campanias={cobertura.campanias}
                          limite_mm={cobertura.limite_mm}
                        />
                      </CardContent>
                    </Card>
                  </div>
                </>
              )}
            </Seccion>
          )}
        </div>

        {/* Escritorio: asistente fijo en la columna derecha */}
        <aside className="hidden lg:block">
          {/* Debajo del header: 4rem del header + 1.5rem arriba y abajo */}
          <div className="sticky top-22">
            {chat("h-[calc(100svh-7rem)] rounded-2xl")}
          </div>
        </aside>
      </main>

      {/* Celular: botón flotante que abre el asistente abajo */}
      <Sheet>
        <SheetTrigger asChild>
          <Button
            size="lg"
            className="fixed right-4 bottom-4 z-40 h-14 rounded-full shadow-lg lg:hidden"
          >
            <MessageCircleIcon data-icon="inline-start" />
            Preguntale al asistente
          </Button>
        </SheetTrigger>
        <SheetContent
          side="bottom"
          className="gap-0 rounded-t-2xl p-0 data-[side=bottom]:h-[85svh]"
        >
          <SheetTitle className="sr-only">Asistente</SheetTitle>
          <SheetDescription className="sr-only">
            Preguntale al asistente sobre tu cobertura
          </SheetDescription>
          {chat("h-full rounded-none border-0 shadow-none ring-0")}
        </SheetContent>
      </Sheet>
    </div>
  )
}

function Encabezado() {
  return (
    // Fijo arriba (h-16). El chat de escritorio y el scroll a las secciones
    // descuentan esta altura: si cambia, ajustar top-22 y los 7rem del chat.
    <header className="sticky top-0 z-40 h-16 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className="mx-auto flex h-full max-w-6xl items-center px-4 sm:px-6">
        <Logo />
      </div>
    </header>
  )
}

function claveDeCalculo(u: Ubicacion, d: DatosCampo) {
  return [u.lat, u.lon, d.hectareas, d.quintales_por_ha, d.precio_quintal].join(
    "|"
  )
}

function Seccion({
  numero,
  titulo,
  id,
  children,
}: {
  numero: number
  titulo: string
  id?: string
  children: React.ReactNode
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id ?? `seccion-${numero}`}-titulo`}
      className="flex scroll-mt-22 flex-col gap-5"
    >
      <h2
        id={`${id ?? `seccion-${numero}`}-titulo`}
        className="text-2xl font-bold"
      >
        <span className="cifra text-primary">{numero}.</span> {titulo}
      </h2>
      {children}
    </section>
  )
}
