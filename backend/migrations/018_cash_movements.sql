ALTER TABLE public.turnos_caja
  ADD COLUMN IF NOT EXISTS total_salidas NUMERIC(10,2) NOT NULL DEFAULT 0;

UPDATE public.turnos_caja
   SET total_salidas = COALESCE(total_egresos_proveedores, 0)
 WHERE total_salidas = 0
   AND COALESCE(total_egresos_proveedores, 0) > 0;

CREATE TABLE IF NOT EXISTS public.caja_movimientos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  turno_id UUID NOT NULL REFERENCES public.turnos_caja(id) ON DELETE RESTRICT,
  sucursal_id UUID NOT NULL REFERENCES public.negocios(id) ON DELETE CASCADE,
  usuario_id UUID REFERENCES public.pos_users(id) ON DELETE SET NULL,
  categoria VARCHAR(100) NOT NULL,
  detalle VARCHAR(300) NOT NULL,
  monto NUMERIC(10,2) NOT NULL CHECK (monto > 0),
  compra_id UUID REFERENCES public.compras(id) ON DELETE SET NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS caja_movimientos_turno_fecha_idx
  ON public.caja_movimientos (turno_id, creado_en DESC);

CREATE INDEX IF NOT EXISTS caja_movimientos_sucursal_fecha_idx
  ON public.caja_movimientos (sucursal_id, creado_en DESC);
