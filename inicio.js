(async () => {
  if (!listo) { $('#aviso').hidden = false; $('#aviso').textContent = 'Falta conectar Supabase en js/config.js (ver GUIA.md).'; return; }
  for (const seccion of ['anuncios', 'novedades']) {
    const { data, error } = await sb.from('publicaciones').select('*').eq('seccion', seccion).order('creado_en', { ascending: false }).limit(30);
    const caja = $('#' + seccion);
    if (error) caja.replaceChildren(el('p', { className: 'vacio', textContent: 'No se pudo cargar. Intenta más tarde.' }));
    else if (data.length) caja.replaceChildren(...data.map(tarjeta));
  }
})();
