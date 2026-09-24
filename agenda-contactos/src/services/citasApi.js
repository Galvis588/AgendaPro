const API_URL = "http://127.0.0.1:3001/citas";

export async function getCitas() {
  const respuesta = await fetch(API_URL);
  if (!respuesta.ok) throw new Error("Error al obtener las citas");
  return respuesta.json();
}

export async function postCita(cita) {
  const respuesta = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cita),
  });
  if (!respuesta.ok) throw new Error("Error al crear la cita");
  return respuesta.json();
}

export async function patchCita(id, cambios) {
  const respuesta = await fetch(`${API_URL}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cambios),
  });
  if (!respuesta.ok) throw new Error("Error al actualizar la cita");
  return respuesta.json();
}

export async function deleteCita(id) {
  const respuesta = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
  if (!respuesta.ok) throw new Error("Error al eliminar la cita");
}