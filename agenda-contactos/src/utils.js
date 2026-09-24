/* =========================================================================
   utils.js · Constantes y funciones puras compartidas por toda la app
   ========================================================================= */

export const HORA_INICIO = "08:00";
export const HORA_FIN = "18:00";
export const LONGITUD_MIN_NOMBRE = 3;
export const LONGITUD_MAX_OBSERVACIONES = 200;

export const SERVICIOS = [
  "Consulta general", "Control / seguimiento", "Corte y peinado",
  "Manicure y pedicure", "Entrenamiento personal", "Terapia",
  "Revisión de mascota", "Clase académica", "Otro",
];

export const ESTADOS = ["Pendiente", "Confirmada", "Cancelada", "Finalizada"];

// Claves usadas para guardar y leer datos en localStorage
export const CLAVES = {
  CITAS: "agendapro_citas",
  USUARIO: "agendapro_usuario",
  TEMA: "agendapro_tema",
  SONIDO: "agendapro_sonido",
};

export const FORMULARIO_INICIAL = {
  nombre: "", telefono: "", correo: "", fecha: "", hora: "",
  servicio: "", estado: "Pendiente", observaciones: "",
};

export function generarId() {
  return "CITA-" + Date.now().toString(36).toUpperCase() + "-" +
    Math.random().toString(36).slice(2, 6).toUpperCase();
}

export function fechaHoyISO() {
  const hoy = new Date();
  const offset = hoy.getTimezoneOffset();
  const local = new Date(hoy.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

export function horaAMinutos(horaStr) {
  const [h, m] = horaStr.split(":").map(Number);
  return h * 60 + m;
}

export const validadores = {
  nombre(valor) {
    if (!valor.trim()) return "El nombre es obligatorio.";
    if (valor.trim().length < LONGITUD_MIN_NOMBRE) return `Debe tener al menos ${LONGITUD_MIN_NOMBRE} caracteres.`;
    if (!/^[A-Za-zÀ-ÿñÑ\s]+$/.test(valor.trim())) return "Solo se permiten letras y espacios.";
    return "";
  },
  telefono(valor) {
    if (!valor.trim()) return "El teléfono es obligatorio.";
    if (!/^[0-9]{7,15}$/.test(valor.trim())) return "Debe contener solo números (7 a 15 dígitos).";
    return "";
  },
  correo(valor) {
    if (!valor.trim()) return "El correo es obligatorio.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor.trim())) return "El formato del correo no es válido.";
    return "";
  },
  fecha(valor) {
    if (!valor) return "La fecha es obligatoria.";
    if (valor < fechaHoyISO()) return "La fecha no puede ser anterior al día de hoy.";
    return "";
  },
  hora(valor) {
    if (!valor) return "La hora es obligatoria.";
    if (horaAMinutos(valor) < horaAMinutos(HORA_INICIO) || horaAMinutos(valor) > horaAMinutos(HORA_FIN)) {
      return `La hora debe estar entre ${HORA_INICIO} y ${HORA_FIN}.`;
    }
    return "";
  },
  servicio(valor) {
    if (!valor) return "Selecciona un tipo de servicio.";
    return "";
  },
  observaciones(valor) {
    if (valor.length > LONGITUD_MAX_OBSERVACIONES) return `Máximo ${LONGITUD_MAX_OBSERVACIONES} caracteres.`;
    return "";
  },
};

// Revisa si ya existe una cita activa en esa fecha y hora (recibe `citas` como parámetro,
// ya que este archivo no tiene estado propio: solo funciones puras)
export function existeConflictoHorario(citas, fecha, hora, idExcluir) {
  return citas.some((c) => c.id !== idExcluir && c.fecha === fecha && c.hora === hora && c.estado !== "Cancelada");
}

export function clienteTieneCitaMismaHora(citas, correo, fecha, hora, idExcluir) {
  return citas.some((c) =>
    c.id !== idExcluir &&
    c.correo.toLowerCase() === correo.toLowerCase() &&
    c.fecha === fecha && c.hora === hora && c.estado !== "Cancelada"
  );
}

export function validarFormulario(citas, datos, idExcluir) {
  const errores = {
    nombre: validadores.nombre(datos.nombre),
    telefono: validadores.telefono(datos.telefono),
    correo: validadores.correo(datos.correo),
    fecha: validadores.fecha(datos.fecha),
    hora: validadores.hora(datos.hora),
    servicio: validadores.servicio(datos.servicio),
    observaciones: validadores.observaciones(datos.observaciones),
  };
  const sinErroresBasicos = Object.values(errores).every((m) => m === "");
  if (sinErroresBasicos) {
    if (existeConflictoHorario(citas, datos.fecha, datos.hora, idExcluir)) {
      errores.hora = "Ese horario ya está ocupado por otra cita.";
    } else if (clienteTieneCitaMismaHora(citas, datos.correo, datos.fecha, datos.hora, idExcluir)) {
      errores.hora = "Este cliente ya tiene una cita registrada en ese horario.";
    }
  }
  const valido = Object.values(errores).every((m) => m === "");
  return { valido, errores };
}

export function validarLogin(datos = {}) {
  const errores = {
    correo: validadores.correo(datos.correo || ""),
    password: !datos.password ? "La contraseña es obligatoria." : "",
  };

  const valido = Object.values(errores).every((m) => m === "");
  return { valido, errores };
}