const tipo = new URLSearchParams(location.search).get('tipo') === 'director' ? 'director' : 'admin';
$('#titulo').textContent = tipo === 'director' ? 'Acceso Directores' : 'Acceso Administradores';
$('#form').addEventListener('submit', async e => {
  e.preventDefault();
  const error = $('#error'), boton = $('#form button');
  if (!listo) { error.textContent = 'Falta conectar Supabase en js/config.js.'; return; }
  boton.disabled = true; error.textContent = '';
  const { error: fallo } = await sb.auth.signInWithPassword({ email: $('#correo').value.trim(), password: $('#clave').value });
  if (fallo) error.textContent = 'Correo o contraseña incorrectos.';
  else {
    const perfil = await miRol();
    if (perfil?.rol === tipo) return location.assign('panel.html');
    await sb.auth.signOut();
    error.textContent = 'Esta cuenta no tiene permiso en este acceso.';
  }
  boton.disabled = false;
});
