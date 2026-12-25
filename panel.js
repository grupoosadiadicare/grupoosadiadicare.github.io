let rol, integrantes = [], editando = null, editandoPub = null;
const normal = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const soloDoc = t => normal(t).replace(/[.\-\s]/g, '');
const aviso = (id, texto, malo) => { $(id).textContent = texto; $(id).className = malo ? 'error' : 'ok'; };

(async () => {
  const perfil = listo && await miRol();
  if (!perfil) return location.replace('./');
  rol = perfil.rol;
  $('#quien').textContent = (perfil.nombre ? perfil.nombre + ' · ' : '') + (rol === 'director' ? 'Director' : 'Administrador');
  $('#app').hidden = false;
  await Promise.all([cargarIntegrantes(), cargarPubs()]);
})();

$('#salir').onclick = async () => { await sb?.auth.signOut(); location.replace('./'); };

document.querySelectorAll('.pestanas button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.pestanas button').forEach(x => x.classList.toggle('activa', x === b));
  $('#v-integrantes').hidden = b.dataset.v !== 'integrantes';
  $('#v-publicar').hidden = b.dataset.v !== 'publicar';
});

/* ---------- Integrantes ---------- */
async function cargarIntegrantes() {
  const todos = [];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await sb.from('integrantes').select('*').order('nombre_completo').order('id').range(i, i + 999);
    if (error) return aviso('#m-int', 'No se pudo cargar la base de datos.', true);
    todos.push(...data);
    if (data.length < 1000) break;
  }
  integrantes = todos; pintar();
}

function pintar() {
  const q = normal($('#buscar').value), d = soloDoc(q);
  const lista = integrantes.filter(i => !q || normal(i.nombre_completo).includes(q) || soloDoc(i.numero_documento).includes(d));
  $('#conteo').textContent = `${lista.length} de ${integrantes.length} integrantes`;
  $('#resultados').replaceChildren(...lista.map(fila));
}
$('#buscar').oninput = pintar;

function fila(i) {
  const marca = (ok, si, no) => el('span', { className: 'marca-estado ' + (ok ? 'si' : 'no'), textContent: ok ? si : no });
  return el('article', { className: 'ficha' },
    el('h3', { textContent: i.nombre_completo }),
    el('p', { textContent: `Documento: ${i.numero_documento}  ·  Edad: ${i.edad ?? 'sin registrar'}  ·  Contacto: ${i.numero_contacto}` }),
    el('p', {}, marca(i.tiene_seguro, 'Sí tiene seguro', 'No tiene seguro'), marca(i.pago_completo, 'Pago completo', 'Pago pendiente')),
    i.observaciones ? el('p', { textContent: 'Observaciones: ' + i.observaciones }) : null,
    el('div', {},
      el('button', { className: 'boton claro', textContent: 'Editar', onclick: () => editar(i) }),
      rol === 'director' ? el('button', { className: 'boton peligro', textContent: 'Eliminar', onclick: () => eliminar(i) }) : null));
}

function editar(i) {
  editando = i.id;
  const f = $('#f-int').elements;
  for (const c of ['nombre_completo', 'numero_contacto', 'numero_documento', 'edad', 'observaciones']) f[c].value = i[c];
  f.tiene_seguro.value = i.tiene_seguro ? 'si' : 'no';
  f.pago_completo.value = i.pago_completo ? 'si' : 'no';
  $('#titulo-form').textContent = 'Editar integrante'; $('#cancelar').hidden = false;
  $('#titulo-form').scrollIntoView({ behavior: 'smooth' });
}
function limpiar() {
  editando = null; $('#f-int').reset();
  $('#titulo-form').textContent = 'Agregar integrante'; $('#cancelar').hidden = true;
}
$('#cancelar').onclick = limpiar;

$('#f-int').onsubmit = async e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  for (const k in d) d[k] = d[k].trim();
  d.tiene_seguro = d.tiene_seguro === 'si';
  d.pago_completo = d.pago_completo === 'si';
  d.edad = Number(d.edad);
  d.actualizado_en = new Date().toISOString();
  const boton = e.submitter; boton.disabled = true;
  const t = sb.from('integrantes');
  const { error } = editando ? await t.update(d).eq('id', editando).select().single() : await t.insert(d);
  boton.disabled = false;
  if (error) return aviso('#m-int', error.code === '23505' ? 'Ya existe un integrante con ese número de documento.' : 'No se pudo guardar. Revisa los datos.', true);
  limpiar(); aviso('#m-int', 'Guardado.'); await cargarIntegrantes();
};

async function eliminar(i) {
  if (!confirm(`¿Eliminar a ${i.nombre_completo} (${i.numero_documento})? No se puede deshacer.`)) return;
  const { error } = await sb.from('integrantes').delete().eq('id', i.id).select().single();
  if (error) return alert('No se pudo eliminar.');
  if (editando === i.id) limpiar();
  await cargarIntegrantes();
}

/* ---------- Publicaciones ---------- */
async function cargarPubs() {
  const { data, error } = await sb.from('publicaciones').select('*').order('creado_en', { ascending: false });
  if (error) return aviso('#m-pub', 'No se pudieron cargar las publicaciones.', true);
  $('#mis-pubs').replaceChildren(...data.map(p => {
    const t = tarjeta(p);
    t.prepend(el('span', { className: 'marca-estado si', textContent: p.seccion === 'anuncios' ? 'Anuncio' : 'Novedad' }));
    if (rol === 'director') t.append(el('div', {},
      el('button', { className: 'boton claro', textContent: 'Editar', onclick: () => editarPub(p) }),
      el('button', { className: 'boton peligro', textContent: 'Eliminar', onclick: () => eliminarPub(p) })));
    return t;
  }));
}

function editarPub(p) {
  editandoPub = p.id;
  const f = $('#f-pub').elements;
  f.seccion.value = p.seccion; f.titulo.value = p.titulo; f.contenido.value = p.contenido;
  $('#campo-archivos').hidden = true; $('#cancelar-pub').hidden = false;
  $('#titulo-pub').textContent = 'Editar publicación';
  $('#titulo-pub').scrollIntoView({ behavior: 'smooth' });
}
function limpiarPub() {
  editandoPub = null; $('#f-pub').reset();
  $('#campo-archivos').hidden = false; $('#cancelar-pub').hidden = true;
  $('#titulo-pub').textContent = 'Nueva publicación';
}
$('#cancelar-pub').onclick = limpiarPub;

$('#f-pub').onsubmit = async e => {
  e.preventDefault();
  const f = e.target.elements, boton = e.submitter;
  const d = { seccion: f.seccion.value, titulo: f.titulo.value.trim(), contenido: f.contenido.value.trim() };
  const archivos = editandoPub ? [] : [...f.archivos.files];
  if (archivos.some(a => a.size > 50 * 1024 * 1024)) return aviso('#m-pub', 'Cada archivo debe pesar máximo 50 MB.', true);
  boton.disabled = true; aviso('#m-pub', 'Subiendo…');
  let error;
  if (editandoPub) ({ error } = await sb.from('publicaciones').update(d).eq('id', editandoPub).select().single());
  else {
    d.archivos = [];
    for (const a of archivos) {
      const ruta = `${crypto.randomUUID()}.${a.name.split('.').pop().toLowerCase()}`;
      ({ error } = await sb.storage.from('publicaciones').upload(ruta, a, { contentType: a.type }));
      if (error) break;
      d.archivos.push(ruta);
    }
    if (!error) ({ error } = await sb.from('publicaciones').insert(d));
  }
  boton.disabled = false;
  if (error) return aviso('#m-pub', 'No se pudo publicar. Revisa el formato y el tamaño de los archivos.', true);
  limpiarPub(); aviso('#m-pub', 'Listo, ya se ve en el inicio.'); await cargarPubs();
};

async function eliminarPub(p) {
  if (!confirm(`¿Eliminar la publicación "${p.titulo}"?`)) return;
  const { error } = await sb.from('publicaciones').delete().eq('id', p.id).select().single();
  if (error) return alert('No se pudo eliminar.');
  if (p.archivos.length) await sb.storage.from('publicaciones').remove(p.archivos);
  if (editandoPub === p.id) limpiarPub();
  await cargarPubs();
}
