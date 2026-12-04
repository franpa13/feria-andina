const PESOS = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })

export function formatearPesos(centavos: number): string {
  return PESOS.format(centavos / 100)
}
