import * as React from "react"
import { SendHorizontalIcon, SproutIcon } from "lucide-react"

import { Bubble, BubbleContent } from "@/components/ui/bubble"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Message, MessageAvatar, MessageContent } from "@/components/ui/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller"
import { Spinner } from "@/components/ui/spinner"
import type { MensajeChat } from "@/lib/tipos"

export const PREGUNTAS_SUGERIDAS = [
  "¿Cómo viene la lluvia en mi campo?",
  "¿Voy a cobrar este verano?",
  "¿Por qué la cuota es esa?",
]

/**
 * Chat presentacional: no llama a la API. El contenedor le pasa los mensajes,
 * el estado `pensando` y `onEnviar` (que hace POST /asistente).
 */
export function ChatAsistente({
  mensajes,
  pensando = false,
  onEnviar,
  className,
}: {
  mensajes: MensajeChat[]
  pensando?: boolean
  onEnviar: (texto: string) => void
  className?: string
}) {
  const [texto, setTexto] = React.useState("")

  function enviar(t: string) {
    const limpio = t.trim()
    if (!limpio || pensando) return
    onEnviar(limpio)
    setTexto("")
  }

  return (
    <Card className={className ?? "h-[34rem] rounded-2xl"}>
      <CardHeader>
        <CardTitle className="font-heading text-xl">
          Preguntale al asistente
        </CardTitle>
        <CardDescription className="text-base">
          Te explica con tus números cómo viene la lluvia y si cobrarías.
        </CardDescription>
      </CardHeader>

      <CardContent className="min-h-0 flex-1 overflow-hidden p-0">
        <MessageScrollerProvider>
          <MessageScroller>
            <MessageScrollerViewport>
              <MessageScrollerContent
                className="gap-4 p-(--card-spacing)"
                aria-live="polite"
              >
                {mensajes.length === 0 && (
                  <div className="flex flex-col items-start gap-3">
                    <p className="text-base text-muted-foreground">
                      Podés empezar con alguna de estas:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {PREGUNTAS_SUGERIDAS.map((p) => (
                        <Button
                          key={p}
                          variant="outline"
                          className="h-auto min-h-11 rounded-full whitespace-normal"
                          onClick={() => enviar(p)}
                        >
                          {p}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                {mensajes.map((m) => (
                  <MessageScrollerItem
                    key={m.id}
                    messageId={m.id}
                    scrollAnchor={m.rol === "productor"}
                  >
                    <Message align={m.rol === "productor" ? "end" : "start"}>
                      {m.rol === "asistente" && <AvatarAsistente />}
                      <MessageContent>
                        <Bubble
                          variant={
                            m.error
                              ? "destructive"
                              : m.rol === "productor"
                                ? "secondary"
                                : "muted"
                          }
                          className="max-w-[85%]"
                        >
                          <BubbleContent className="px-4 py-2.5 text-base whitespace-pre-wrap">
                            {m.texto}
                          </BubbleContent>
                        </Bubble>
                      </MessageContent>
                    </Message>
                  </MessageScrollerItem>
                ))}

                {pensando && (
                  <MessageScrollerItem scrollAnchor={false}>
                    <Message align="start">
                      <AvatarAsistente />
                      <div
                        role="status"
                        className="flex items-center gap-2 py-2 text-base text-muted-foreground"
                      >
                        <Spinner /> Mirando la lluvia de tu campo…
                      </div>
                    </Message>
                  </MessageScrollerItem>
                )}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton
              size="icon"
              aria-label="Ir al último mensaje"
            />
          </MessageScroller>
        </MessageScrollerProvider>
      </CardContent>

      <CardFooter>
        <form
          className="w-full"
          onSubmit={(e) => {
            e.preventDefault()
            enviar(texto)
          }}
        >
          <InputGroup className="h-12 rounded-full pl-1">
            <InputGroupInput
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Escribí tu pregunta…"
              aria-label="Tu pregunta para el asistente"
              className="text-base"
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="submit"
                size="icon-sm"
                variant="default"
                className="size-11 rounded-full"
                disabled={!texto.trim() || pensando}
                aria-label="Enviar pregunta"
              >
                <SendHorizontalIcon />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </form>
      </CardFooter>
    </Card>
  )
}

function AvatarAsistente() {
  return (
    <MessageAvatar
      className="size-8 bg-secondary text-secondary-foreground"
      aria-hidden
    >
      <SproutIcon className="size-4.5" />
    </MessageAvatar>
  )
}
