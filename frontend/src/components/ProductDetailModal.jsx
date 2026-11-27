import { useEffect, useState } from 'react';
import { MessageCircle, PackageOpen, Plus, X } from 'lucide-react';
import { getProductPrice, useCart } from '../contexts/CartContext.jsx';
import { assetUrl } from '../api.js';

const currency = new Intl.NumberFormat('es-BO', {
  style: 'currency',
  currency: 'BOB',
  minimumFractionDigits: 2,
});
const SHOP_WHATSAPP = '59162108877';

export default function ProductDetailModal({ product, onClose, onAddToCart }) {
  const { addItem } = useCart();
  const images = Array.isArray(product.imagenes) && product.imagenes.length
    ? product.imagenes
    : product.imagen_url ? [product.imagen_url] : [];
  const [activeImage, setActiveImage] = useState(images[0] || '');
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomPosition, setZoomPosition] = useState({ x: 50, y: 50 });
  const price = getProductPrice(product);
  const regularPrice = Number(product.precio_venta) || 0;
  const isOffer = price < regularPrice;
  const directMessage = encodeURIComponent(`Hola Tienda Forty, quisiera consultar disponibilidad de ${product.nombre}.`);

  useEffect(() => {
    setActiveImage(images[0] || '');
    setZoomOpen(false);
  }, [product.id]);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        if (zoomOpen) setZoomOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose, zoomOpen]);

  function addToCart() {
    if (addItem(product)) onAddToCart();
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="product-detail-title" className="my-auto w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Detalle del producto</p>
          <button type="button" onClick={onClose} aria-label="Cerrar detalle" className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><X size={18} /></button>
        </header>
        <div className="grid gap-6 p-5 sm:p-7 md:grid-cols-2 md:gap-10">
          <div className="relative">
            {isOffer && <span className="absolute left-4 top-4 z-10 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">Oferta</span>}
            <button
              type="button"
              onClick={() => activeImage && setZoomOpen(true)}
              onMouseMove={(event) => {
                const bounds = event.currentTarget.getBoundingClientRect();
                setZoomPosition({
                  x: ((event.clientX - bounds.left) / bounds.width) * 100,
                  y: ((event.clientY - bounds.top) / bounds.height) * 100,
                });
              }}
              className="group relative grid min-h-64 w-full place-items-center overflow-hidden rounded-2xl bg-slate-50 p-8 sm:min-h-80"
              aria-label={activeImage ? 'Ampliar imagen del producto' : 'Producto sin imagen'}
            >
              {activeImage
                ? <img
                  src={assetUrl(activeImage)}
                  alt={product.nombre}
                  className="max-h-80 w-full object-contain transition-transform duration-150 group-hover:scale-150"
                  style={{ transformOrigin: `${zoomPosition.x}% ${zoomPosition.y}%` }}
                />
                : <PackageOpen size={72} strokeWidth={1.2} className="text-slate-300" />}
              {activeImage && <span className="absolute bottom-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-slate-500 shadow-sm">Toca para ampliar</span>}
            </button>
            {images.length > 1 && <div className="mt-3 flex justify-center gap-2">
              {images.map((image, index) => <button
                key={`${image}-${index}`}
                type="button"
                onClick={() => setActiveImage(image)}
                aria-label={`Ver imagen ${index + 1}`}
                aria-pressed={activeImage === image}
                className={`h-16 w-16 overflow-hidden rounded-lg border-2 bg-white p-1 transition ${activeImage === image ? 'border-emerald-600' : 'border-slate-200 hover:border-emerald-300'}`}
              >
                <img src={assetUrl(image)} alt="" className="h-full w-full object-contain" />
              </button>)}
            </div>}
          </div>
          <div className="flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{product.categoria_nombre || 'Tienda Forty'}{product.presentacion_nombre ? ` · ${product.presentacion_nombre}` : ''}</p>
            <h1 id="product-detail-title" className="mt-2 text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">{product.nombre}</h1>
            {product.marca_nombre && <p className="mt-2 text-sm text-slate-500">Marca: <span className="font-semibold text-slate-700">{product.marca_nombre}</span></p>}
            <div className="mt-5">
              {isOffer && <p className="text-sm text-slate-400 line-through">{currency.format(regularPrice)}</p>}
              <p className={`font-extrabold ${isOffer ? 'text-3xl text-emerald-700' : 'text-2xl text-slate-900'}`}>{currency.format(price)}</p>
            </div>
            <p className="mt-4 text-sm text-slate-600">Disponibilidad: <strong className="text-emerald-700">{product.stock_actual} {product.presentacion_nombre || 'unidades'}</strong></p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button type="button" onClick={addToCart} disabled={Number(product.stock_actual) <= 0} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"><Plus size={17} /> Agregar al carrito</button>
              <a href={`https://wa.me/${SHOP_WHATSAPP}?text=${directMessage}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100"><MessageCircle size={17} /> Pedir por WhatsApp</a>
            </div>
          </div>
        </div>
        <section className="border-t border-slate-100 bg-slate-50/70 px-5 py-6 sm:px-7">
          <h2 className="text-lg font-bold text-slate-900">Detalles del producto</h2>
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            <div><h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Descripción</h3><p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">{product.descripcion_larga || 'No hay una descripción adicional para este producto.'}</p></div>
            <div><h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Especificaciones</h3><p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">{product.especificaciones || 'No se han indicado especificaciones.'}</p></div>
          </div>
        </section>
      </section>
      {zoomOpen && activeImage && <div
        role="dialog"
        aria-modal="true"
        aria-label={`Imagen ampliada de ${product.nombre}`}
        className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/90 p-3 sm:p-8"
        onMouseDown={(event) => { if (event.target === event.currentTarget) setZoomOpen(false); }}
      >
        <button type="button" onClick={() => setZoomOpen(false)} aria-label="Cerrar imagen ampliada" className="absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"><X size={22} /></button>
        <img src={assetUrl(activeImage)} alt={product.nombre} className="max-h-full max-w-full object-contain" />
      </div>}
    </div>
  );
}
