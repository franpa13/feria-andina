-- Esquema de Feria Andina. Es idempotente: se puede correr en cada arranque.

CREATE TABLE IF NOT EXISTS cooperativas (
  id         SERIAL PRIMARY KEY,
  nombre     TEXT NOT NULL UNIQUE,
  localidad  TEXT NOT NULL,
  creada_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS usuarios (
  id              SERIAL PRIMARY KEY,
  email           TEXT NOT NULL UNIQUE,
  nombre          TEXT NOT NULL,
  rol             TEXT NOT NULL CHECK (rol IN ('cooperativa', 'comprador')),
  password_hash   TEXT NOT NULL,
  cooperativa_id  INTEGER REFERENCES cooperativas(id),
  CHECK ((rol = 'cooperativa') = (cooperativa_id IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS productos (
  id               SERIAL PRIMARY KEY,
  cooperativa_id   INTEGER NOT NULL REFERENCES cooperativas(id),
  nombre           TEXT NOT NULL,
  descripcion      TEXT NOT NULL DEFAULT '',
  precio_centavos  INTEGER NOT NULL CHECK (precio_centavos > 0),
  stock            INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  activo           BOOLEAN NOT NULL DEFAULT true,
  creado_en        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS productos_cooperativa_idx ON productos (cooperativa_id, activo);

CREATE TABLE IF NOT EXISTS pedidos (
  id              SERIAL PRIMARY KEY,
  cooperativa_id  INTEGER NOT NULL REFERENCES cooperativas(id),
  comprador_id    INTEGER NOT NULL REFERENCES usuarios(id),
  estado          TEXT NOT NULL DEFAULT 'recibido' CHECK (estado IN ('recibido', 'preparado', 'entregado')),
  total_centavos  INTEGER NOT NULL CHECK (total_centavos > 0),
  creado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pedidos_cooperativa_idx ON pedidos (cooperativa_id);

CREATE TABLE IF NOT EXISTS pedido_items (
  id                        SERIAL PRIMARY KEY,
  pedido_id                 INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  producto_id               INTEGER NOT NULL REFERENCES productos(id),
  cantidad                  INTEGER NOT NULL CHECK (cantidad > 0),
  precio_unitario_centavos  INTEGER NOT NULL CHECK (precio_unitario_centavos > 0),
  UNIQUE (pedido_id, producto_id)
);
