import { createContext, useContext, useState, useEffect } from "react";
import { buscarUsuarioPorCorreo, registrarUsuario } from "../services/authApi";

export const AuthContext = createContext(null);

const CLAVE_SESION = "agendapro_sesion";

export function AuthProvider({ children }) {
  const [usuarioActual, setUsuarioActual] = useState(null);
  const [cargandoSesion, setCargandoSesion] = useState(true);
  const [verificando, setVerificando] = useState(false);

  useEffect(() => {
    const guardado = localStorage.getItem(CLAVE_SESION);
    if (guardado) {
      try {
        setUsuarioActual(JSON.parse(guardado));
      } catch {
        localStorage.removeItem(CLAVE_SESION);
      }
    }
    setCargandoSesion(false);
  }, []);

  function guardarSesion(usuario) {
    const { password, ...usuarioSinPassword } = usuario;
    localStorage.setItem(CLAVE_SESION, JSON.stringify(usuarioSinPassword));
    setUsuarioActual(usuarioSinPassword);
  }

  async function iniciarSesion({ correo = "", password = "" } = {}) {
    setVerificando(true);
    try {
      const correoLimpio = correo.trim().toLowerCase();
      const passwordLimpio = password.trim();

      if (!correoLimpio || !passwordLimpio) {
        throw new Error("Correo y contraseña son obligatorios.");
      }

      const usuario = await buscarUsuarioPorCorreo(correoLimpio);
      if (!usuario || usuario.password !== passwordLimpio) {
        throw new Error("Correo o contraseña incorrectos.");
      }

      guardarSesion(usuario);
      return usuario;
    } finally {
      setVerificando(false);
    }
  }

  async function registrarse({ nombre, correo, password }) {
    const nombreLimpio = nombre.trim();
    const correoLimpio = correo.trim().toLowerCase();
    const passwordLimpio = password.trim();

    if (!nombreLimpio || !correoLimpio || !passwordLimpio) {
      throw new Error("Todos los campos son obligatorios.");
    }

    const existente = await buscarUsuarioPorCorreo(correoLimpio);
    if (existente) {
      throw new Error("Ya existe una cuenta con ese correo.");
    }

    const nuevoUsuario = await registrarUsuario({
      nombre: nombreLimpio,
      correo: correoLimpio,
      password: passwordLimpio,
      rol: "usuario",
    });

    guardarSesion(nuevoUsuario);
    return nuevoUsuario;
  }

  function cerrarSesion() {
    localStorage.removeItem(CLAVE_SESION);
    setUsuarioActual(null);
  }

  return (
    <AuthContext.Provider
      value={{
        usuarioActual,
        cargandoSesion,
        verificando,
        iniciarSesion,
        registrarse,
        cerrarSesion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) {
    throw new Error("useAuth debe usarse dentro de un AuthProvider.");
  }
  return contexto;
}