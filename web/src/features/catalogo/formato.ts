const formatoPesos = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })

/** El dinero viaja en centavos enteros; recién al mostrarlo lo pasamos a pesos. */
export function formatearPesos(centavos: number): string {
  return formatoPesos.format(centavos / 100)
}
