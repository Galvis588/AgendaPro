import { useState, useEffect, useRef } from "react";
import {
  SERVICIOS, ESTADOS, FORMULARIO_INICIAL, LONGITUD_MAX_OBSERVACIONES,
  fechaHoyISO, validadores, validarFormulario,
} from "../utils";

/* =========================================================================
   FormularioCita
   - Mantiene su PROPIO estado de los campos (useState local).
   - Si recibe `citaEnEdicion`, se llena con esos datos (modo editar).
   - Al enviar, valida y le pasa los datos listos al padre con onGuardar.
     El padre (App.jsx) decide si es un alta o una edición.
   ========================================================================= */
export default function FormularioCita({ citas, citaEnEdicion, onGuardar, onCancelarEdicion, correoBloqueado, puedeCambiarEstado }) {
  const [formulario, setFormulario] = useState(FORMULARIO_INICIAL);
  const [errores, setErrores] = useState({});
  const contenedorRef = useRef(null);

  const modoEdicion = Boolean(citaEnEdicion);

  // Cuando el padre indica que hay una cita en edición, cargamos sus datos.
  // Cuando vuelve a ser null, limpiamos el formulario (modo "Nueva cita").
  useEffect(() => {
    if (citaEnEdicion) {
      setFormulario({
        nombre: citaEnEdicion.nombre,
        telefono: citaEnEdicion.telefono,
        correo: citaEnEdicion.correo,
        fecha: citaEnEdicion.fecha,
        hora: citaEnEdicion.hora,
        servicio: citaEnEdicion.servicio,
        estado: citaEnEdicion.estado,
        observaciones: citaEnEdicion.observaciones || "",
      });
      setErrores({});
      contenedorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
    setFormulario({
      ...FORMULARIO_INICIAL,
      correo: correoBloqueado || "",
    });
    setErrores({});
  }
}, [citaEnEdicion, correoBloqueado]);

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

  function manejarEnvio(evento) {
    evento.preventDefault();
    const datos = {
      ...formulario,
      nombre: formulario.nombre.trim(),
      telefono: formulario.telefono.trim(),
      correo: formulario.correo.trim(),
      observaciones: formulario.observaciones.trim(),
    };

    const idExcluir = citaEnEdicion ? citaEnEdicion.id : null;
    const { valido, errores: erroresValidacion } = validarFormulario(citas, datos, idExcluir);
    setErrores(erroresValidacion);
    if (!valido) return;

    // El formulario no decide si es alta o edición: solo entrega los datos limpios.
    onGuardar(datos);
    setFormulario(FORMULARIO_INICIAL);
    setErrores({});
  }

  return (
    <aside className="columna-formulario" ref={contenedorRef}>
      <form className="tarjeta-formulario" onSubmit={manejarEnvio} noValidate>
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
              disabled={Boolean(correoBloqueado) && !modoEdicion}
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
          {puedeCambiarEstado && (
          <div className="campo">
            <label htmlFor="estado">Estado</label>
            <select id="estado" value={formulario.estado} onChange={manejarCambioCampo}>
              {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
            </select>
          </div>
          )}
        </div>

        <div className="campo">
          <label htmlFor="observaciones">
            Observaciones <span>{formulario.observaciones.length}/{LONGITUD_MAX_OBSERVACIONES}</span>
          </label>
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
            <button type="button" className="boton boton--ghost" onClick={onCancelarEdicion}>
              Cancelar edición
            </button>
          )}
        </div>
      </form>
    </aside>
  );
}