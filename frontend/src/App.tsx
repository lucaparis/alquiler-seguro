import * as React from "react"

import { DesignSystemPage } from "@/pages/design-system"
import { InicioPage } from "@/pages/inicio"

// Sin router: la vitrina del design system vive en /#design-system
function useHash() {
  const [hash, setHash] = React.useState(() => window.location.hash)
  React.useEffect(() => {
    const onCambio = () => setHash(window.location.hash)
    window.addEventListener("hashchange", onCambio)
    return () => window.removeEventListener("hashchange", onCambio)
  }, [])
  return hash
}

export function App() {
  const hash = useHash()
  return hash === "#design-system" ? <DesignSystemPage /> : <InicioPage />
}

export default App
