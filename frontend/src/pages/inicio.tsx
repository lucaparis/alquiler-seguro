import * as React from "react"
import { AlertCircleIcon, MapPinIcon, MessageCircleIcon } from "lucide-react"

import { ChatAsistente } from "@/components/alquiler/chat-asistente"
import {
  FormularioCampo,
  type DatosCampo,
} from "@/components/alquiler/formulario-campo"
import { GraficoCampanias } from "@/components/alquiler/grafico-campanias"
import {
  ResultadoCobertura,
  ResultadoCoberturaCargando,
} from "@/components/alquiler/resultado-cobertura"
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
import { getCobertura } from "@/lib/api"
import type { Cobertura, MensajeChat } from "@/lib/tipos"

export type Ubicacion = { lat: number; lon: number; nombre?: string }

// Campo de ejemplo hasta que esté el mapa (paso 3)
const UBICACION_EJEMPLO: Ubicacion = {
  lat: -33.75,
  lon: -61.97,
  nombre: "Venado Tuerto, Santa Fe",
}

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
  const [cargando, setCargando] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const [mensajes, setMensajes] = React.useState<MensajeChat[]>([])
  const [pensando] = React.useState(false)

  async function calcular() {
    if (!ubicacion) return
    setCargando(true)
    setError(null)
    try {
      const res = await getCobertura({
        lat: ubicacion.lat,
        lon: ubicacion.lon,
        hectareas: Number(datos.hectareas),
        quintales_por_ha: Number(datos.quintales_por_ha),
        precio_quintal: Number(datos.precio_quintal),
      })
      setCobertura(res)
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos calcular tu cuota")
    } finally {
      setCargando(false)
    }
  }

  // Asistente: se conecta a POST /asistente en el paso 7
  function enviarMensaje(texto: string) {
    setMensajes((m) => [
      ...m,
      { id: crypto.randomUUID(), rol: "productor", texto },
      {
        id: crypto.randomUUID(),
        rol: "asistente",
        texto: ubicacion
          ? "Todavía no estoy conectado. Muy pronto te respondo con los números de tu campo."
          : "Primero marcá tu campo en el mapa.",
      },
    ])
  }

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

      <main className="mx-auto grid max-w-6xl gap-10 px-4 pt-6 pb-28 sm:px-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:pb-10">
        <div className="flex min-w-0 flex-col gap-10">
          <Seccion numero={1} titulo="Tu campo">
            <MapaProvisorio
              ubicacion={ubicacion}
              onElegir={() => setUbicacion(UBICACION_EJEMPLO)}
            />
            <Card className="rounded-2xl">
              <CardContent className="flex flex-col gap-6">
                <FormularioCampo
                  valores={datos}
                  onCambio={setDatos}
                  onCalcular={calcular}
                  calculando={cargando}
                  ubicacion={ubicacion?.nombre ?? textoCoordenadas(ubicacion)}
                />
                {error && (
                  <Alert variant="destructive">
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
                  <ResultadoCobertura cobertura={cobertura} />
                  <Card className="rounded-2xl">
                    <CardContent>
                      <GraficoCampanias
                        campanias={cobertura.campanias}
                        limite_mm={cobertura.limite_mm}
                      />
                    </CardContent>
                  </Card>
                </>
              )}
            </Seccion>
          )}
        </div>

        {/* Escritorio: asistente fijo en la columna derecha */}
        <aside className="hidden lg:block">
          <div className="sticky top-6">
            {chat("h-[calc(100svh-3rem)] rounded-2xl")}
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
        <SheetContent side="bottom" className="h-[85svh] gap-0 rounded-t-2xl p-0">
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
    <header className="border-b">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
        {/* Placeholder del logo de la aseguradora (marca blanca) */}
        <div
          className="flex size-10 items-center justify-center rounded-lg bg-primary font-heading text-lg font-bold text-primary-foreground"
          aria-label="Logo de la aseguradora"
          role="img"
        >
          A
        </div>
        <span className="font-heading text-xl font-bold">Alquiler Seguro</span>
      </div>
    </header>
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
      className="flex scroll-mt-6 flex-col gap-5"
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

// Se reemplaza por MapaCampo (Leaflet) en el paso 3
function MapaProvisorio({
  ubicacion,
  onElegir,
}: {
  ubicacion: Ubicacion | null
  onElegir: () => void
}) {
  return (
    <button
      type="button"
      onClick={onElegir}
      aria-label="Mapa: tocá para marcar tu campo"
      className="flex h-72 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed bg-muted text-base text-muted-foreground transition-colors hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:h-96"
    >
      <MapPinIcon
        className={ubicacion ? "size-8 text-primary" : "size-8"}
        aria-hidden
      />
      {ubicacion
        ? `Campo marcado: ${textoCoordenadas(ubicacion)}`
        : "Tocá para marcar tu campo (ejemplo: Venado Tuerto)"}
    </button>
  )
}

function textoCoordenadas(u: Ubicacion | null) {
  if (!u) return undefined
  return `${u.lat.toFixed(4)}, ${u.lon.toFixed(4)}`
}
