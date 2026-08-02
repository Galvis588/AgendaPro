import { useState, useEffect, useRef } from "react";
import "./AgendaPro.css";

/* =========================================================================
   1. CONFIGURACIÓN GENERAL
   ========================================================================= */
const HORA_INICIO = "08:00";
const HORA_FIN = "18:00";
const LONGITUD_MIN_NOMBRE = 3;
const LONGITUD_MAX_OBSERVACIONES = 200;

const SERVICIOS = [
  "Consulta general", "Control / seguimiento", "Corte y peinado",
  "Manicure y pedicure", "Entrenamiento personal", "Terapia",
  "Revisión de mascota", "Clase académica", "Otro",
];

const ESTADOS = ["Pendiente", "Confirmada", "Cancelada", "Finalizada"];

const CLAVES = {
  CITAS: "agendapro_citas",
  USUARIO: "agendapro_usuario",
  TEMA: "agendapro_tema",
  SONIDO: "agendapro_sonido",
};

const FORMULARIO_INICIAL = {
  nombre: "", telefono: "", correo: "", fecha: "", hora: "",
  servicio: "", estado: "Pendiente", observaciones: "",
};

const ICONOS_TOAST = {
  exito: "fa-solid fa-circle-check",
  error: "fa-solid fa-circle-exclamation",
  info: "fa-solid fa-circle-info",
};

/* =========================================================================
   2. UTILIDADES PURAS (sin estado, se pueden declarar fuera del componente)
   ========================================================================= */
function generarId() {
  return "CITA-" + Date.now().toString(36).toUpperCase() + "-" +
    Math.random().toString(36).slice(2, 6).toUpperCase();
}

function fechaHoyISO() {
  const hoy = new Date();
  const offset = hoy.getTimezoneOffset();
  const local = new Date(hoy.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

function horaAMinutos(horaStr) {
  const [h, m] = horaStr.split(":").map(Number);
  return h * 60 + m;
}

const validadores = {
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

export default function AgendaPro() {
  /* =======================================================================
     3. ESTADO (useState) — reemplaza las variables globales del app.js original
     ======================================================================= */
  const [citas, setCitas] = useState(() => {
    const datos = localStorage.getItem(CLAVES.CITAS);
    return datos ? JSON.parse(datos) : [];
  });

  const [tema, setTema] = useState(() => localStorage.getItem(CLAVES.TEMA) || "claro");
  const [sonidoActivado, setSonidoActivado] = useState(() => {
    const guardado = localStorage.getItem(CLAVES.SONIDO);
    return guardado === null ? true : JSON.parse(guardado);
  });
  const [usuario, setUsuario] = useState(() => localStorage.getItem(CLAVES.USUARIO) || "Usuario");

  const [formulario, setFormulario] = useState(FORMULARIO_INICIAL);
  const [errores, setErrores] = useState({});
  const [idEnEdicion, setIdEnEdicion] = useState(null);

  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroServicio, setFiltroServicio] = useState("");
  const [filtroFecha, setFiltroFecha] = useState("");
  const [filtroSoloHoy, setFiltroSoloHoy] = useState(false);
  const [ordenarPor, setOrdenarPor] = useState("fecha-asc");

  const [modal, setModal] = useState({ visible: false, mensaje: "", onConfirm: null });
  const [toasts, setToasts] = useState([]);

  const modoEdicion = idEnEdicion !== null;
  const columnaFormularioRef = useRef(null);

  /* =======================================================================
     4. EFECTOS — persistencia en localStorage y arranque
     ======================================================================= */
  useEffect(() => {
    localStorage.setItem(CLAVES.CITAS, JSON.stringify(citas));
  }, [citas]);

  useEffect(() => {
    document.body.dataset.tema = tema;
    localStorage.setItem(CLAVES.TEMA, tema);
  }, [tema]);

  useEffect(() => {
    localStorage.setItem(CLAVES.SONIDO, JSON.stringify(sonidoActivado));
  }, [sonidoActivado]);

  useEffect(() => {
    localStorage.setItem(CLAVES.USUARIO, usuario);
  }, [usuario]);

  // Se ejecuta una sola vez al montar: pide el nombre si es la primera visita
  // y muestra el toast de bienvenida (equivalente a inicializar() del original)
  useEffect(() => {
    let nombreActual = localStorage.getItem(CLAVES.USUARIO);
    if (!nombreActual) {
      nombreActual = (window.prompt("¡Bienvenido a AgendaPro! ¿Cuál es tu nombre?", "Usuario") || "Usuario").trim() || "Usuario";
      setUsuario(nombreActual);
    }

    const horaActual = new Date().getHours();
    let saludoHora = "Buenos días";
    if (horaActual >= 12 && horaActual < 19) saludoHora = "Buenas tardes";
    else if (horaActual >= 19 || horaActual < 5) saludoHora = "Buenas noches";

    const hoy = fechaHoyISO();
    const citasHoy = citas.filter((c) => c.fecha === hoy && c.estado !== "Cancelada").length;
    let mensaje = `${saludoHora}, ${nombreActual}. `;
    mensaje += citasHoy > 0
      ? `Tienes ${citasHoy} cita${citasHoy === 1 ? "" : "s"} programada${citasHoy === 1 ? "" : "s"} para hoy.`
      : "No tienes citas programadas para hoy.";

    const temporizador = setTimeout(() => mostrarToast("info", mensaje), 500);
    return () => clearTimeout(temporizador);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* =======================================================================
     5. SONIDO (Web Audio API)
     ======================================================================= */
  function reproducirSonidoNotificacion() {
    if (!sonidoActivado) return;
    try {
      const ContextoAudio = window.AudioContext || window.webkitAudioContext;
      const contexto = new ContextoAudio();
      const oscilador = contexto.createOscillator();
      const ganancia = contexto.createGain();
      oscilador.type = "sine";
      oscilador.frequency.setValueAtTime(740, contexto.currentTime);
      ganancia.gain.setValueAtTime(0.08, contexto.currentTime);
      ganancia.gain.exponentialRampToValueAtTime(0.001, contexto.currentTime + 0.35);
      oscilador.connect(ganancia);
      ganancia.connect(contexto.destination);
      oscilador.start();
      oscilador.stop(contexto.currentTime + 0.35);
    } catch (error) {
      console.warn("No fue posible reproducir el sonido de notificación:", error);
    }
  }

  /* =======================================================================
     6. TOASTS
     ======================================================================= */
  function mostrarToast(tipo, mensaje) {
    const id = generarId();
    setToasts((anteriores) => [...anteriores, { id, tipo, mensaje }]);
    setTimeout(() => {
      setToasts((anteriores) => anteriores.filter((t) => t.id !== id));
    }, 3200);
  }

  /* =======================================================================
     7. MODAL DE CONFIRMACIÓN GENÉRICO
     ======================================================================= */
  function pedirConfirmacion(mensaje, onConfirm) {
    setModal({ visible: true, mensaje, onConfirm });
  }
  function cerrarModal() {
    setModal({ visible: false, mensaje: "", onConfirm: null });
  }
  function confirmarModal() {
    if (typeof modal.onConfirm === "function") modal.onConfirm();
    cerrarModal();
  }

  /* =======================================================================
     8. VALIDACIÓN DE CONFLICTOS DE HORARIO (usa el estado `citas` actual)
     ======================================================================= */
  function existeConflictoHorario(fecha, hora, idExcluir) {
    return citas.some((c) => c.id !== idExcluir && c.fecha === fecha && c.hora === hora && c.estado !== "Cancelada");
  }
  function clienteTieneCitaMismaHora(correo, fecha, hora, idExcluir) {
    return citas.some((c) =>
      c.id !== idExcluir &&
      c.correo.toLowerCase() === correo.toLowerCase() &&
      c.fecha === fecha && c.hora === hora && c.estado !== "Cancelada"
    );
  }
  function validarFormulario(datos, idExcluir) {
    const nuevosErrores = {
      nombre: validadores.nombre(datos.nombre),
      telefono: validadores.telefono(datos.telefono),
      correo: validadores.correo(datos.correo),
      fecha: validadores.fecha(datos.fecha),
      hora: validadores.hora(datos.hora),
      servicio: validadores.servicio(datos.servicio),
      observaciones: validadores.observaciones(datos.observaciones),
    };
    const sinErroresBasicos = Object.values(nuevosErrores).every((m) => m === "");
    if (sinErroresBasicos) {
      if (existeConflictoHorario(datos.fecha, datos.hora, idExcluir)) {
        nuevosErrores.hora = "Ese horario ya está ocupado por otra cita.";
      } else if (clienteTieneCitaMismaHora(datos.correo, datos.fecha, datos.hora, idExcluir)) {
        nuevosErrores.hora = "Este cliente ya tiene una cita registrada en ese horario.";
      }
    }
    const valido = Object.values(nuevosErrores).every((m) => m === "");
    return { valido, errores: nuevosErrores };
  }

  /* =======================================================================
     9. FORMULARIO CONTROLADO
     ======================================================================= */
  function manejarCambioCampo(evento) {
    const { id, value } = evento.target;
    setFormulario((anterior) => ({ ...anterior, [id]: value }));

    if (validadores[id]) {
      setErrores((anteriores) => ({ ...anteriores, [id]: validadores[id](value) }));
    }
  }

  const camposRequeridos = ["nombre", "telefono", "correo", "fecha", "hora", "servicio"];
  const llenos = camposRequeridos.filter((campo) => formulario[campo].trim() !== "").length;
  const advertenciaCampos = llenos > 0 && llenos < camposRequeridos.length
    ? `Te faltan ${camposRequeridos.length - llenos} campo(s) por completar antes de guardar.`
    : "";

  function reiniciarFormulario() {
    setFormulario(FORMULARIO_INICIAL);
    setErrores({});
    setIdEnEdicion(null);
  }

  function cargarCitaEnFormulario(cita) {
    setIdEnEdicion(cita.id);
    setFormulario({
      nombre: cita.nombre, telefono: cita.telefono, correo: cita.correo,
      fecha: cita.fecha, hora: cita.hora, servicio: cita.servicio,
      estado: cita.estado, observaciones: cita.observaciones || "",
    });
    setErrores({});
    columnaFormularioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function manejarEnvioFormulario(evento) {
    evento.preventDefault();
    const datos = { ...formulario, nombre: formulario.nombre.trim(), telefono: formulario.telefono.trim(), correo: formulario.correo.trim(), observaciones: formulario.observaciones.trim() };
    const { valido, errores: erroresValidacion } = validarFormulario(datos, idEnEdicion);
    setErrores(erroresValidacion);

    if (!valido) {
      mostrarToast("error", "Revisa los campos marcados antes de guardar.");
      return;
    }

    if (modoEdicion) {
      pedirConfirmacion("¿Deseas guardar los cambios realizados en esta cita?", () => {
        setCitas((anteriores) => anteriores.map((c) => (c.id === idEnEdicion ? { ...c, ...datos } : c)));
        mostrarToast("exito", "Cita actualizada.");
        reiniciarFormulario();
      });
    } else {
      const nuevaCita = { id: generarId(), creadoEn: new Date().toISOString(), ...datos };
      setCitas((anteriores) => [...anteriores, nuevaCita]);
      reproducirSonidoNotificacion();
      mostrarToast("exito", "Cita registrada correctamente.");
      reiniciarFormulario();
    }
  }

  /* =======================================================================
     10. CRUD — eliminar y cambiar estado (actualización inmutable)
     ======================================================================= */
  function eliminarCita(id) {
    const cita = citas.find((c) => c.id === id);
    if (!cita) return;
    pedirConfirmacion(`¿Deseas eliminar la cita de "${cita.nombre}"? Esta acción no se puede deshacer.`, () => {
      setCitas((anteriores) => anteriores.filter((c) => c.id !== id));
      mostrarToast("error", "Cita eliminada.");
      if (idEnEdicion === id) reiniciarFormulario();
    });
  }

  function cambiarEstadoCita(cita, nuevoEstado) {
    pedirConfirmacion(`¿Cambiar el estado de "${cita.nombre}" a "${nuevoEstado}"?`, () => {
      setCitas((anteriores) => anteriores.map((c) => (c.id === cita.id ? { ...c, estado: nuevoEstado } : c)));
      mostrarToast("info", `Estado actualizado a "${nuevoEstado}".`);
    });
  }

  /* =======================================================================
     11. FILTRADO Y ORDENAMIENTO (derivado del estado, sin mutar `citas`)
     ======================================================================= */
  const hoy = fechaHoyISO();
  const termino = busqueda.trim().toLowerCase();

  const comparadores = {
    "fecha-asc": (a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora),
    "fecha-desc": (a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora),
    "hora-asc": (a, b) => a.hora.localeCompare(b.hora),
    "hora-desc": (a, b) => b.hora.localeCompare(a.hora),
    "nombre-asc": (a, b) => a.nombre.localeCompare(b.nombre),
    "nombre-desc": (a, b) => b.nombre.localeCompare(a.nombre),
  };

  const citasFiltradas = citas
    .filter((c) => {
      const coincideTexto = !termino ||
        c.nombre.toLowerCase().includes(termino) ||
        c.correo.toLowerCase().includes(termino) ||
        c.telefono.includes(termino);
      const coincideEstado = !filtroEstado || c.estado === filtroEstado;
      const coincideServicio = !filtroServicio || c.servicio === filtroServicio;
      const coincideFecha = !filtroFecha || c.fecha === filtroFecha;
      const coincideHoy = !filtroSoloHoy || c.fecha === hoy;
      return coincideTexto && coincideEstado && coincideServicio && coincideFecha && coincideHoy;
    })
    .slice()
    .sort(comparadores[ordenarPor] || comparadores["fecha-asc"]);

  function limpiarFiltros() {
    setBusqueda(""); setFiltroEstado(""); setFiltroServicio("");
    setFiltroFecha(""); setFiltroSoloHoy(false); setOrdenarPor("fecha-asc");
  }

  /* =======================================================================
     12. DASHBOARD, PRÓXIMA CITA Y PULSO DE OCUPACIÓN (valores derivados)
     ======================================================================= */
  const conteos = citas.reduce((acumulado, cita) => {
    acumulado[cita.estado] = (acumulado[cita.estado] || 0) + 1;
    return acumulado;
  }, {});
  const citasHoyCount = citas.filter((c) => c.fecha === hoy).length;

  const ahoraMinutos = new Date().getHours() * 60 + new Date().getMinutes();
  const proximas = citas
    .filter((c) => {
      if (c.estado === "Cancelada" || c.estado === "Finalizada") return false;
      if (c.fecha > hoy) return true;
      if (c.fecha === hoy) return horaAMinutos(c.hora) >= ahoraMinutos;
      return false;
    })
    .slice()
    .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  const textoProximaCita = proximas.length === 0
    ? "Sin citas próximas"
    : `${proximas[0].nombre} · ${proximas[0].fecha} ${proximas[0].hora} · ${proximas[0].servicio}`;

  const inicioH = horaAMinutos(HORA_INICIO) / 60;
  const finH = horaAMinutos(HORA_FIN) / 60;
  const citasHoyActivas = citas.filter((c) => c.fecha === hoy && c.estado !== "Cancelada");
  const segmentosPulso = [];
  for (let h = inicioH; h < finH; h++) {
    const horaSlot = String(h).padStart(2, "0") + ":00";
    const citaEnSlot = citasHoyActivas.find((c) => Math.floor(horaAMinutos(c.hora) / 60) === h);
    segmentosPulso.push({
      hora: horaSlot,
      ocupado: Boolean(citaEnSlot),
      estado: citaEnSlot ? citaEnSlot.estado : null,
      titulo: citaEnSlot ? `${horaSlot} · ${citaEnSlot.nombre} (${citaEnSlot.estado})` : `${horaSlot} · libre`,
    });
  }

  const fechaHoyLegible = new Date().toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const textoSaludo = citasHoyCount > 0
    ? `Bienvenido, ${usuario}. Hoy tienes ${citasHoyCount} cita${citasHoyCount === 1 ? "" : "s"} programada${citasHoyCount === 1 ? "" : "s"}.`
    : `Bienvenido, ${usuario}. No tienes citas programadas para hoy.`;

  function editarNombreUsuario() {
    const nuevoNombre = (window.prompt("Actualiza tu nombre de usuario:", usuario) || "").trim();
    if (nuevoNombre) {
      setUsuario(nuevoNombre);
      mostrarToast("exito", "Nombre de usuario actualizado.");
    }
  }

  /* =======================================================================
     13. RENDER
     ======================================================================= */
  return (
    <>
      {/* ===================== ENCABEZADO ===================== */}
      <header className="encabezado">
        <div className="encabezado__marca">
          <span className="encabezado__icono"><i className="fa-solid fa-suitcase-medical"></i></span>
          <div>
            <h1 className="encabezado__titulo">AgendaPro</h1>
            <p className="encabezado__subtitulo">Gestión inteligente de citas</p>
          </div>
        </div>

        <div className="encabezado__bienvenida">
          <div className="avatar">{usuario.trim().charAt(0).toUpperCase()}</div>
          <div>
            <p className="encabezado__saludo">{textoSaludo}</p>
            <p className="encabezado__fecha">{fechaHoyLegible}</p>
          </div>
        </div>

        <div className="encabezado__acciones">
          <button className="boton-icono" title="Cambiar nombre de usuario" onClick={editarNombreUsuario}>
            <i className="fa-solid fa-user-pen"></i>
          </button>
          <button className="boton-icono" title="Activar / silenciar sonido" onClick={() => { setSonidoActivado((v) => !v); mostrarToast("info", !sonidoActivado ? "Sonido activado." : "Sonido silenciado."); }}>
            <i className={`fa-solid ${sonidoActivado ? "fa-volume-high" : "fa-volume-xmark"}`}></i>
          </button>
          <button className="boton-icono" title="Cambiar tema claro / oscuro" onClick={() => setTema((t) => (t === "oscuro" ? "claro" : "oscuro"))}>
            <i className={`fa-solid ${tema === "oscuro" ? "fa-sun" : "fa-moon"}`}></i>
          </button>
        </div>
      </header>

      {/* ===================== DASHBOARD ===================== */}
      <section className="dashboard" aria-label="Indicadores en tiempo real">
        <div className="tarjeta-stat" data-stat="total">
          <span className="tarjeta-stat__icono"><i className="fa-solid fa-layer-group"></i></span>
          <span className="tarjeta-stat__numero">{citas.length}</span>
          <span className="tarjeta-stat__etiqueta">Citas totales</span>
        </div>
        <div className="tarjeta-stat tarjeta-stat--pendiente">
          <span className="tarjeta-stat__icono"><i className="fa-solid fa-hourglass-half"></i></span>
          <span className="tarjeta-stat__numero">{conteos["Pendiente"] || 0}</span>
          <span className="tarjeta-stat__etiqueta">Pendientes</span>
        </div>
        <div className="tarjeta-stat tarjeta-stat--confirmada">
          <span className="tarjeta-stat__icono"><i className="fa-solid fa-circle-check"></i></span>
          <span className="tarjeta-stat__numero">{conteos["Confirmada"] || 0}</span>
          <span className="tarjeta-stat__etiqueta">Confirmadas</span>
        </div>
        <div className="tarjeta-stat tarjeta-stat--cancelada">
          <span className="tarjeta-stat__icono"><i className="fa-solid fa-circle-xmark"></i></span>
          <span className="tarjeta-stat__numero">{conteos["Cancelada"] || 0}</span>
          <span className="tarjeta-stat__etiqueta">Canceladas</span>
        </div>
        <div className="tarjeta-stat tarjeta-stat--finalizada">
          <span className="tarjeta-stat__icono"><i className="fa-solid fa-flag-checkered"></i></span>
          <span className="tarjeta-stat__numero">{conteos["Finalizada"] || 0}</span>
          <span className="tarjeta-stat__etiqueta">Finalizadas</span>
        </div>
        <div className="tarjeta-stat tarjeta-stat--hoy">
          <span className="tarjeta-stat__icono"><i className="fa-solid fa-calendar-day"></i></span>
          <span className="tarjeta-stat__numero">{citasHoyCount}</span>
          <span className="tarjeta-stat__etiqueta">Citas de hoy</span>
        </div>
      </section>

      {/* ===================== PULSO ===================== */}
      <section className="pulso" aria-label="Próxima cita y ocupación del día">
        <div className="pulso__proxima">
          <span className="pulso__etiqueta">Próxima cita</span>
          <p className="pulso__valor">{textoProximaCita}</p>
        </div>
        <div className="pulso__franja">
          <span className="pulso__etiqueta">Pulso de ocupación de hoy ({HORA_INICIO} – {HORA_FIN})</span>
          <div className="pulso__barra">
            {segmentosPulso.map((seg, i) => (
              <div
                key={i}
                className="pulso__segmento"
                title={seg.titulo}
                data-ocupado={seg.ocupado}
                data-estado={seg.estado || undefined}
              ></div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== CUERPO PRINCIPAL ===================== */}
      <main className="cuerpo">
        {/* ---------- LISTA ---------- */}
        <section className="columna-lista">
          <div className="controles">
            <div className="controles__busqueda">
              <i className="fa-solid fa-magnifying-glass"></i>
              <input type="text" placeholder="Buscar por nombre, correo o teléfono..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            </div>

            <div className="controles__filtros">
              <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
                <option value="">Todos los estados</option>
                {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
              </select>

              <select value={filtroServicio} onChange={(e) => setFiltroServicio(e.target.value)}>
                <option value="">Todos los servicios</option>
                {SERVICIOS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>

              <input type="date" title="Filtrar por fecha" value={filtroFecha} onChange={(e) => setFiltroFecha(e.target.value)} />

              <label className="controles__check">
                <input type="checkbox" checked={filtroSoloHoy} onChange={(e) => setFiltroSoloHoy(e.target.checked)} />
                Solo hoy
              </label>

              <select title="Ordenar citas" value={ordenarPor} onChange={(e) => setOrdenarPor(e.target.value)}>
                <option value="fecha-asc">Fecha · más próxima</option>
                <option value="fecha-desc">Fecha · más lejana</option>
                <option value="hora-asc">Hora · ascendente</option>
                <option value="hora-desc">Hora · descendente</option>
                <option value="nombre-asc">Nombre · A-Z</option>
                <option value="nombre-desc">Nombre · Z-A</option>
              </select>

              <button className="boton boton--ghost" onClick={limpiarFiltros}>
                <i className="fa-solid fa-filter-circle-xmark"></i> Limpiar
              </button>
            </div>
          </div>

          <div className="lista-citas">
            {citasFiltradas.map((cita) => (
              <article className="tarjeta-cita" data-estado={cita.estado} key={cita.id}>
                <div className="tarjeta-cita__info">
                  <div className="tarjeta-cita__cabecera">
                    <span className="tarjeta-cita__nombre">{cita.nombre}</span>
                    <span className={`insignia insignia--${cita.estado}`}>{cita.estado}</span>
                  </div>
                  <div className="tarjeta-cita__detalle">
                    <span><i className="fa-solid fa-calendar"></i>{cita.fecha}</span>
                    <span><i className="fa-solid fa-clock"></i>{cita.hora}</span>
                    <span><i className="fa-solid fa-bell-concierge"></i>{cita.servicio}</span>
                    <span><i className="fa-solid fa-phone"></i>{cita.telefono}</span>
                    <span><i className="fa-solid fa-envelope"></i>{cita.correo}</span>
                  </div>
                  {cita.observaciones && <p className="tarjeta-cita__obs">{cita.observaciones}</p>}
                  <p className="tarjeta-cita__id">{cita.id}</p>
                </div>
                <div className="tarjeta-cita__acciones">
                  <div className="tarjeta-cita__botones">
                    <button className="boton-mini boton-mini--editar" title="Editar" onClick={() => cargarCitaEnFormulario(cita)}>
                      <i className="fa-solid fa-pen"></i>
                    </button>
                    <button className="boton-mini boton-mini--eliminar" title="Eliminar" onClick={() => eliminarCita(cita.id)}>
                      <i className="fa-solid fa-trash"></i>
                    </button>
                  </div>
                  <select
                    className="tarjeta-cita__estado-select"
                    title="Cambiar estado"
                    value={cita.estado}
                    onChange={(e) => cambiarEstadoCita(cita, e.target.value)}
                  >
                    {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
                  </select>
                </div>
              </article>
            ))}
          </div>

          {citasFiltradas.length === 0 && (
            <p className="lista-citas__vacio" style={{ display: "block" }}>No hay citas que coincidan con tu búsqueda.</p>
          )}
        </section>

        {/* ---------- FORMULARIO ---------- */}
        <aside className="columna-formulario" ref={columnaFormularioRef}>
          <form className="tarjeta-formulario" onSubmit={manejarEnvioFormulario} noValidate>
            <h2 className="tarjeta-formulario__titulo">
              <i className={`fa-solid ${modoEdicion ? "fa-pen-to-square" : "fa-calendar-plus"}`}></i>
              {modoEdicion ? " Editar cita" : " Nueva cita"}
            </h2>

            <div className="campo">
              <label htmlFor="nombre">Nombre completo</label>
              <input id="nombre" type="text" maxLength={60} placeholder="Ej: María Fernanda Ríos"
                value={formulario.nombre} onChange={manejarCambioCampo}
                className={errores.nombre ? "campo--invalido" : ""} />
              <span className="campo__error">{errores.nombre}</span>
            </div>

            <div className="campo-grupo">
              <div className="campo">
                <label htmlFor="telefono">Teléfono</label>
                <input id="telefono" type="text" maxLength={15} placeholder="Ej: 3001234567"
                  value={formulario.telefono} onChange={manejarCambioCampo}
                  className={errores.telefono ? "campo--invalido" : ""} />
                <span className="campo__error">{errores.telefono}</span>
              </div>
              <div className="campo">
                <label htmlFor="correo">Correo electrónico</label>
                <input id="correo" type="email" placeholder="Ej: correo@dominio.com"
                  value={formulario.correo} onChange={manejarCambioCampo}
                  className={errores.correo ? "campo--invalido" : ""} />
                <span className="campo__error">{errores.correo}</span>
              </div>
            </div>

            <div className="campo-grupo">
              <div className="campo">
                <label htmlFor="fecha">Fecha</label>
                <input id="fecha" type="date" min={fechaHoyISO()}
                  value={formulario.fecha} onChange={manejarCambioCampo}
                  className={errores.fecha ? "campo--invalido" : ""} />
                <span className="campo__error">{errores.fecha}</span>
              </div>
              <div className="campo">
                <label htmlFor="hora">Hora</label>
                <input id="hora" type="time"
                  value={formulario.hora} onChange={manejarCambioCampo}
                  className={errores.hora ? "campo--invalido" : ""} />
                <span className="campo__error">{errores.hora}</span>
              </div>
            </div>

            <div className="campo-grupo">
              <div className="campo">
                <label htmlFor="servicio">Tipo de servicio</label>
                <select id="servicio" value={formulario.servicio} onChange={manejarCambioCampo}
                  className={errores.servicio ? "campo--invalido" : ""}>
                  <option value="">Selecciona un servicio</option>
                  {SERVICIOS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <span className="campo__error">{errores.servicio}</span>
              </div>
              <div className="campo">
                <label htmlFor="estado">Estado</label>
                <select id="estado" value={formulario.estado} onChange={manejarCambioCampo}>
                  {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
                </select>
              </div>
            </div>

            <div className="campo">
              <label htmlFor="observaciones">Observaciones <span>{formulario.observaciones.length}/{LONGITUD_MAX_OBSERVACIONES}</span></label>
              <textarea id="observaciones" maxLength={LONGITUD_MAX_OBSERVACIONES} rows={3}
                placeholder="Notas adicionales sobre la cita..."
                value={formulario.observaciones} onChange={manejarCambioCampo}
                className={errores.observaciones ? "campo--invalido" : ""}></textarea>
              <span className="campo__error">{errores.observaciones}</span>
            </div>

            {advertenciaCampos && <p className="campo__advertencia visible">{advertenciaCampos}</p>}

            <div className="tarjeta-formulario__acciones">
              <button type="submit" className="boton boton--primario">
                <i className="fa-solid fa-floppy-disk"></i> Guardar cita
              </button>
              {modoEdicion && (
                <button type="button" className="boton boton--ghost" onClick={reiniciarFormulario}>
                  Cancelar edición
                </button>
              )}
            </div>
          </form>
        </aside>
      </main>

      {/* ===================== MODAL ===================== */}
      {modal.visible && (
        <div className="modal-fondo" onClick={(e) => { if (e.target === e.currentTarget) cerrarModal(); }}>
          <div className="modal" role="dialog" aria-modal="true">
            <p className="modal__icono"><i className="fa-solid fa-triangle-exclamation"></i></p>
            <p className="modal__mensaje">{modal.mensaje}</p>
            <div className="modal__acciones">
              <button className="boton boton--ghost" onClick={cerrarModal}>Cancelar</button>
              <button className="boton boton--peligro" onClick={confirmarModal}>Confirmar</button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== TOASTS ===================== */}
      <div className="toast-contenedor" aria-live="polite">
        {toasts.map((toast) => (
          <div className={`toast toast--${toast.tipo}`} key={toast.id}>
            <i className={ICONOS_TOAST[toast.tipo] || ICONOS_TOAST.info}></i>
            <span>{toast.mensaje}</span>
          </div>
        ))}
      </div>
    </>
  );
}