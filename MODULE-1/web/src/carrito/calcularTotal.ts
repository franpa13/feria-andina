export interface ItemCarrito {
  precio: number;
  cantidad: number;
  /** Fracción de descuento entre 0 y 1 (por ejemplo, 0.15 = 15%). */
  descuento?: number;
}

/**
 * Calcula el total del carrito aplicando el descuento de cada producto.
 * Devuelve el resultado redondeado a 2 decimales.
 * @throws {Error} "Cantidad inválida" si algún item tiene cantidad negativa.
 */
export function calcularTotal(items: ItemCarrito[]): number {
  const total = items.reduce((acumulado, { precio, cantidad, descuento = 0 }) => {
    if (cantidad < 0) {
      throw new Error("Cantidad inválida");
    }
    return acumulado + precio * cantidad * (1 - descuento);
  }, 0);

  return Math.round((total + Number.EPSILON) * 100) / 100;
}
