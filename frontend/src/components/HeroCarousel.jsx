import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import { assetUrl } from '../api.js';

export default function HeroCarousel({
  banners, businessName, heading, subheading, showOffersLink = true, loading = false,
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const hasBanners = banners.length > 0;

  useEffect(() => {
    setActiveIndex(0);
  }, [banners]);

  useEffect(() => {
    if (banners.length < 2) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % banners.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [banners.length]);

  function move(direction) {
    setActiveIndex((current) => (current + direction + banners.length) % banners.length);
  }

  return (
    <section aria-label={loading ? 'Promociones de la tienda cargando' : 'Promociones de la tienda'} aria-busy={loading} aria-roledescription="carrusel" className={`relative isolate w-full overflow-x-hidden overflow-y-hidden ${hasBanners ? 'h-40 bg-slate-900 sm:h-60 md:h-72 lg:h-[380px]' : 'border-y border-emerald-100/80 bg-gradient-to-br from-emerald-50 via-white to-slate-100 px-6 py-10 sm:px-10 sm:py-14 lg:px-16'}`}>
      {hasBanners ? <>
        {banners.map((banner, index) => {
          const mobileImage = banner.imagen_movil_url
            || banner.imagen_mobile_url
            || banner.mobile_image_url
            || banner.imagen_url_movil
            || banner.mobile_imagen_url;
          const imageAlt = banner.titulo || `Promoción de ${businessName || 'Tienda Forty'}`;
          return (
            <div
              key={banner.id}
              role="group"
              aria-roledescription="diapositiva"
              aria-label={`${index + 1} de ${banners.length}`}
              aria-hidden={index !== activeIndex}
              className={`absolute inset-0 transition-opacity duration-700 ${index === activeIndex ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
            >
              {mobileImage ? (
                <>
                  <img
                    src={assetUrl(mobileImage)}
                    alt={imageAlt}
                    loading={index === activeIndex ? 'eager' : 'lazy'}
                    decoding="async"
                    fetchpriority={index === 0 ? 'high' : undefined}
                    className="block h-full w-full object-cover object-center md:hidden"
                  />
                  <img
                    src={assetUrl(banner.imagen_url)}
                    alt={imageAlt}
                    loading={index === activeIndex ? 'eager' : 'lazy'}
                    decoding="async"
                    className="hidden h-full w-full object-cover object-center md:block"
                  />
                </>
              ) : (
                <img
                  src={assetUrl(banner.imagen_url)}
                  alt={imageAlt}
                  loading={index === activeIndex ? 'eager' : 'lazy'}
                  decoding="async"
                  fetchpriority={index === 0 ? 'high' : undefined}
                  className="h-full w-full object-cover object-center"
                />
              )}
            </div>
          );
        })}
        {banners.length > 1 && <>
          <button type="button" onClick={() => move(-1)} aria-label="Banner anterior" className="absolute left-2 top-1/2 z-10 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-black/30 text-white backdrop-blur transition hover:bg-black/55 sm:left-4 sm:h-10 sm:w-10"><ArrowLeft size={16} /></button>
          <button type="button" onClick={() => move(1)} aria-label="Banner siguiente" className="absolute right-2 top-1/2 z-10 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-black/30 text-white backdrop-blur transition hover:bg-black/55 sm:right-4 sm:h-10 sm:w-10"><ArrowRight size={16} /></button>
        </>}
        {banners.length > 1 && <div className="absolute inset-x-12 bottom-2 z-10 flex max-w-[calc(100%-6rem)] justify-center gap-1.5 overflow-x-auto py-1 sm:bottom-4 sm:gap-2">
          {banners.map((banner, index) => (
            <button key={banner.id} type="button" onClick={() => setActiveIndex(index)} aria-label={`Mostrar banner ${index + 1}`} aria-current={index === activeIndex ? 'true' : undefined} className={`h-2.5 shrink-0 rounded-full transition-all ${index === activeIndex ? 'w-7 bg-white' : 'w-2.5 bg-white/70 hover:bg-white'}`} />
          ))}
        </div>}
      </> : <>
        <div aria-hidden="true" className="absolute -right-12 -top-20 -z-10 h-64 w-64 rounded-full bg-emerald-100/70 blur-3xl" />
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-white/80 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-800">
            <ShieldCheck size={14} /> Tu tienda de confianza
          </span>
          <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            {heading || `¡Bienvenido a ${businessName || 'Tienda Forty'}!`}
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">{subheading || 'Todo lo que necesitas para tu hogar. Descubre nuestras ofertas.'}</p>
          {showOffersLink && <a href="#ofertas" className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-bold text-white shadow-sm shadow-emerald-900/10 transition hover:bg-emerald-800">
            Ver ofertas <ArrowRight size={16} />
          </a>}
        </div>
        <div aria-hidden="true" className="absolute -bottom-16 -right-6 hidden h-64 w-64 items-center justify-center rounded-full border border-emerald-200/70 text-emerald-100 md:flex">
          <span className="h-48 w-48 rounded-full border border-emerald-200/70" />
          <span className="absolute h-32 w-32 rounded-full border border-emerald-200/70" />
        </div>
      </>}
    </section>
  );
}
