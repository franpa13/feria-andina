import type { Sesion } from '../auth/sesion'
import type { Consultor, Db } from '../db'
import { ErrorApi } from '../errors/ErrorApi'
import type { NuevoPedido } from '../validations/pedidos.validation'
import {
  faltantesDeStock,
  puedeTransicionar,
  siguienteEstado,
  totalEnCentavos,
  type EstadoPedido,
  type ProductoDisponible,
} from './reglas'

export interface ItemPedido {
  productoId: number
  nombre: string
  cantidad: number
  precioUnitarioCentavos: number
}

export interface Pedido {
  id: number
  cooperativaId: number
  cooperativa: string
  comprador: string
  estado: EstadoPedido
  totalCentavos: number
  creadoEn: string
  items: ItemPedido[]
}

type FilaPedido = Omit<Pedido, 'items'>

const SELECT_PEDIDOS = `
  SELECT p.id, p.cooperativa_id AS "cooperativaId", c.nombre AS cooperativa, u.nombre AS comprador,
         p.estado, p.total_centavos AS "totalCentavos", p.creado_en AS "creadoEn"
    FROM pedidos p
    JOIN cooperativas c ON c.id = p.cooperativa_id
    JOIN usuarios u ON u.id = p.comprador_id`

async function adjuntarItems(db: Consultor, filas: FilaPedido[]): Promise<Pedido[]> {
  if (filas.length === 0) return []
  const { rows } = await db.query<ItemPedido & { pedidoId: number }>(
    `SELECT i.pedido_id AS "pedidoId", i.producto_id AS "productoId", pr.nombre, i.cantidad,
            i.precio_unitario_centavos AS "precioUnitarioCentavos"
       FROM pedido_items i JOIN productos pr ON pr.id = i.producto_id
      WHERE i.pedido_id = ANY($1::int[])
      ORDER BY i.id`,
    [filas.map((f) => f.id)],
  )
  return filas.map((fila) => ({
    ...fila,
    creadoEn: new Date(fila.creadoEn).toISOString(),
    items: rows.filter((r) => r.pedidoId === fila.id).map(({ pedidoId: _p, ...item }) => item),
  }))
}

/** De quién son los pedidos que se pueden ver o tocar: una cooperativa o un comprador. */
export type Alcance = { cooperativaId: number } | { compradorId: number }

export function alcanceDeSesion(sesion: Sesion): Alcance {
  return sesion.rol === 'cooperativa' && sesion.cooperativaId !== null
    ? { cooperativaId: sesion.cooperativaId }
    : { compradorId: sesion.usuarioId }
}

function condicionDe(alcance: Alcance): { condicion: string; valor: number } {
  return 'cooperativaId' in alcance
    ? { condicion: 'p.cooperativa_id = $1', valor: alcance.cooperativaId }
    : { condicion: 'p.comprador_id = $1', valor: alcance.compradorId }
}

export async function listarPedidos(db: Db, alcance: Alcance): Promise<Pedido[]> {
  const { condicion, valor } = condicionDe(alcance)
  const { rows } = await db.query<FilaPedido>(`${SELECT_PEDIDOS} WHERE ${condicion} ORDER BY p.id DESC LIMIT 200`, [valor])
  return adjuntarItems(db, rows)
}

export async function obtenerPedido(db: Consultor, alcance: Alcance, id: number): Promise<Pedido> {
  const { condicion, valor } = condicionDe(alcance)
  const { rows } = await db.query<FilaPedido>(`${SELECT_PEDIDOS} WHERE ${condicion} AND p.id = $2`, [valor, id])
  // 404 y no 403: no confirmamos que exista un pedido ajeno.
  if (!rows[0]) throw new ErrorApi(404, 'Pedido no encontrado')
  const [pedido] = await adjuntarItems(db, rows)
  return pedido!
}

/** Bloquea (FOR UPDATE) los productos del pedido para que dos compras simultáneas no vendan el mismo stock. */
async function bloquearProductos(tx: Consultor, nuevo: NuevoPedido): Promise<ProductoDisponible[]> {
  const cooperativa = await tx.query('SELECT 1 FROM cooperativas WHERE id = $1', [nuevo.cooperativaId])
  if (cooperativa.rows.length === 0) throw new ErrorApi(404, 'La cooperativa no existe')

  const ids = nuevo.items.map((i) => i.productoId)
  const { rows } = await tx.query<ProductoDisponible>(
    `SELECT id, nombre, stock, precio_centavos AS "precioCentavos"
       FROM productos
      WHERE id = ANY($1::int[]) AND cooperativa_id = $2 AND activo
      FOR UPDATE`,
    [ids, nuevo.cooperativaId],
  )
  if (rows.length !== ids.length) {
    throw new ErrorApi(422, 'Algún producto no existe, no está activo o es de otra cooperativa')
  }
  return rows
}

function exigirStock(nuevo: NuevoPedido, productos: ProductoDisponible[]): void {
  const faltantes = faltantesDeStock(nuevo.items, productos)
  if (faltantes.length > 0) {
    const detalle = faltantes.map((f) => `${f.nombre}: pediste ${f.pedido}, hay ${f.disponible}`).join('; ')
    throw new ErrorApi(409, `No hay stock suficiente (${detalle})`)
  }
}

async function registrarPedido(
  tx: Consultor,
  compradorId: number,
  nuevo: NuevoPedido,
  productos: ProductoDisponible[],
): Promise<number> {
  const { rows } = await tx.query<{ id: number }>(
    `INSERT INTO pedidos (cooperativa_id, comprador_id, total_centavos) VALUES ($1, $2, $3) RETURNING id`,
    [nuevo.cooperativaId, compradorId, totalEnCentavos(nuevo.items, productos)],
  )
  const pedidoId = rows[0]!.id
  const precios = new Map(productos.map((p) => [p.id, p.precioCentavos]))
  for (const item of nuevo.items) {
    await tx.query(
      `INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario_centavos) VALUES ($1, $2, $3, $4)`,
      [pedidoId, item.productoId, item.cantidad, precios.get(item.productoId)!],
    )
    await tx.query('UPDATE productos SET stock = stock - $1 WHERE id = $2', [item.cantidad, item.productoId])
  }
  return pedidoId
}

export async function crearPedido(db: Db, compradorId: number, nuevo: NuevoPedido): Promise<Pedido> {
  const id = await db.transaccion(async (tx) => {
    const productos = await bloquearProductos(tx, nuevo)
    exigirStock(nuevo, productos)
    return registrarPedido(tx, compradorId, nuevo, productos)
  })
  return obtenerPedido(db, { compradorId }, id)
}

export async function cambiarEstado(db: Db, cooperativaId: number, id: number, nuevo: EstadoPedido): Promise<Pedido> {
  await db.transaccion(async (tx) => {
    const { rows } = await tx.query<{ estado: EstadoPedido }>(
      'SELECT estado FROM pedidos WHERE id = $1 AND cooperativa_id = $2 FOR UPDATE',
      [id, cooperativaId],
    )
    const actual = rows[0]?.estado
    if (!actual) throw new ErrorApi(404, 'Pedido no encontrado')
    if (!puedeTransicionar(actual, nuevo)) {
      const siguiente = siguienteEstado(actual)
      throw new ErrorApi(
        409,
        siguiente
          ? `No se puede pasar de ${actual} a ${nuevo}: el siguiente estado es ${siguiente}`
          : `El pedido ya está ${actual} y no cambia más`,
      )
    }
    await tx.query('UPDATE pedidos SET estado = $1, actualizado_en = now() WHERE id = $2', [nuevo, id])
  })
  return obtenerPedido(db, { cooperativaId }, id)
}
