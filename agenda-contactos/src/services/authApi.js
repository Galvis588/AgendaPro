const URL_BASE = "http://127.0.0.1:3001/usuarios"; 

export async function getUsuarios() {
  const respuesta = await fetch(URL_BASE);
  if (!respuesta.ok) throw new Error("No se pudo obtener la lista de usuarios.");
  return respuesta.json();
}

export async function buscarUsuarioPorCorreo(correo) {
  const correoNormalizado = correo.trim().toLowerCase();
  const respuesta = await fetch(`${URL_BASE}?correo=${encodeURIComponent(correoNormalizado)}`);
  if (!respuesta.ok) throw new Error("No se pudo verificar el correo.");
  const datos = await respuesta.json();
  return datos[0] || null;
}

export async function registrarUsuario(usuario) {
  const respuesta = await fetch(URL_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(usuario),
  });
  if (!respuesta.ok) throw new Error("No se pudo registrar el usuario.");
  return respuesta.json();
}