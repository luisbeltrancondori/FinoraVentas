const { pool } = require('../config/db');
const { ApiError, requireUuid } = require('../utils/http');

function readPrice(value, field) {
  if (value === undefined || value === '') return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new ApiError(400, `${field} debe ser un precio válido en Bs.`);
  }
  return parsed;
}

function readFlag(value, field) {
  if (value === undefined || value === '') return false;
  if (value === 'true' || value === '1') return true;
  if (value === 'false' || value === '0') return false;
  throw new ApiError(400, `${field} debe ser true o false.`);
}

function readBrandIds(query) {
  const values = [
    ...(Array.isArray(query.marca) ? query.marca : query.marca ? [query.marca] : []),
    ...(Array.isArray(query.marcas) ? query.marcas : query.marcas ? [query.marcas] : []),
  ].flatMap((value) => String(value).split(','))
    .map((value) => value.trim())
    .filter(Boolean);
  if (values.length > 30 || values.some((value) => value.length > 100)) {
    throw new ApiError(400, 'La selección de marcas no es válida.');
  }
  return [...new Set(values)];
}

async function findPublicStoreBusiness(client = pool) {
  const configuredBusinessId = process.env.PUBLIC_STORE_BUSINESS_ID;
  const requestedBusinessId = configuredBusinessId || '';

  let business;
  if (requestedBusinessId) {
    const businessId = requireUuid(requestedBusinessId, 'negocio_id');
    const result = await client.query(
      'SELECT id, nombre, nit, direccion, telefono FROM negocios WHERE id = $1',
      [businessId],
    );
    business = result.rows[0];
  } else {
    const result = await client.query(
      `SELECT id, nombre, nit, direccion, telefono
         FROM negocios
        WHERE LOWER(BTRIM(nombre)) = LOWER($1)
        ORDER BY creado_en, id
        LIMIT 2`,
      ['Tienda Forty'],
    );
    if (result.rowCount > 1) {
      throw new ApiError(503, 'Hay más de una tienda llamada Tienda Forty. Configura PUBLIC_STORE_BUSINESS_ID.');
    }
    business = result.rows[0];
  }

  if (!business) throw new ApiError(404, 'No se encontró la tienda pública configurada.');
  return business;
}

async function catalog(_req, res) {
  const req = _req;
  const business = await findPublicStoreBusiness();
  const offerConfigResult = await pool.query(
    `SELECT ofertas_hasta,
            (ofertas_hasta IS NULL OR ofertas_hasta > NOW()) AS ofertas_activas
       FROM public.configuracion_tienda_publica
      WHERE negocio_id = $1`,
    [business.id],
  );
  const offerConfig = offerConfigResult.rows[0] || { ofertas_hasta: null, ofertas_activas: true };

  const categoryId = req.query.categoria_id
    ? requireUuid(req.query.categoria_id, 'categoria_id')
    : null;
  const brandIds = readBrandIds(req.query);
  const priceMin = readPrice(req.query.precio_min, 'precio_min');
  const priceMax = readPrice(req.query.precio_max, 'precio_max');
  if (priceMin !== null && priceMax !== null && priceMin > priceMax) {
    throw new ApiError(400, 'El precio mínimo no puede ser mayor que el precio máximo.');
  }
  const inStock = readFlag(req.query.disponible, 'disponible');
  const onlyOffers = readFlag(req.query.oferta, 'oferta');
  const search = String(req.query.q || '').trim();
  if (search.length > 150) throw new ApiError(400, 'La búsqueda no puede superar 150 caracteres.');
  const sort = String(req.query.sort || '');
  const orderBy = {
    precio_menor: 'precio_efectivo ASC, p.nombre ASC',
    precio_mayor: 'precio_efectivo DESC, p.nombre ASC',
    nombre: 'p.nombre ASC',
    recientes: 'p.creado_en DESC, p.nombre ASC',
  }[sort] || '(CASE WHEN $2::boolean THEN p.en_oferta ELSE FALSE END) DESC, c.nombre NULLS LAST, p.nombre';

  const brandFacets = await pool.query(
    `SELECT m.id, m.nombre, COUNT(p.id)::int AS productos
       FROM productos p
       JOIN marcas m ON m.id = p.marca_id AND m.negocio_id = p.negocio_id
      WHERE p.negocio_id = $1
        AND p.activo IS DISTINCT FROM FALSE
        AND ($2::uuid IS NULL OR p.categoria_id = $2)
      GROUP BY m.id, m.nombre
      ORDER BY m.nombre`,
    [business.id, categoryId],
  );
  const products = await pool.query(
    `SELECT p.id, p.nombre, p.codigo_barras, p.imagen_url,
            CASE WHEN COALESCE(cardinality(p.imagenes), 0) > 0
                 THEN p.imagenes
                 ELSE ARRAY_REMOVE(ARRAY[p.imagen_url], NULL)
            END AS imagenes,
            p.descripcion_larga, p.especificaciones,
            p.precio_venta,
            CASE WHEN $2::boolean THEN p.en_oferta ELSE FALSE END AS en_oferta,
            CASE WHEN $2::boolean THEN p.precio_oferta ELSE NULL END AS precio_oferta,
            p.stock_actual,
            COALESCE(CASE WHEN $2::boolean AND p.en_oferta THEN p.precio_oferta END, p.precio_venta) AS precio_efectivo,
            p.presentacion_id, ps.nombre AS presentacion_nombre,
            p.categoria_id, c.nombre AS categoria_nombre,
            p.marca_id, m.nombre AS marca_nombre
       FROM productos p
       LEFT JOIN categorias c
         ON c.id = p.categoria_id AND c.negocio_id = p.negocio_id
       LEFT JOIN presentaciones ps
         ON ps.id = p.presentacion_id AND ps.negocio_id = p.negocio_id
       LEFT JOIN marcas m
         ON m.id = p.marca_id AND m.negocio_id = p.negocio_id
      WHERE p.negocio_id = $1
        AND p.activo IS DISTINCT FROM FALSE
        AND ($3::uuid IS NULL OR p.categoria_id = $3)
        AND (CARDINALITY($4::text[]) = 0 OR p.marca_id::text = ANY($4::text[]))
        AND ($5::numeric IS NULL OR COALESCE(CASE WHEN $2::boolean AND p.en_oferta THEN p.precio_oferta END, p.precio_venta) >= $5)
        AND ($6::numeric IS NULL OR COALESCE(CASE WHEN $2::boolean AND p.en_oferta THEN p.precio_oferta END, p.precio_venta) <= $6)
        AND (NOT $7::boolean OR p.stock_actual > 0)
        AND (NOT $8::boolean OR ($2::boolean AND p.en_oferta = TRUE))
        AND ($9 = '' OR p.nombre ILIKE '%' || $9 || '%' OR p.codigo_barras ILIKE '%' || $9 || '%')
      ORDER BY ${orderBy}`,
    [
      business.id, offerConfig.ofertas_activas, categoryId, brandIds,
      priceMin, priceMax, inStock, onlyOffers, search,
    ],
  );

  const deadlineTime = offerConfig.ofertas_hasta
    ? new Date(offerConfig.ofertas_hasta).getTime()
    : null;
  const maxAge = Number.isFinite(deadlineTime)
    ? Math.max(0, Math.min(60, Math.floor((deadlineTime - Date.now()) / 1000)))
    : 60;
  res.set('Cache-Control', `public, max-age=${maxAge}, must-revalidate`);
  res.json({
    negocio: business,
    ofertas_hasta: offerConfig.ofertas_hasta,
    marcas: brandFacets.rows,
    productos: products.rows,
  });
}

async function createContactMessage(req, res) {
  const { nombre, email, mensaje } = req.body || {};
  if (typeof nombre !== 'string' || !nombre.trim() || nombre.trim().length > 150) {
    throw new ApiError(400, 'Ingresa tu nombre (máximo 150 caracteres).');
  }
  if (typeof email !== 'string' || email.trim().length > 254
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    throw new ApiError(400, 'Ingresa un correo electrónico válido.');
  }
  if (typeof mensaje !== 'string' || !mensaje.trim() || mensaje.trim().length > 5000) {
    throw new ApiError(400, 'Escribe tu mensaje (máximo 5000 caracteres).');
  }

  const result = await pool.query(
    `INSERT INTO public.contactos_mensajes (nombre, email, mensaje)
     VALUES ($1, $2, $3)
     RETURNING id, fecha_creacion`,
    [nombre.trim(), email.trim().toLowerCase(), mensaje.trim()],
  );
  res.status(201).json({
    success: true,
    message: 'Tu mensaje fue enviado correctamente.',
    contacto: result.rows[0],
  });
}

module.exports = { catalog, createContactMessage, findPublicStoreBusiness };
