import type { Db } from './index'

interface ProductoSemilla {
  nombre: string
  descripcion: string
  precioCentavos: number
  stock: number
}

const COOPERATIVAS: { nombre: string; localidad: string; productos: ProductoSemilla[] }[] = [
  {
    nombre: 'Tejedoras de la Quebrada',
    localidad: 'Tilcara',
    productos: [
      { nombre: 'Poncho de llama', descripcion: 'Tejido en telar, 1,40 m', precioCentavos: 8500000, stock: 6 },
      { nombre: 'Medias de lana de oveja', descripcion: 'Talle único', precioCentavos: 650000, stock: 40 },
      { nombre: 'Gorro con orejeras', descripcion: 'Lana de llama teñida con tintes naturales', precioCentavos: 1200000, stock: 0 },
      { nombre: 'Camino de mesa', descripcion: 'Guarda andina, 1,80 m', precioCentavos: 2400000, stock: 12 },
    ],
  },
  {
    nombre: 'Productores de Maimará',
    localidad: 'Maimará',
    productos: [
      { nombre: 'Dulce de cayote', descripcion: 'Frasco de 450 g', precioCentavos: 380000, stock: 30 },
      { nombre: 'Queso de cabra', descripcion: 'Horma de 500 g', precioCentavos: 650000, stock: 15 },
      { nombre: 'Papas andinas', descripcion: 'Bolsa mixta de 2 kg', precioCentavos: 420000, stock: 25 },
    ],
  },
]

/** Carga datos de demo solo si la base está vacía. */
export async function sembrarSiVacia(db: Db): Promise<boolean> {
  const { rows } = await db.query<{ cantidad: number }>('SELECT count(*)::int AS cantidad FROM cooperativas')
  if ((rows[0]?.cantidad ?? 0) > 0) return false

  for (const cooperativa of COOPERATIVAS) {
    const creada = await db.query<{ id: number }>(
      'INSERT INTO cooperativas (nombre, localidad) VALUES ($1, $2) RETURNING id',
      [cooperativa.nombre, cooperativa.localidad],
    )
    const cooperativaId = creada.rows[0]!.id
    for (const p of cooperativa.productos) {
      await db.query(
        `INSERT INTO productos (cooperativa_id, nombre, descripcion, precio_centavos, stock)
         VALUES ($1, $2, $3, $4, $5)`,
        [cooperativaId, p.nombre, p.descripcion, p.precioCentavos, p.stock],
      )
    }
  }
  return true
}
