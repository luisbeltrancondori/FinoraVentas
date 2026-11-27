import { useEffect, useMemo, useState } from 'react';
import {
  Filter, LoaderCircle, MapPin, MessageCircle, PackageOpen,
  Plus, Search, ShoppingCart, UserRound, X,
} from 'lucide-react';
import {
  Link, NavLink, useLocation, useNavigate, useParams, useSearchParams,
} from 'react-router-dom';
import { api, assetUrl } from '../api.js';
import { useCart } from '../contexts/CartContext.jsx';
import CartDrawer from './CartDrawer.jsx';
import HeroCarousel from './HeroCarousel.jsx';
import OfferCountdown from './OfferCountdown.jsx';
import ProductDetailModal from './ProductDetailModal.jsx';
import SeoMetadata from './SeoMetadata.jsx';
import logo from '../assets/TiendaForty-logo-600.png';

const SHOP_WHATSAPP = '59162108877';
const currency = new Intl.NumberFormat('es-BO', {
  style: 'currency',
  currency: 'BOB',
  minimumFractionDigits: 2,
});

function slugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function ProductCard({ product, returnTo }) {
  const { addItem } = useCart();
  const regularPrice = Number(product.precio_venta) || 0;
  const offerPrice = Number(product.precio_oferta);
  const hasOfferPrice = product.precio_oferta !== null
    && product.precio_oferta !== undefined
    && product.precio_oferta !== '';
  const onOffer = product.en_oferta === true
    && hasOfferPrice
    && Number.isFinite(offerPrice)
    && offerPrice >= 0
    && offerPrice < regularPrice;
  const discount = onOffer ? Math.round((1 - offerPrice / regularPrice) * 100) : 0;
  const image = product.imagen_url ? assetUrl(product.imagen_url) : '';
  const message = encodeURIComponent(`Hola, quisiera consultar disponibilidad de ${product.nombre}.`);
  const inStock = Number(product.stock_actual) > 0;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-emerald-100 hover:shadow-lg hover:shadow-emerald-950/5">
      <div className="relative flex h-48 w-full items-center justify-center overflow-hidden bg-slate-50">
        {onOffer && <span className="absolute left-3 top-3 z-10 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold tracking-wide text-emerald-800">-{discount}% OFF</span>}
        <Link to={`/producto/${product.id}/${slugify(product.nombre)}`} state={{ returnTo }} aria-label={`Ver detalles de ${product.nombre}`} className="grid h-full w-full place-items-center focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500">
          {image
            ? <img src={image} alt={product.nombre} loading="lazy" decoding="async" className="h-full w-full object-contain" />
            : <PackageOpen size={42} strokeWidth={1.3} className="text-slate-300" />}
        </Link>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-400">{product.categoria_nombre || 'Tienda Forty'}</span>
          {product.presentacion_nombre && <span className="truncate text-[10px] text-slate-400">{product.presentacion_nombre}</span>}
        </div>
        <Link to={`/producto/${product.id}/${slugify(product.nombre)}`} state={{ returnTo }} className="min-h-10 text-left text-sm font-bold leading-5 text-slate-800 hover:text-emerald-700">{product.nombre}</Link>
        <div className="mt-3 min-h-[48px]">
          {onOffer && <p className="text-xs text-slate-400 line-through">{currency.format(regularPrice)}</p>}
          <p className={`font-bold ${onOffer ? 'text-xl text-emerald-700' : 'text-lg text-slate-800'}`}>{currency.format(onOffer ? offerPrice : regularPrice)}</p>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => addItem(product)}
            disabled={!inStock}
            aria-label={`Agregar ${product.nombre} al carrito`}
            className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-2 text-[10px] font-bold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:px-3 sm:text-xs"
          >
            <Plus size={15} /> Agregar
          </button>
          <a
            href={`https://wa.me/${SHOP_WHATSAPP}?text=${message}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2 text-[10px] font-bold text-emerald-800 transition hover:bg-emerald-100 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 sm:gap-2 sm:px-3 sm:text-xs"
          >
            <MessageCircle size={15} /> Consultar
          </a>
        </div>
      </div>
    </article>
  );
}

function ProductSection({ title, description, products, emptyText, featured = false, returnTo }) {
  if (!products.length && !featured) return null;
  return (
    <section className="scroll-mt-32">
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{title}</h2>
          <span className="mt-2 block h-1 w-12 rounded-full bg-emerald-500" />
          <p className="mt-2 text-xs text-slate-500">{description}</p>
        </div>
        {products.length > 0 && <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-semibold text-slate-500">{products.length} productos</span>}
      </div>
      {products.length
        ? <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{products.map((product) => <ProductCard key={product.id} product={product} returnTo={returnTo} />)}</div>
        : <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-400">{emptyText}</div>}
    </section>
  );
}

export default function Storefront() {
  const { itemCount, syncCatalogProducts } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const { categoryId, productId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categoryCatalog, setCategoryCatalog] = useState(null);
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [categoryError, setCategoryError] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [brandSearch, setBrandSearch] = useState('');
  const [priceDraft, setPriceDraft] = useState({ min: '', max: '' });
  const [banners, setBanners] = useState([]);
  const [offersDeadline, setOffersDeadline] = useState(undefined);
  const [offersEnded, setOffersEnded] = useState(false);
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bannersLoading, setBannersLoading] = useState(true);
  const [error, setError] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const query = searchParams.get('q') || '';
  const filterQuery = searchParams.toString();
  const selectedBrands = searchParams.getAll('marca');
  const minimumPrice = searchParams.get('precio_min') || '';
  const maximumPrice = searchParams.get('precio_max') || '';
  const stockOnly = searchParams.get('disponible') === 'true';
  const offersOnly = searchParams.get('oferta') === 'true';
  const sortBy = searchParams.get('sort') || '';

  useEffect(() => {
    let active = true;
    api('/api/public/catalogo', { cache: 'no-store' })
      .then((result) => {
        if (!Array.isArray(result.productos)) throw new Error('El catálogo recibido tiene un formato no válido.');
        if (active) {
          setProducts(result.productos);
          setBusiness(result.negocio || null);
          setOffersDeadline(result.ofertas_hasta || null);
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setPriceDraft({ min: minimumPrice, max: maximumPrice });
  }, [minimumPrice, maximumPrice]);

  useEffect(() => {
    if (!categoryId) {
      setCategoryCatalog(null);
      setCategoryError('');
      setCategoryLoading(false);
      return undefined;
    }
    let active = true;
    const params = new URLSearchParams(filterQuery);
    params.set('categoria_id', categoryId);
    setCategoryLoading(true);
    setCategoryError('');
    api(`/api/public/catalogo?${params.toString()}`, { cache: 'no-store' })
      .then((result) => {
        if (!Array.isArray(result.productos) || !Array.isArray(result.marcas)) {
          throw new Error('La respuesta de filtros de categoría no es válida.');
        }
        if (active) setCategoryCatalog(result);
      })
      .catch((requestError) => {
        if (active) setCategoryError(requestError.message);
      })
      .finally(() => {
        if (active) setCategoryLoading(false);
      });
    return () => { active = false; };
  }, [categoryId, filterQuery]);

  useEffect(() => {
    let active = true;
    api('/api/banners')
      .then((bannerRows) => {
        if (!Array.isArray(bannerRows)) throw new Error('La lista de banners recibida no es válida.');
        if (active) setBanners(bannerRows);
      })
      .catch((requestError) => {
        console.error('No se pudieron cargar las promociones de la tienda:', requestError);
        if (active) setBanners([]);
      })
      .finally(() => {
        if (active) setBannersLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!offersDeadline) {
      setOffersEnded(false);
      return undefined;
    }
    const deadlineTime = new Date(offersDeadline).getTime();
    if (!Number.isFinite(deadlineTime) || deadlineTime <= Date.now()) {
      setOffersEnded(true);
      return undefined;
    }
    setOffersEnded(false);
    let timer;
    const updateDeadline = () => {
      const remaining = deadlineTime - Date.now();
      if (remaining <= 0) {
        setOffersEnded(true);
        return;
      }
      timer = window.setTimeout(updateDeadline, Math.min(remaining, 2147483647));
    };
    timer = window.setTimeout(
      updateDeadline,
      Math.min(deadlineTime - Date.now(), 2147483647),
    );
    return () => window.clearTimeout(timer);
  }, [offersDeadline]);

  const categories = useMemo(() => {
    const byId = new Map();
    products.forEach((product) => {
      if (product.categoria_id && product.categoria_nombre) {
        byId.set(String(product.categoria_id), {
          id: product.categoria_id,
          nombre: product.categoria_nombre,
        });
      }
    });
    return [...byId.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }, [products]);
  const activeCategory = categories.find((item) => String(item.id) === categoryId);
  const deadlineTime = offersDeadline ? new Date(offersDeadline).getTime() : null;
  const offersAreActive = !offersEnded
    && (!offersDeadline || (Number.isFinite(deadlineTime) && deadlineTime > Date.now()));
  const productsForCart = useMemo(() => (
    offersAreActive
      ? products
      : products.map((product) => ({ ...product, en_oferta: false, precio_oferta: null }))
  ), [offersAreActive, products]);

  useEffect(() => {
    syncCatalogProducts(productsForCart, offersAreActive);
  }, [offersAreActive, productsForCart, syncCatalogProducts]);

  const locallyFilteredProducts = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return productsForCart.filter((product) => {
      const matchesSearch = !search
        || `${product.nombre} ${product.codigo_barras || ''} ${product.categoria_nombre || ''}`.toLocaleLowerCase().includes(search);
      const matchesCategory = !categoryId || String(product.categoria_id) === categoryId;
      return matchesSearch && matchesCategory;
    });
  }, [categoryId, productsForCart, query]);
  const filteredProducts = categoryId
    ? (categoryCatalog?.productos || [])
    : locallyFilteredProducts;

  const offers = filteredProducts.filter((product) => (
    offersAreActive
    &&
    product.en_oferta === true
    && product.precio_oferta !== null
    && product.precio_oferta !== undefined
    && product.precio_oferta !== ''
    && Number(product.precio_oferta) < Number(product.precio_venta)
  ));
  const regularProducts = filteredProducts.filter((product) => !offers.includes(product));
  const selectedProduct = productId
    ? productsForCart.find((product) => product.id === productId) || null
    : null;
  const returnTo = `${location.pathname}${location.search}`;
  const closeProduct = () => navigate(location.state?.returnTo || '/', {
    replace: !location.state?.returnTo,
  });
  const updateQuery = (value) => {
    const nextParams = new URLSearchParams(searchParams);
    if (value) nextParams.set('q', value);
    else nextParams.delete('q');
    setSearchParams(nextParams, { replace: true });
  };
  const categoryPath = activeCategory
    ? `/categoria/${activeCategory.id}/${slugify(activeCategory.nombre)}`
    : '/';
  const metadataTitle = selectedProduct
    ? `${selectedProduct.nombre} | Tienda Forty`
    : categoryId
      ? `${activeCategory?.nombre || 'Categoría'} | Catálogo de Tienda Forty`
      : query.trim()
        ? `Resultados para ${query.trim()} | Tienda Forty`
        : 'Tienda Forty | Ofertas y catálogo de productos';
  const productDescription = selectedProduct?.descripcion_larga
    || selectedProduct?.especificaciones
    || `Consulta precio, disponibilidad y detalles de ${selectedProduct?.nombre || 'este producto'} en Tienda Forty.`;
  const metadataDescription = (selectedProduct
    ? productDescription
    : activeCategory
      ? `Explora productos de ${activeCategory.nombre} disponibles en Tienda Forty.`
      : query.trim()
        ? `Resultados del catálogo de Tienda Forty para ${query.trim()}.`
        : 'Explora el catálogo, las ofertas y los productos para tu hogar en Tienda Forty.')
    .replace(/\s+/g, ' ')
    .slice(0, 160);
  const invalidPublicResource = (categoryId && !activeCategory && !loading)
    || (productId && !selectedProduct && !loading);
  const robots = query.trim() || invalidPublicResource
    ? 'noindex,follow'
    : 'index,follow,max-image-preview:large';
  const canonicalPath = selectedProduct
    ? `/producto/${selectedProduct.id}/${slugify(selectedProduct.nombre)}`
    : categoryPath;
  const metadataImage = selectedProduct?.imagen_url
    ? assetUrl(selectedProduct.imagen_url)
    : banners[0]?.imagen_url
      ? assetUrl(banners[0].imagen_url)
      : logo;
  const pageHeading = categoryId
    ? activeCategory ? `Productos de ${activeCategory.nombre}` : 'Categoría no disponible'
    : query.trim()
      ? `Resultados para “${query.trim()}”`
      : 'Tienda Forty: productos para tu hogar';
  const pageSubheading = categoryId
    ? 'Encuentra productos disponibles en esta categoría.'
    : query.trim()
      ? 'Productos disponibles que coinciden con tu búsqueda.'
      : 'Descubre productos esenciales, ofertas y novedades para tu hogar.';
  const whatsappLink = `https://wa.me/${SHOP_WHATSAPP}?text=${encodeURIComponent('Hola, quisiera información sobre Tienda Forty.')}`;
  const categoryBrands = categoryCatalog?.marcas || [];
  const visibleBrands = categoryBrands.filter((brand) => (
    brand.nombre.toLocaleLowerCase().includes(brandSearch.trim().toLocaleLowerCase())
  ));
  const activeFilterCount = selectedBrands.length
    + Number(Boolean(minimumPrice))
    + Number(Boolean(maximumPrice))
    + Number(stockOnly)
    + Number(offersOnly)
    + Number(Boolean(sortBy));
  const setStoreFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (key === 'marca') {
      next.delete('marca');
      value.forEach((brandId) => next.append('marca', brandId));
    } else if (value === '' || value === false || value == null) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    setSearchParams(next, { replace: true });
  };
  const applyPriceRange = (event) => {
    event.preventDefault();
    const min = priceDraft.min.trim();
    const max = priceDraft.max.trim();
    if (min && max && Number(min) > Number(max)) return;
    const next = new URLSearchParams(searchParams);
    if (min) next.set('precio_min', min);
    else next.delete('precio_min');
    if (max) next.set('precio_max', max);
    else next.delete('precio_max');
    setSearchParams(next, { replace: true });
  };
  const clearCategoryFilters = () => {
    const next = new URLSearchParams(searchParams);
    ['marca', 'precio_min', 'precio_max', 'disponible', 'oferta', 'sort'].forEach((key) => next.delete(key));
    setSearchParams(next, { replace: true });
  };
  const filterPanel = (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <section>
        <h2 className="text-sm font-bold text-slate-900">Marca</h2>
        {categoryBrands.length > 6 && <label className="relative mt-3 block">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={brandSearch} onChange={(event) => setBrandSearch(event.target.value)} placeholder="Buscar marca" aria-label="Buscar marca" className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-emerald-500" />
        </label>}
        <div className="mt-2 max-h-52 space-y-1 overflow-y-auto">
          {visibleBrands.map((brand) => <label key={brand.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-1 py-1.5 text-xs text-slate-600 hover:bg-slate-50">
            <input type="checkbox" checked={selectedBrands.includes(String(brand.id))} onChange={(event) => {
              const nextBrands = event.target.checked
                ? [...selectedBrands, String(brand.id)]
                : selectedBrands.filter((id) => id !== String(brand.id));
              setStoreFilter('marca', [...new Set(nextBrands)]);
            }} className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
            <span className="min-w-0 flex-1 truncate">{brand.nombre}</span>
            <span className="text-[10px] text-slate-400">{brand.productos}</span>
          </label>)}
          {!visibleBrands.length && <p className="py-2 text-xs text-slate-400">No hay marcas disponibles.</p>}
        </div>
      </section>
      <form onSubmit={applyPriceRange} className="border-t border-slate-100 pt-4">
        <h2 className="text-sm font-bold text-slate-900">Rango de precios (Bs)</h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="text-[10px] font-semibold text-slate-500">Mínimo
            <input type="number" min="0" step="0.01" value={priceDraft.min} onChange={(event) => setPriceDraft((draft) => ({ ...draft, min: event.target.value }))} className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs outline-none focus:border-emerald-500" />
          </label>
          <label className="text-[10px] font-semibold text-slate-500">Máximo
            <input type="number" min="0" step="0.01" value={priceDraft.max} onChange={(event) => setPriceDraft((draft) => ({ ...draft, max: event.target.value }))} className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs outline-none focus:border-emerald-500" />
          </label>
        </div>
        {priceDraft.min && priceDraft.max && Number(priceDraft.min) > Number(priceDraft.max) && <p className="mt-2 text-[10px] text-rose-600">El mínimo no puede superar el máximo.</p>}
        <div className="mt-3 flex gap-2">
          <button type="submit" disabled={Boolean(priceDraft.min && priceDraft.max && Number(priceDraft.min) > Number(priceDraft.max))} className="min-h-9 flex-1 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50">Aplicar</button>
          <button type="button" onClick={() => { setPriceDraft({ min: '', max: '' }); const next = new URLSearchParams(searchParams); next.delete('precio_min'); next.delete('precio_max'); setSearchParams(next, { replace: true }); }} className="min-h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50">Limpiar</button>
        </div>
      </form>
      <section className="space-y-3 border-t border-slate-100 pt-4">
        <h2 className="text-sm font-bold text-slate-900">Disponibilidad</h2>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
          <input type="checkbox" checked={stockOnly} onChange={(event) => setStoreFilter('disponible', event.target.checked ? 'true' : '')} className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
          En stock / disponibles
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
          <input type="checkbox" checked={offersOnly} onChange={(event) => setStoreFilter('oferta', event.target.checked ? 'true' : '')} className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
          En oferta
        </label>
      </section>
    </div>
  );
  const activeChips = (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {selectedBrands.map((brandId) => {
        const brand = categoryBrands.find((item) => String(item.id) === brandId);
        return <button key={brandId} type="button" onClick={() => setStoreFilter('marca', selectedBrands.filter((id) => id !== brandId))} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800">{brand?.nombre || 'Marca'} <X size={12} /></button>;
      })}
      {minimumPrice && <button type="button" onClick={() => setStoreFilter('precio_min', '')} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-700">Desde Bs {minimumPrice} <X size={12} /></button>}
      {maximumPrice && <button type="button" onClick={() => setStoreFilter('precio_max', '')} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-700">Hasta Bs {maximumPrice} <X size={12} /></button>}
      {stockOnly && <button type="button" onClick={() => setStoreFilter('disponible', '')} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-700">En stock <X size={12} /></button>}
      {offersOnly && <button type="button" onClick={() => setStoreFilter('oferta', '')} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-700">En oferta <X size={12} /></button>}
      {sortBy && <button type="button" onClick={() => setStoreFilter('sort', '')} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-700">Orden aplicado <X size={12} /></button>}
      {activeFilterCount > 0 && <button type="button" onClick={clearCategoryFilters} className="px-2 py-1 text-[11px] font-bold text-rose-600 hover:text-rose-700">Limpiar todo</button>}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <SeoMetadata
        title={metadataTitle}
        description={metadataDescription}
        canonicalPath={canonicalPath}
        robots={robots}
        image={metadataImage}
        type={selectedProduct ? 'product' : 'website'}
      />
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/95 shadow-sm shadow-slate-900/[0.03] backdrop-blur">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <Link to="/" aria-label="Tienda Forty, inicio" className="flex shrink-0 items-center">
            <img src={logo} alt="Tienda Forty Hogar" width="600" height="300" className="h-10 w-auto object-contain" />
          </Link>
          <nav aria-label="Navegación de la tienda" className="order-3 flex w-full items-center justify-center gap-1 border-t border-slate-100 pt-2 lg:order-2 lg:w-auto lg:border-0 lg:pt-0">
            <NavLink to="/" end className={({ isActive }) => `rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${isActive ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-700'}`}>Inicio</NavLink>
            <NavLink to="/nosotros" className={({ isActive }) => `rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${isActive ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-700'}`}>Sobre Nosotros</NavLink>
            <NavLink to="/contacto" className={({ isActive }) => `rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${isActive ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-700'}`}>Contáctanos</NavLink>
          </nav>
          <div className="order-2 flex w-full items-center gap-2 lg:order-3 lg:w-auto">
            <label className="relative min-w-0 flex-1 sm:flex-none sm:w-44 lg:w-56">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => updateQuery(event.target.value)}
              placeholder="Buscar productos..."
              aria-label="Buscar productos"
              className="h-10 w-full rounded-xl border border-transparent bg-slate-100 pl-10 pr-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-200 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            />
            {query && <button type="button" onClick={() => updateQuery('')} aria-label="Limpiar búsqueda" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"><X size={15} /></button>}
            </label>
            <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Abrir carrito, ${itemCount} productos`}
            className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
          >
            <ShoppingCart size={18} />
            {itemCount > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white">{itemCount > 99 ? '99+' : itemCount}</span>}
            </button>
            <Link to="/login" className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 sm:px-4">
              <UserRound size={16} /><span className="hidden sm:inline">Iniciar Sesión</span><span className="sm:hidden">Acceso</span>
            </Link>
          </div>
        </div>

        <nav aria-label="Categorías de productos" className="border-t border-slate-100">
          <div className="mx-auto flex w-full max-w-[1440px] items-center gap-1 overflow-x-auto px-4 py-2 sm:px-8">
            <Link to="/" aria-current={!categoryId ? 'page' : undefined} className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition ${!categoryId ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-700'}`}>Todas</Link>
            {categories.map((item) => (
              <Link
                key={item.id}
                to={`/categoria/${item.id}/${slugify(item.nombre)}`}
                aria-current={String(item.id) === categoryId ? 'page' : undefined}
                className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition ${String(item.id) === categoryId ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-700'}`}
              >
                {item.nombre}
              </Link>
            ))}
          </div>
        </nav>
      </header>

      {!productId && <HeroCarousel
          banners={banners}
          businessName={business?.nombre}
          heading={pageHeading}
          subheading={pageSubheading}
          showOffersLink={offersAreActive}
          loading={bannersLoading}
        />}
      <main className="mx-auto w-full max-w-[1440px] px-4 pb-20 pt-5 sm:px-8 sm:pt-8">
        {productId && loading && <section className="py-12"><h1 className="text-2xl font-bold text-slate-900">Cargando producto de Tienda Forty…</h1></section>}
        {productId && !loading && !selectedProduct && <section className="py-12"><h1 className="text-2xl font-bold text-slate-900">Producto no disponible</h1><p className="mt-2 text-sm text-slate-500">Este producto ya no está disponible en la tienda.</p><Link to="/" className="mt-4 inline-flex text-sm font-semibold text-emerald-700 hover:text-emerald-800">Volver al catálogo</Link></section>}

        {!productId && <div className={`mt-10 ${categoryId && activeCategory ? 'lg:grid lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-8' : ''}`}>
          {categoryId && activeCategory && <aside className="hidden lg:block">{filterPanel}</aside>}
          <div className="min-w-0">
            {categoryId && activeCategory && <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
              <button type="button" onClick={() => setMobileFiltersOpen(true)} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 shadow-sm">
                <Filter size={15} /> Filtros {activeFilterCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-emerald-600 px-1 text-[10px] text-white">{activeFilterCount}</span>}
              </button>
              <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
                Ordenar
                <select value={sortBy} onChange={(event) => setStoreFilter('sort', event.target.value)} aria-label="Ordenar productos" className="h-10 rounded-xl border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-emerald-500">
                  <option value="">Recomendados</option><option value="precio_menor">Precio: menor a mayor</option><option value="precio_mayor">Precio: mayor a menor</option><option value="nombre">Nombre</option><option value="recientes">Recientes</option>
                </select>
              </label>
            </div>}
            {categoryId && activeCategory && activeFilterCount > 0 && activeChips}
            {loading && <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin text-emerald-600" /> Cargando catálogo…</div>}
            {error && !loading && <div role="alert" className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center"><p className="font-semibold text-slate-800">No pudimos cargar el catálogo</p><p className="mt-2 text-sm text-slate-500">{error}</p></div>}
            {categoryId && categoryLoading && !loading && <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin text-emerald-600" /> Aplicando filtros…</div>}
            {categoryError && !categoryLoading && <div role="alert" className="rounded-2xl border border-rose-200 bg-white px-5 py-6 text-sm text-rose-700">{categoryError}</div>}
            {!loading && !error && !categoryLoading && !categoryError && <>
              {categoryId && activeCategory && <div className="mb-5 hidden items-center justify-between gap-3 lg:flex">
                <p className="text-sm text-slate-500">{filteredProducts.length} productos encontrados</p>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  Ordenar por
                  <select value={sortBy} onChange={(event) => setStoreFilter('sort', event.target.value)} aria-label="Ordenar productos" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-emerald-500">
                    <option value="">Recomendados</option><option value="precio_menor">Precio: menor a mayor</option><option value="precio_mayor">Precio: mayor a menor</option><option value="nombre">Nombre</option><option value="recientes">Recientes</option>
                  </select>
                </label>
              </div>}
              <div className="space-y-11">
                {offersAreActive && <div id="ofertas">
                  <OfferCountdown deadline={offersDeadline} />
                  <ProductSection
                    title="Ofertas Destacadas"
                    description="Precios especiales seleccionados para ti esta semana."
                    products={offers}
                    emptyText={query || activeCategory ? 'No hay ofertas que coincidan con los filtros seleccionados.' : 'Pronto encontrarás nuevas ofertas destacadas.'}
                    featured
                    returnTo={returnTo}
                  />
                </div>}
                <ProductSection
                  title="Catálogo General"
                  description="Explora los productos disponibles en Tienda Forty."
                  products={regularProducts}
                  emptyText={products.length ? 'No hay productos que coincidan con los filtros seleccionados.' : 'El catálogo se está preparando. Vuelve pronto.'}
                  returnTo={returnTo}
                />
              </div>
            </>}
          </div>
          {mobileFiltersOpen && <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 lg:hidden" onMouseDown={(event) => { if (event.target === event.currentTarget) setMobileFiltersOpen(false); }}>
            <section role="dialog" aria-modal="true" aria-label="Filtros de categoría" className="h-full w-full max-w-sm overflow-y-auto bg-slate-50 p-4 shadow-xl">
              <header className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Filtros</h2>
                <button type="button" onClick={() => setMobileFiltersOpen(false)} aria-label="Cerrar filtros" className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-200"><X size={18} /></button>
              </header>
              {filterPanel}
              <button type="button" onClick={() => setMobileFiltersOpen(false)} className="mt-4 min-h-11 w-full rounded-xl bg-emerald-600 text-sm font-bold text-white">Ver {filteredProducts.length} productos</button>
            </section>
          </div>}
        </div>}

      </main>
      {!productId && <footer className="mx-auto w-full max-w-[1440px] border-t border-slate-200 px-4 pb-8 pt-6 text-xs text-slate-500 sm:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <p className="font-semibold text-slate-600">{business?.nombre || 'Tienda Forty'}</p>
          {business?.direccion && <p className="flex items-center gap-1.5"><MapPin size={13} />{business.direccion}</p>}
          <Link to="/login" className="inline-flex items-center gap-1.5 self-start font-semibold text-emerald-700 hover:text-emerald-800 sm:self-auto"><UserRound size={14} /> Iniciar Sesión</Link>
        </div>
      </footer>}

      <a
        href={whatsappLink}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contactar a Tienda Forty por WhatsApp"
        title="Escríbenos por WhatsApp"
        className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-950/20 transition hover:scale-105 hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30"
      >
        <MessageCircle size={25} />
      </a>
      {selectedProduct && <ProductDetailModal product={selectedProduct} onClose={closeProduct} onAddToCart={() => { closeProduct(); setCartOpen(true); }} />}
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}
