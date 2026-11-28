import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App.tsx"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"

// Marca blanca para la demo: ?marca=demo-azul pinta la app con el color de
// otra aseguradora, sin rebuild. Cada marca necesita su bloque en index.css.
const MARCAS: Record<string, string> = { "demo-azul": "#1f5596" }
const marca = new URLSearchParams(location.search).get("marca")
if (marca && marca in MARCAS) {
  document.documentElement.dataset.marca = marca
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", MARCAS[marca])
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* Claro por defecto: la app se usa mucho afuera, al sol */}
    <ThemeProvider defaultTheme="light">
      <TooltipProvider>
        <App />
        <Toaster position="top-center" />
      </TooltipProvider>
    </ThemeProvider>
  </StrictMode>
)
