const { pool } = require('../config/db');
const {
  ApiError,
  getNegocioId,
  requireNumber,
  requireUuid,
  rollback,
  roundMoney,
} = require('../utils/http');
const { registerCashMovement } = require('../utils/caja');

async function current(req, res) {
  const negocioId = await getNegocioId(req);
  const result = await pool.query(
    `SELECT t.*,
            COALESCE(t.total_egresos_proveedores, 0)
              + COALESCE((SELECT SUM(m.monto) FROM caja_movimientos m WHERE m.turno_id = t.id), 0)
                AS total_salidas
       FROM turnos_caja t
      WHERE t.negocio_id = $1 AND UPPER(t.estado) = 'ABIERTA'
      ORDER BY t.fecha_apertura DESC LIMIT 1`,
    [negocioId],
  );
  res.json({ turno: result.rows[0] || null });
}

async function list(req, res) {
  const negocioId = await getNegocioId(req);
  const result = await pool.query(
    `SELECT t.*,
            COALESCE(t.total_egresos_proveedores, 0)
              + COALESCE((SELECT SUM(m.monto) FROM caja_movimientos m WHERE m.turno_id = t.id), 0)
                AS total_salidas,
            COALESCE(u.nombre, 'Usuario no disponible') AS usuario_nombre
       FROM turnos_caja t
       LEFT JOIN pos_users u ON u.id = t.usuario_id
      WHERE t.negocio_id = $1
      ORDER BY t.fecha_apertura DESC`,
    [negocioId],
  );
  res.json(result.rows);
}

async function open(req, res) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const negocioId = await getNegocioId(req, client);
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1)::bigint)', [negocioId]);
    const activeTurn = await client.query(
      `SELECT id FROM turnos_caja
        WHERE negocio_id = $1 AND UPPER(estado) = 'ABIERTA'
        LIMIT 1 FOR UPDATE`,
      [negocioId],
    );
    if (activeTurn.rowCount) throw new ApiError(409, 'Ya existe un turno de caja abierto para este negocio.');

    const amount = requireNumber(req.body.monto_inicial ?? req.body.openingAmount ?? 0, 'monto_inicial');
    const result = await client.query(
      `INSERT INTO turnos_caja (negocio_id, usuario_id, monto_inicial, estado)
       VALUES ($1, $2, $3, 'ABIERTA') RETURNING *`,
      [negocioId, req.user.id, amount],
    );
    await client.query('COMMIT');
    res.status(201).json({ turno: result.rows[0] });
  } catch (error) {
    await rollback(client);
    throw error;
  } finally {
    client.release();
  }
}

async function close(req, res) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const negocioId = await getNegocioId(req, client);
    const turnId = req.body.turno_id ? requireUuid(req.body.turno_id, 'turno_id') : null;
    const turnResult = await client.query(
      `SELECT * FROM turnos_caja
        WHERE negocio_id = $1 AND UPPER(estado) = 'ABIERTA'
          AND ($2::uuid IS NULL OR id = $2)
        ORDER BY fecha_apertura DESC LIMIT 1 FOR UPDATE`,
      [negocioId, turnId],
    );
    if (!turnResult.rowCount) throw new ApiError(404, 'No hay un turno abierto para cerrar.');

    const amount = requireNumber(
      req.body.monto_real_contado ?? req.body.monto_final,
      'monto_real_contado',
    );
    const turn = turnResult.rows[0];
    const exitsResult = await client.query(
      `SELECT COALESCE(t.total_egresos_proveedores, 0)
                + COALESCE(SUM(m.monto), 0) AS total_salidas
         FROM turnos_caja t
         LEFT JOIN caja_movimientos m ON m.turno_id = t.id
        WHERE t.id = $1
        GROUP BY t.id`,
      [turn.id],
    );
    const totalSalidas = Number(exitsResult.rows[0].total_salidas || 0);
    const expected = Number(turn.monto_inicial)
      + Number(turn.total_efectivo_esperado || 0)
      - totalSalidas;
    const result = await client.query(
      `UPDATE turnos_caja
          SET total_salidas = $3, monto_real_contado = $1, diferencia = $2,
              fecha_cierre = NOW(), estado = 'CERRADO'
        WHERE id = $4 AND negocio_id = $5 RETURNING *`,
      [amount, roundMoney(amount - expected), totalSalidas, turn.id, negocioId],
    );
    await client.query('COMMIT');
    res.json({ turno: result.rows[0], efectivo_esperado: roundMoney(expected) });
  } catch (error) {
    await rollback(client);
    throw error;
  } finally {
    client.release();
  }
}

async function currentMovements(req, res) {
  const negocioId = await getNegocioId(req);
  const turnResult = await pool.query(
    `SELECT id FROM turnos_caja
      WHERE negocio_id = $1 AND UPPER(estado) = 'ABIERTA'
      ORDER BY fecha_apertura DESC LIMIT 1`,
    [negocioId],
  );
  if (!turnResult.rowCount) {
    res.json({ movimientos: [] });
    return;
  }
  const result = await pool.query(
    `SELECT m.id, m.creado_en, m.categoria, m.detalle, m.monto,
            COALESCE(u.nombre, 'Usuario no disponible') AS usuario_nombre
       FROM caja_movimientos m
       LEFT JOIN pos_users u ON u.id = m.usuario_id
      WHERE m.turno_id = $1 AND m.sucursal_id = $2
      ORDER BY m.creado_en DESC, m.id DESC`,
    [turnResult.rows[0].id, negocioId],
  );
  res.json({ movimientos: result.rows });
}

async function createMovement(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const categoria = typeof body.categoria === 'string' ? body.categoria.trim() : '';
  const detalle = typeof body.detalle === 'string' ? body.detalle.trim() : '';
  const monto = requireNumber(body.monto, 'monto', { min: Number.EPSILON });
  if (!categoria || categoria.length > 100) {
    throw new ApiError(400, 'La categoría es obligatoria y admite hasta 100 caracteres.');
  }
  if (!detalle || detalle.length > 300) {
    throw new ApiError(400, 'El detalle es obligatorio y admite hasta 300 caracteres.');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const negocioId = await getNegocioId(req, client);
    const turnResult = await client.query(
      `SELECT id FROM turnos_caja
        WHERE negocio_id = $1 AND UPPER(estado) = 'ABIERTA'
        ORDER BY fecha_apertura DESC LIMIT 1 FOR UPDATE`,
      [negocioId],
    );
    if (!turnResult.rowCount) throw new ApiError(409, 'Debes tener un turno abierto para registrar una salida.');
    const movimiento = await registerCashMovement(client, {
      turnoId: turnResult.rows[0].id,
      negocioId,
      usuarioId: req.user.id,
      categoria,
      detalle,
      monto,
    });
    await client.query('COMMIT');
    res.status(201).json({ movimiento });
  } catch (error) {
    await rollback(client);
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { close, createMovement, current, currentMovements, list, open };
