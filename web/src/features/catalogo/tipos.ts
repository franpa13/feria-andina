export interface Producto {
  id: number
  nombre: string
  precioCentavos: number
  stock: number
}

export interface PaginaProductos {
  productos: Producto[]
  pagina: number
  porPagina: number
  total: number
}
