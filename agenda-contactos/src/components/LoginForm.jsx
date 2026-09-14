import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { validarLogin } from "../utils";

/* =========================================================================
   LoginForm
   - Mismo patrón de FormularioCita: estado local por campo, validación
     por campo con mensajes debajo, .trim() antes de validar/enviar.
   ========================================================================= */
export default function LoginForm({ onIrARegistro }) {
  const { iniciarSesion, verificando } = useAuth();
  const [formulario, setFormulario] = useState({ correo: "", password: "" });
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState("");

  function manejarCambioCampo(evento) {
    const { id, value } = evento.target;
    setFormulario((anterior) => ({ ...anterior, [id]: value }));
  }

  async function manejarEnvio(evento) {
    evento.preventDefault();
    setErrorGeneral("");

    const datos = { correo: formulario.correo.trim(), password: formulario.password };
    const { valido, errores: erroresValidacion } = validarLogin(datos);
    setErrores(erroresValidacion);
    if (!valido) return;

    try {
      await iniciarSesion(datos);
    } catch (error) {
      setErrorGeneral(error.message || "El correo o la contraseña no coinciden.");
    }
  }

  return (
    <form className="tarjeta-formulario tarjeta-auth" onSubmit={manejarEnvio} noValidate>
      <h2 className="tarjeta-formulario__titulo">
        <i className="fa-solid fa-right-to-bracket"></i> Iniciar sesión
      </h2>

      <div className="campo">
        <label htmlFor="correo">Correo electrónico</label>
        <input
          id="correo"
          type="email"
          placeholder="Ej: correo@dominio.com"
          value={formulario.correo}
          onChange={manejarCambioCampo}
          className={errores.correo ? "campo--invalido" : ""}
        />
        <span className="campo__error">{errores.correo}</span>
      </div>

      <div className="campo">
        <label htmlFor="password">Contraseña</label>
        <input
          id="password"
          type="password"
          placeholder="Tu contraseña"
          value={formulario.password}
          onChange={manejarCambioCampo}
          className={errores.password ? "campo--invalido" : ""}
        />
        <span className="campo__error">{errores.password}</span>
      </div>

      {errorGeneral && <p className="campo__advertencia visible">{errorGeneral}</p>}

      <div className="tarjeta-formulario__acciones">
        <button type="submit" className="boton boton--primario" disabled={verificando}>
          <i className="fa-solid fa-right-to-bracket"></i> {verificando ? "Ingresando..." : "Ingresar"}
        </button>
      </div>

      <p className="pantalla-auth__enlace">
        ¿No tienes cuenta?{" "}
        <button type="button" className="enlace-boton" onClick={onIrARegistro}>
          Regístrate aquí
        </button>
      </p>
    </form>
  );
}