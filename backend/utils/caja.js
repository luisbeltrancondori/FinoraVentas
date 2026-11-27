async function registerCashMovement(client, {
  turnoId,
  negocioId,
  usuarioId,
  categoria,
  detalle,
  monto,
  compraId = null,
}) {
  const result = await client.query(
    `INSERT INTO caja_movimientos
       (turno_id, sucursal_id, usuario_id, categoria, detalle, monto, compra_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [turnoId, negocioId, usuarioId, categoria, detalle, monto, compraId],
  );
  await client.query(
    `UPDATE turnos_caja t
        SET total_salidas = COALESCE(t.total_egresos_proveedores, 0)
          + COALESCE((
              SELECT SUM(m.monto) FROM caja_movimientos m WHERE m.turno_id = t.id
            ), 0)
      WHERE t.id = $1 AND t.negocio_id = $2`,
    [turnoId, negocioId],
  );
  return result.rows[0];
}

module.exports = { registerCashMovement };
