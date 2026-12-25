const listo = !window.CONFIG.SUPABASE_URL.includes('TU-PROYECTO');
const sb = listo ? supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY) : null;
const $ = s => document.querySelector(s);

// Crea elementos usando texto plano (nada escrito por un usuario se interpreta como HTML)
function el(tag, props = {}, ...hijos) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...hijos.filter(Boolean));
  return n;
}

const urlArchivo = ruta => sb.storage.from('publicaciones').getPublicUrl(ruta).data.publicUrl;

function tarjeta(p) {
  const medios = el('div', { className: 'medios' + (p.archivos.length > 1 ? ' varios' : '') });
  for (const ruta of p.archivos) {
    medios.append(/\.(mp4|webm|mov)$/i.test(ruta)
      ? el('video', { src: urlArchivo(ruta), controls: true, preload: 'metadata', playsInline: true })
      : el('img', { src: urlArchivo(ruta), alt: p.titulo, loading: 'lazy' }));
  }
  const fecha = new Date(p.creado_en).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
  return el('article', { className: 'pub' },
    p.archivos.length ? medios : null,
    el('h3', { textContent: p.titulo }),
    el('time', { textContent: fecha }),
    p.contenido ? el('p', { textContent: p.contenido }) : null);
}

async function miRol() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return null;
  const { data } = await sb.from('perfiles').select('rol,nombre').eq('id', session.user.id).maybeSingle();
  return data;
}
