import { useEffect } from 'react';

function updateMeta(attribute, key, content) {
  const selector = `meta[${attribute}="${key}"]`;
  let element = document.head.querySelector(selector);
  if (!content) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

export default function SeoMetadata({
  title,
  description,
  canonicalPath,
  robots = 'index,follow,max-image-preview:large',
  image,
  type = 'website',
}) {
  useEffect(() => {
    const canonicalUrl = new URL(canonicalPath || window.location.pathname, window.location.origin).href;
    document.title = title;
    updateMeta('name', 'description', description);
    updateMeta('name', 'robots', robots);
    updateMeta('property', 'og:site_name', 'Tienda Forty');
    updateMeta('property', 'og:title', title);
    updateMeta('property', 'og:description', description);
    updateMeta('property', 'og:type', type);
    updateMeta('property', 'og:url', canonicalUrl);
    updateMeta('property', 'og:image', image ? new URL(image, window.location.origin).href : '');
    updateMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
    updateMeta('name', 'twitter:title', title);
    updateMeta('name', 'twitter:description', description);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
  }, [canonicalPath, description, image, robots, title, type]);

  return null;
}
