import { ESTADOS } from "../utils";

/* =========================================================================
   CitaCard
   - Componente "tonto": no tiene estado propio, solo recibe datos y
     funciones por props y las ejecuta cuando el usuario interactúa.
   ========================================================================= */
export default function CitaCard({ cita, onEditar, onEliminar, onCambiarEstado, puedeEditar, puedeEliminar, puedeCambiarEstado }) {
  return (
    <article className="tarjeta-cita" data-estado={cita.estado}>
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
          {puedeEditar && (
            <button className="boton-mini boton-mini--editar" title="Editar" onClick={() => onEditar(cita)}>
              <i className="fa-solid fa-pen"></i>
            </button>
          )}
          {puedeEliminar && (
            <button className="boton-mini boton-mini--eliminar" title="Eliminar" onClick={() => onEliminar(cita.id)}>
              <i className="fa-solid fa-trash"></i>
            </button>
          )}
        </div>
        {puedeCambiarEstado ? (
          <select
            className="tarjeta-cita__estado-select"
            title="Cambiar estado"
            value={cita.estado}
            onChange={(e) => onCambiarEstado(cita, e.target.value)}
          >
            {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        ) : (
          <span className={`insignia insignia--${cita.estado}`} title="Solo un administrador puede cambiar el estado">
            {cita.estado}
          </span>
        )}
      </div>
    </article>
  );
}