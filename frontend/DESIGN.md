# Alquiler Seguro: design system

Reglas visuales del frontend. Los tokens viven en `src/index.css` y la vitrina se ve en `/#design-system` (por ahora es la home).

## Para quién
- **Usa la app:** el productor que alquila campo. Celular, muchas veces afuera y al sol, sin paciencia para jerga financiera.
- **Compra la app:** la aseguradora o cooperativa. Le pone su color de marca (marca blanca).

La pantalla tiene que responder, en este orden: **¿cuánto pago?**, **¿qué me cubre?** y **¿hubiera cobrado?**

## Color
| Token | Uso | No usar para |
|---|---|---|
| `primary` (verde campo) | El único acento: acción principal, foco, links | Datos del gráfico |
| `secondary` | Fondos suaves de marca: íconos de datos, burbuja del productor | Texto largo |
| `lluvia` / `lluvia-suave` / `lluvia-foreground` | Dato: campaña en la que llovió bien | Botones |
| `sequia` / `sequia-suave` / `sequia-foreground` | Dato: campaña seca en la que el seguro paga | Botones, errores |
| `cobra*` | El resultado "cobrarías" (sigue a la marca) | |
| `destructive` | Errores de verdad (falló la API) | La sequía: sequía no es un error |
| `muted`, `muted-foreground`, `border` | Superficies, texto secundario | |

- Un solo acento. Los grises son siempre cálidos (hue ~80), nunca `slate` ni `zinc`.
- En los componentes van **solo clases semánticas** (`bg-primary`, `text-sequia-foreground`). Nada de hex ni de `bg-green-600`.
- El color nunca es la única señal: siempre va con texto (badge "Sequía · cobró", leyenda del gráfico).
- **Marca blanca:** se agrega un bloque `[data-marca="cliente"]` (más su versión `.dark`) en `index.css` que pisa solo `--primary`, `--secondary` y `--ring`. Se activa con `<html data-marca="cliente">`.

## Tipografía
- **Bricolage Grotesque** (`font-heading`): títulos y cifras grandes. Los `h1`–`h4` la usan solos.
- **Atkinson Hyperlegible Next** (`font-sans`): todo lo demás. Está pensada para leerse bien. El cero tachado es a propósito: no se confunde con la O.
- Base de **17px** (`html { font-size: 106.25% }`). Ayudas en `text-sm` (15px). Nada por debajo de `text-xs`.
- Montos, mm y hectáreas llevan la clase `cifra` (dígitos tabulares) y se formatean con `src/lib/formato.ts`.

## Forma y tamaño
- Radios: **controles `rounded-lg` (12px), tarjetas `rounded-2xl`, chips y badges `rounded-full`**.
- Toque mínimo de **44px**: `Button` default `h-11`, `lg` `h-13`; inputs `h-11`.
- Una sola acción principal por pantalla (`size="lg"`).
- Movimiento: solo feedback y cambios de estado, menos de 200 ms. Se respeta `prefers-reduced-motion`.

## Lenguaje
Español rioplatense, en segunda persona ("tu campo", "cobrarías"). Se habla de "verano" y "campaña", no de "período" ni "siniestro". Las etiquetas son preguntas: "¿Cuántas hectáreas alquilás?".

## Componentes
- `src/components/ui/*`: shadcn (radix-nova). Ya tienen ajustados los tamaños de `button`, `input`, `input-group`, `textarea` y `badge` (con variantes `cobra`, `sequia` y `lluvia`).
- `src/components/alquiler/*`: patrones de la app, presentacionales y sin fetch:
  - `FormularioCampo`: hectáreas, quintales por ha y precio, con la unidad pegada al número.
  - `ResultadoCobertura` + `ResultadoCoberturaCargando` + `BadgeCampania`
  - `AvisoUltimaCampania`: "el verano pasado habrías cobrado".
  - `GraficoCampanias`: una barra por verano y la línea del límite (shadcn chart / Recharts).
  - `ChatAsistente`: `Message`, `Bubble` y `MessageScroller` de shadcn.

## Checklist antes de dar algo por terminado
- [ ] Se ve bien a 375px, 768px y 1280px, sin scroll horizontal.
- [ ] Contraste de texto 4.5:1 en claro y en oscuro.
- [ ] Hay estados de carga (esqueleto con la misma forma), vacío y error (en palabras simples y con qué hacer).
- [ ] Una sola tonalidad de acento, radios de la escala y ningún emoji como ícono.
