import { useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import {useAuth} from "../context/AuthContext";

export default function RegisterForm({ onRegistroExitoso, onIrALogin }) {
  const { registrarse } = useAuth();
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState("");
  const [mensajeExito, setMensajeExito] = useState("");
  const [registrando, setRegistrando] = useState(false);

  function validar() {
    const nuevosErrores = {};
    if (!nombre.trim()) nuevosErrores.nombre = "El nombre es obligatorio.";
    if (!correo.trim()) nuevosErrores.correo = "El correo es obligatorio.";
    if (!password.trim()) nuevosErrores.password = "La contraseña es obligatoria.";
    else if (password.trim().length < 6) nuevosErrores.password = "Mínimo 6 caracteres.";
    if (confirmar.trim() !== password.trim()) nuevosErrores.confirmar = "Las contraseñas no coinciden.";
    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  }

  async function manejarEnvio(e) {
    e.preventDefault();
    setErrorGeneral("");
    setMensajeExito("");
    if (!validar()) return;

    setRegistrando(true);
    try {
      await registrarse({ nombre, correo, password });
      setMensajeExito("¡Cuenta creada con éxito! Iniciando sesión...");
      setTimeout(() => onRegistroExitoso?.(), 800);
    } catch (error) {
      setErrorGeneral(error.message);
    } finally {
      setRegistrando(false);
    }
  }

  return (
    <div className="pantalla-auth">
      <form className="formulario-auth" onSubmit={manejarEnvio}>
        <h1>Crear cuenta</h1>

        <label>
          Nombre
          <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} disabled={registrando} />
          {errores.nombre && <span className="error-campo">{errores.nombre}</span>}
        </label>

        <label>
          Correo
          <input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} disabled={registrando} />
          {errores.correo && <span className="error-campo">{errores.correo}</span>}
        </label>

        <label>
          Contraseña
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={registrando} />
          {errores.password && <span className="error-campo">{errores.password}</span>}
        </label>

        <label>
          Confirmar contraseña
          <input type="password" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} disabled={registrando} />
          {errores.confirmar && <span className="error-campo">{errores.confirmar}</span>}
        </label>

        {errorGeneral && <p className="error-general">{errorGeneral}</p>}
        {mensajeExito && <p className="mensaje-exito">{mensajeExito}</p>}

        <button type="submit" className="boton boton--primario" disabled={registrando}>
          {registrando ? "Creando cuenta..." : "Registrarme"}
        </button>

        <p className="auth-alternativa">
          ¿Ya tienes cuenta?{" "}
          <button type="button" className="enlace" onClick={onIrALogin}>
            Inicia sesión
          </button>
        </p>
      </form>
    </div>
  );
}