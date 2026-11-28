import * as React from "react"
import { AlertCircleIcon, MoonIcon, SunIcon } from "lucide-react"
import { toast } from "sonner"

import { ChatAsistente } from "@/components/alquiler/chat-asistente"
import {
  FormularioCampo,
  type DatosCampo,
} from "@/components/alquiler/formulario-campo"
import { GraficoCampanias } from "@/components/alquiler/grafico-campanias"
import {
  BadgeCampania,
  ResultadoCobertura,
  ResultadoCoberturaCargando,
} from "@/components/alquiler/resultado-cobertura"
import { AvisoUltimaCampania } from "@/components/alquiler/ultima-campania"
import {
  IconoApp,
  Isotipo,
  Logo,
  LogoConAseguradora,
} from "@/components/marca/logo"
import { useTheme } from "@/components/theme-provider"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { coberturaEjemplo, ultimaCampaniaEjemplo } from "@/lib/datos-ejemplo"
import { formatPesos } from "@/lib/formato"
import type { MensajeChat } from "@/lib/tipos"

/**
 * Vitrina del design system. Abrir con /#design-system.
 * No es una pantalla de la app: sirve para ver tokens y patrones juntos.
 */
export function DesignSystemPage() {
  const { theme, setTheme } = useTheme()
  const [marca, setMarca] = React.useState<"default" | "demo-azul">("default")
  const [datos, setDatos] = React.useState<DatosCampo>({
    hectareas: "100",
    quintales_por_ha: "15",
    precio_quintal: "10000",
  })
  const [mensajes, setMensajes] = React.useState<MensajeChat[]>([])
  const [pensando, setPensando] = React.useState(false)

  React.useEffect(() => {
    if (marca === "default")
      document.documentElement.removeAttribute("data-marca")
    else document.documentElement.setAttribute("data-marca", marca)
  }, [marca])

  function enviar(texto: string) {
    setMensajes((m) => [
      ...m,
      { id: crypto.randomUUID(), rol: "productor", texto },
    ])
    setPensando(true)
    setTimeout(() => {
      setMensajes((m) => [
        ...m,
        {
          id: crypto.randomUUID(),
          rol: "asistente",
          texto: `El verano pasado (2025/26) llovieron 152 mm en tu campo, por debajo del límite de 221 mm. Así que habrías cobrado el alquiler completo: ${formatPesos(15_000_000)}.`,
        },
      ])
      setPensando(false)
    }, 1200)
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-14 px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Logo tamanio="sm" className="mb-2" />
          <h1 className="text-4xl font-bold">Design system</h1>
          <p className="mt-1 max-w-prose text-base text-muted-foreground">
            Tokens y patrones para la app del productor. Los números son datos
            de ejemplo.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() =>
              setMarca(marca === "default" ? "demo-azul" : "default")
            }
          >
            Marca: {marca === "default" ? "Verde campo" : "Aseguradora demo"}
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Cambiar tema claro u oscuro"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </Button>
        </div>
      </header>

      <Seccion
        titulo="Marca"
        bajada="La gota y el límite: una gota llena hasta el nivel que decide si cobrás, con las marcas de un pluviómetro."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="items-center justify-center rounded-2xl py-12">
            <Logo tamanio="lg" />
          </Card>
          <Card className="items-center justify-center rounded-2xl bg-primary py-12 text-primary-foreground [&_.text-primary]:text-primary-foreground">
            <Logo tamanio="lg" />
          </Card>
        </div>
        <div className="flex flex-wrap items-end gap-6">
          <IconoApp className="size-16 rounded-2xl" />
          <IconoApp />
          <Isotipo className="size-12 text-primary" />
          <Isotipo className="size-6 text-primary" />
          <Isotipo className="size-4 text-foreground" />
          <LogoConAseguradora
            aseguradora={
              <span className="font-heading text-lg font-bold">
                Tu Aseguradora
              </span>
            }
          />
        </div>
        <p className="max-w-prose text-base">
          <strong>Si no llueve, cobrás.</strong> El seguro que mira el cielo, no
          el campo.
        </p>
      </Seccion>

      <Seccion
        titulo="Color"
        bajada="Un solo acento (marca). Lluvia y sequía son colores de dato, nunca de botón."
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Muestra nombre="primary" clase="bg-primary" nota="Acento / marca" />
          <Muestra
            nombre="secondary"
            clase="bg-secondary"
            nota="Fondo suave de marca"
          />
          <Muestra
            nombre="background"
            clase="bg-background border"
            nota="Papel"
          />
          <Muestra
            nombre="foreground"
            clase="bg-foreground"
            nota="Tierra (texto)"
          />
          <Muestra nombre="muted" clase="bg-muted" nota="Superficies" />
          <Muestra nombre="lluvia" clase="bg-lluvia" nota="Dato: llovió bien" />
          <Muestra
            nombre="sequia"
            clase="bg-sequia"
            nota="Dato: sequía, paga"
          />
          <Muestra nombre="destructive" clase="bg-destructive" nota="Errores" />
        </div>
      </Seccion>

      <Seccion
        titulo="Tipografía"
        bajada="Bricolage Grotesque para títulos y cifras grandes. Atkinson Hyperlegible para todo lo demás. Base 17px."
      >
        <Card className="rounded-2xl">
          <CardContent className="flex flex-col gap-4">
            <p className="cifra font-heading text-5xl font-bold">$ 2.119.565</p>
            <h2 className="text-3xl font-bold">
              Tu campo, cubierto contra la sequía
            </h2>
            <h3 className="text-xl font-bold">
              Así llovió los últimos 46 veranos
            </h3>
            <p className="max-w-prose text-base">
              Si en el verano llueve menos de 221 mm, el seguro te paga el
              alquiler completo. Nadie tiene que ir a revisar el campo: se mira
              cuánto llovió.
            </p>
            <p className="text-sm text-muted-foreground">
              Texto de ayuda y datos secundarios: 15px, nunca menos de 13px.
            </p>
          </CardContent>
        </Card>
      </Seccion>

      <Seccion
        titulo="Botones y etiquetas"
        bajada="Mínimo 44px de alto. Una acción principal por pantalla."
      >
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg">Calcular mi cuota</Button>
          <Button>Acción principal</Button>
          <Button variant="outline">Secundaria</Button>
          <Button variant="ghost">Terciaria</Button>
          <Button variant="link">Ver cómo se calcula</Button>
          <Button disabled>Desactivado</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <BadgeCampania pago={15_000_000} />
          <BadgeCampania pago={0} />
          <Badge variant="cobra">Cobrarías</Badge>
          <Badge variant="outline">2022/23</Badge>
        </div>
      </Seccion>

      <Seccion
        titulo="Formulario del campo"
        bajada="Pregunta en lenguaje del productor, unidad pegada al número."
      >
        <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          <Card className="rounded-2xl">
            <CardContent>
              <FormularioCampo
                valores={datos}
                onCambio={setDatos}
                onCalcular={() => toast.success("Cuota calculada")}
                ubicacion="Venado Tuerto, Santa Fe"
              />
            </CardContent>
          </Card>
          <div className="flex min-h-72 items-center justify-center rounded-2xl border border-dashed bg-muted text-center text-base text-muted-foreground">
            Acá va el mapa (Leaflet)
            <br />
            con el pin del campo
          </div>
        </div>
      </Seccion>

      <Seccion
        titulo="Resultado"
        bajada="Primero lo que paga, después lo que le cubre. Esqueleto con la misma forma."
      >
        <ResultadoCobertura cobertura={coberturaEjemplo} />
        <AvisoUltimaCampania datos={ultimaCampaniaEjemplo} />
        <AvisoUltimaCampania
          datos={{
            ...ultimaCampaniaEjemplo,
            lluvia_mm: 298,
            habria_cobrado: false,
          }}
        />
        <ResultadoCoberturaCargando />
      </Seccion>

      <Seccion
        titulo="Gráfico de campañas"
        bajada="Barra por verano, línea del límite. El color va siempre con texto."
      >
        <Card className="rounded-2xl">
          <CardContent>
            <GraficoCampanias
              campanias={coberturaEjemplo.campanias}
              limite_mm={coberturaEjemplo.limite_mm}
            />
          </CardContent>
        </Card>
      </Seccion>

      <Seccion
        titulo="Asistente"
        bajada="Componentes Message, Bubble y MessageScroller de shadcn."
      >
        <ChatAsistente
          mensajes={mensajes}
          pensando={pensando}
          onEnviar={enviar}
        />
      </Seccion>

      <Seccion
        titulo="Errores"
        bajada="Cerca de donde pasó, en palabras simples y con qué hacer."
      >
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>No pudimos traer la lluvia de tu campo</AlertTitle>
          <AlertDescription>
            Revisá tu conexión y probá de nuevo en un rato.
          </AlertDescription>
        </Alert>
      </Seccion>
    </div>
  )
}

function Seccion({
  titulo,
  bajada,
  children,
}: {
  titulo: string
  bajada: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-5">
      <div>
        <h2 className="text-2xl font-bold">{titulo}</h2>
        <p className="text-base text-muted-foreground">{bajada}</p>
      </div>
      {children}
    </section>
  )
}

function Muestra({
  nombre,
  clase,
  nota,
}: {
  nombre: string
  clase: string
  nota: string
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className={`h-16 rounded-xl ${clase}`} />
      <div>
        <p className="font-mono text-sm font-semibold">{nombre}</p>
        <p className="text-sm text-muted-foreground">{nota}</p>
      </div>
    </div>
  )
}
