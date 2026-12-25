// Historial de ingresos y acciones (la pestaña solo aparece a los directores)
(async () => {
  const perfil = listo && await miRol();
  if (!perfil) return;
  if (!sessionStorage.getItem('ingreso')) {
    const { error } = await sb.rpc('registrar_ingreso');
    if (!error) sessionStorage.setItem('ingreso', '1');
  }
  document.querySelector('#salir').addEventListener('click', () => sessionStorage.removeItem('ingreso'));
  if (perfil.rol !== 'director') return;

  const otros = [...document.querySelectorAll('.pestanas button')];
  const boton = el('button', { textContent: 'Historial' });
  const lista = el('div', { className: 'lista' });
  const vista = el('div', { hidden: true }, el('section', { className: 'panel' }, el('h2', { textContent: 'Historial' }), lista));
  document.querySelector('.pestanas').append(boton);
  document.querySelector('#app').append(vista);

  otros.forEach(b => b.addEventListener('click', () => { vista.hidden = true; boton.classList.remove('activa'); }));
  boton.onclick = async () => {
    otros.forEach(b => b.classList.remove('activa'));
    boton.classList.add('activa');
    document.querySelector('#v-integrantes').hidden = true;
    document.querySelector('#v-publicar').hidden = true;
    vista.hidden = false;
    lista.replaceChildren(el('p', { textContent: 'Cargando…' }));
    const { data, error } = await sb.from('historial').select('*').order('id', { ascending: false }).limit(200);
    if (error) return lista.replaceChildren(el('p', { className: 'error', textContent: 'No se pudo cargar el historial.' }));
    if (!data.length) return lista.replaceChildren(el('p', { textContent: 'Todavía no hay registros.' }));
    lista.replaceChildren(...data.map(h => el('article', { className: 'ficha' },
      el('h3', { textContent: h.accion }),
      el('p', { textContent: `${h.usuario} · ${h.rol === 'director' ? 'Director' : 'Administrador'} · ${new Date(h.fecha).toLocaleString('es-CO')}` }),
      h.detalle ? el('p', { textContent: h.detalle }) : null)));
  };
})();
