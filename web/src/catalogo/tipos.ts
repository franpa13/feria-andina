export interface Producto {
  id: number
  nombre: string
  precioCentavos: number
  stock: number
}

export interface Cooperativa {
  id: number
  nombre: string
  localidad: string
}

export interface PaginaProductos {
  productos: Producto[]
  pagina: number
  porPagina: number
  total: number
}
