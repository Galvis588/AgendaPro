import { getCitas, postCita, patchCita, deleteCita } from "./services/citasApi";
import { useState, useEffect } from "react";
import "./App.css";
import FormularioCita from "./components/FormularioCita";
import CitaCard from "./components/CitaCard";
import {
  SERVICIOS, ESTADOS, CLAVES, HORA_INICIO, HORA_FIN,
  generarId, fechaHoyISO, horaAMinutos,
} from "./utils";
import { useContext } from "react";
import { AuthContext } from "./context/AuthContext";
import LoginForm from "./components/LoginForm";
import RegisterForm from "./components/RegisterForm";

const ICONOS_TOAST = {
  exito: "fa-solid fa-circle-check",
  error: "fa-solid fa-circle-exclamation",
  info: "fa-solid fa-circle-info",
};

export default function App() {
  /* =======================================================================
     ESTADO GLOBAL
     ======================================================================= */
  const [citas, setCitas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorGlobal, setErrorGlobal] = useState(false);

  const [tema, setTema] = useState(() => localStorage.getItem(CLAVES.TEMA) || "claro");
  const [sonidoActivado, setSonidoActivado] = useState(() => {
    const guardado = localStorage.getItem(CLAVES.SONIDO);
    return guardado === null ? true : JSON.parse(guardado);
  });
  const { usuarioActual, cargandoSesion, cerrarSesion } = useContext(AuthContext);
  const [mostrarRegistro, setMostrarRegistro] = useState(false);

  const [citaEnEdicion, setCitaEnEdicion] = useState(null); // null = modo "Nueva cita"

  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroServicio, setFiltroServicio] = useState("");
  const [filtroFecha, setFiltroFecha] = useState("");
  const [filtroSoloHoy, setFiltroSoloHoy] = useState(false);
  const [ordenarPor, setOrdenarPor] = useState("fecha-asc");

  const [modal, setModal] = useState({ visible: false, mensaje: "", onConfirm: null });
  const [toasts, setToasts] = useState([]);
  const esAdmin = usuarioActual?.rol === "admin";

  /* =======================================================================
     PERSISTENCIA EN localStorage
     Cada vez que el estado correspondiente cambia, useEffect lo vuelve a
     guardar automáticamente.
     ======================================================================= */

  useEffect(() => {
    document.body.dataset.tema = tema;
    localStorage.setItem(CLAVES.TEMA, tema);
  }, [tema]);

  useEffect(() => {
    localStorage.setItem(CLAVES.SONIDO, JSON.stringify(sonidoActivado));
  }, [sonidoActivado]);




useEffect(() => {
  let activo = true;
  async function inicializar() {
    try {
      const datos = await getCitas();
      if (!activo) return;
      setCitas(datos);
      setErrorGlobal(false);
      if (usuarioActual) {
        mostrarBienvenida(datos);
      }
    } catch (error) {
      if (!activo) return;
      setErrorGlobal(true);
    } finally {
      if (activo) setCargando(false);
    }
  }
  inicializar();
  return () => { activo = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [usuarioActual]);

async function reintentarConexion() {
  setCargando(true);
  try {
    const datos = await getCitas();
    setCitas(datos);
    setErrorGlobal(false);
    mostrarToast("exito", "Conexión restablecida.");
  } catch (error) {
    setErrorGlobal(true);
  } finally {
    setCargando(false);
  }
}

function mostrarBienvenida(citasCargadas) {
  if (!usuarioActual || !usuarioActual.nombre) return;
  const horaActual = new Date().getHours();
  let saludoHora = "Buenos días";
  if (horaActual >= 12 && horaActual < 19) saludoHora = "Buenas tardes";
  else if (horaActual >= 19 || horaActual < 5) saludoHora = "Buenas noches";

  const hoy = fechaHoyISO();
  const citasHoy = citasCargadas.filter((c) => c.fecha === hoy && c.estado !== "Cancelada").length;
  let mensaje = `${saludoHora}, ${usuarioActual.nombre}. `;
  mensaje += citasHoy > 0
    ? `Tienes ${citasHoy} cita${citasHoy === 1 ? "" : "s"} programada${citasHoy === 1 ? "" : "s"} para hoy.`
    : "No tienes citas programadas para hoy.";

  setTimeout(() => mostrarToast("info", mensaje), 500);
}

  /* =======================================================================
     SONIDO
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
     TOASTS Y MODAL
     ======================================================================= */
  function mostrarToast(tipo, mensaje) {
    const id = generarId();
    setToasts((anteriores) => [...anteriores, { id, tipo, mensaje }]);
    setTimeout(() => setToasts((anteriores) => anteriores.filter((t) => t.id !== id)), 3200);
  }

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
     CRUD — recibido desde FormularioCita y CitaCard vía props
     Todas las actualizaciones son inmutables: spread para agregar,
     map para editar/cambiar estado, filter para eliminar.
     ======================================================================= */
async function manejarGuardarCita(datos) {
  if (citaEnEdicion) {
    pedirConfirmacion("¿Deseas guardar los cambios realizados en esta cita?", async () => {
      try {
        const citaActualizada = await patchCita(citaEnEdicion.id, datos);
        setCitas((anteriores) => anteriores.map((c) => (c.id === citaEnEdicion.id ? citaActualizada : c)));
        mostrarToast("exito", "Cita actualizada.");
        setCitaEnEdicion(null);
      } catch (error) {
        mostrarToast("error", "No se pudo actualizar la cita. Intenta de nuevo.");
      }
    });
  } else {
    try {
      const nuevaCita = { id: generarId(), creadoEn: new Date().toISOString(), ...datos };
      const citaCreada = await postCita(nuevaCita);
      setCitas((anteriores) => [...anteriores, citaCreada]);
      reproducirSonidoNotificacion();
      mostrarToast("exito", "Cita registrada correctamente.");
    } catch (error) {
      mostrarToast("error", "No se pudo registrar la cita. Intenta de nuevo.");
    }
  }
}

function eliminarCita(id) {
  const cita = citas.find((c) => c.id === id);
  if (!cita) return;
  pedirConfirmacion(`¿Deseas eliminar la cita de "${cita.nombre}"? Esta acción no se puede deshacer.`, async () => {
    try {
      await deleteCita(id);
      setCitas((anteriores) => anteriores.filter((c) => c.id !== id));
      mostrarToast("error", "Cita eliminada.");
      if (citaEnEdicion?.id === id) setCitaEnEdicion(null);
    } catch (error) {
      mostrarToast("error", "No se pudo eliminar la cita. Intenta de nuevo.");
    }
  });
}

function cambiarEstadoCita(cita, nuevoEstado) {
  pedirConfirmacion(`¿Cambiar el estado de "${cita.nombre}" a "${nuevoEstado}"?`, async () => {
    try {
      const citaActualizada = await patchCita(cita.id, { estado: nuevoEstado });
      setCitas((anteriores) => anteriores.map((c) => (c.id === cita.id ? citaActualizada : c)));
      mostrarToast("info", `Estado actualizado a "${nuevoEstado}".`);
    } catch (error) {
      mostrarToast("error", "No se pudo actualizar el estado. Intenta de nuevo.");
    }
  });
}

  /* =======================================================================
     FILTRADO Y ORDENAMIENTO (derivado del estado, sin mutar `citas`)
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
     DASHBOARD, PRÓXIMA CITA Y PULSO DE OCUPACIÓN (valores derivados)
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
    ? `Bienvenido, ${usuarioActual?.nombre}. Hoy tienes ${citasHoyCount} cita${citasHoyCount === 1 ? "" : "s"} programada${citasHoyCount === 1 ? "" : "s"}.`
    : `Bienvenido, ${usuarioActual?.nombre}. No tienes citas programadas para hoy.`;


  /* =======================================================================
     RENDER
     ======================================================================= */


     if (cargandoSesion) {
     return <div className="pantalla-carga">Verificando sesión...</div>;
     }

     if (!usuarioActual) {
     return mostrarRegistro ? (
    <RegisterForm onRegistroExitoso={() => setMostrarRegistro(false)} onIrALogin={() => setMostrarRegistro(false)} />
     ) : (
    <LoginForm onIrARegistro={() => setMostrarRegistro(true)} />
    );
    }

     if (errorGlobal) {
  return (
    <div className="pantalla-error">
      <div className="pantalla-error__caja">
        <p className="pantalla-error__icono">
          <i className="fa-solid fa-plug-circle-xmark"></i>
        </p>
        <h1 className="pantalla-error__titulo">No se pudo conectar con el servidor</h1>
        <p className="pantalla-error__mensaje">
          AgendaPro no pudo comunicarse con la API. Verifica que json-server esté corriendo
          (<code>npm run server</code>) e inténtalo de nuevo.
        </p>
        <button className="boton boton--primario" onClick={reintentarConexion}>
          <i className="fa-solid fa-rotate-right"></i> Reintentar
        </button>
      </div>
    </div>
  );
}

if (cargando) {
  
  return <div className="pantalla-carga">Cargando citas...</div>;
}
  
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
          <div className="avatar">{usuarioActual.nombre.trim().charAt(0).toUpperCase()}</div>
          <div>
            <p className="encabezado__saludo">{textoSaludo}</p>
            <p className="encabezado__fecha">{fechaHoyLegible}</p>
          </div>
        </div>

        <div className="encabezado__acciones">
          <button className="boton-icono" title="Cerrar sesión" onClick={cerrarSesion}>
            <i className="fa-solid fa-right-from-bracket"></i>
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
        <div className="tarjeta-stat">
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
              <div key={i} className="pulso__segmento" title={seg.titulo}
                data-ocupado={seg.ocupado} data-estado={seg.estado || undefined}></div>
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
              <CitaCard
                key={cita.id}
                cita={cita}
                puedeEditar={esAdmin || cita.correo === usuarioActual.correo}
                puedeEliminar={esAdmin || cita.correo === usuarioActual.correo}
                puedeCambiarEstado={esAdmin}
                onEditar={setCitaEnEdicion}
                onEliminar={eliminarCita}
                onCambiarEstado={cambiarEstadoCita}
              />
            ))}
          </div>

          {citasFiltradas.length === 0 && (
            <p className="lista-citas__vacio" style={{ display: "block" }}>No hay citas que coincidan con tu búsqueda.</p>
          )}
        </section>

        {/* ---------- FORMULARIO ---------- */}
        <FormularioCita
          citas={citas}
          citaEnEdicion={citaEnEdicion}
          onGuardar={manejarGuardarCita}
          onCancelarEdicion={() => setCitaEnEdicion(null)}
          correoBloqueado={esAdmin ? null : usuarioActual.correo}
          puedeCambiarEstado={esAdmin}
        />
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