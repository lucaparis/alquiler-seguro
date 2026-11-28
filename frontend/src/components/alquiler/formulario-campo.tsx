import { MapPinIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { formatEntero } from "@/lib/formato"

export type DatosCampo = {
  hectareas: string
  quintales_por_ha: string
  precio_quintal: string
}

/**
 * Patrón de formulario: label visible arriba, unidad pegada al input,
 * ayuda debajo. inputMode="numeric" para el teclado numérico en el celular.
 */
export function FormularioCampo({
  valores,
  onCambio,
  onCalcular,
  calculando = false,
  ubicacion,
}: {
  valores: DatosCampo
  onCambio: (v: DatosCampo) => void
  onCalcular: () => void
  calculando?: boolean
  ubicacion?: string
}) {
  const set =
    (k: keyof DatosCampo) => (e: React.ChangeEvent<HTMLInputElement>) =>
      onCambio({ ...valores, [k]: e.target.value.replace(/[^\d]/g, "") })

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault()
        onCalcular()
      }}
    >
      <div className="flex items-center gap-2 text-base">
        <MapPinIcon className="size-5 text-primary" aria-hidden />
        {ubicacion ? (
          <span>
            Campo en <strong>{ubicacion}</strong>
          </span>
        ) : (
          <span className="text-muted-foreground">
            Marcá en el mapa las esquinas de tu campo
          </span>
        )}
      </div>

      <FieldGroup className="gap-5">
        <Campo
          id="hectareas"
          label="¿Cuántas hectáreas alquilás?"
          unidad="ha"
          valor={valores.hectareas}
          onChange={set("hectareas")}
        />
        <Campo
          id="quintales"
          label="¿Cuántos quintales de soja pagás por hectárea?"
          unidad="qq/ha"
          valor={valores.quintales_por_ha}
          onChange={set("quintales_por_ha")}
          ayuda="Lo que dice tu contrato de alquiler."
        />
        <Campo
          id="precio"
          label="Precio del quintal"
          prefijo="$"
          valor={valores.precio_quintal}
          onChange={set("precio_quintal")}
          ayuda="Valor de referencia. Podés cambiarlo."
        />
      </FieldGroup>

      <Button
        type="submit"
        size="lg"
        className="w-full sm:w-auto"
        disabled={calculando || !ubicacion}
      >
        {calculando && <Spinner data-icon="inline-start" />}
        {calculando ? "Calculando…" : "Calcular mi cuota"}
      </Button>
    </form>
  )
}

function Campo({
  id,
  label,
  unidad,
  prefijo,
  valor,
  onChange,
  ayuda,
}: {
  id: string
  label: string
  unidad?: string
  prefijo?: string
  valor: string
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  ayuda?: string
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id} className="text-base font-semibold">
        {label}
      </FieldLabel>
      <InputGroup>
        {prefijo && (
          <InputGroupAddon>
            <InputGroupText className="text-base">{prefijo}</InputGroupText>
          </InputGroupAddon>
        )}
        <InputGroupInput
          id={id}
          inputMode="numeric"
          value={valor ? formatEntero(Number(valor)) : ""}
          onChange={onChange}
          className="cifra text-lg"
        />
        {unidad && (
          <InputGroupAddon align="inline-end">
            <InputGroupText className="text-base">{unidad}</InputGroupText>
          </InputGroupAddon>
        )}
      </InputGroup>
      {ayuda && (
        <FieldDescription className="text-sm">{ayuda}</FieldDescription>
      )}
    </Field>
  )
}
