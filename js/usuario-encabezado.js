(() => {
  const API_USUARIOS_URL = "https://api-proyecto-db-nu-bank-production.up.railway.app/cuentas";
  const sesion = window.sesionActual;
  let isLoading = true;
  let hasCachedUser = false;

  function actualizarEstadoCarga() {
    for (const id of [
      "saludoUsuario",
      "nombreUsuario",
      "nombreEncabezado",
      "correoEncabezado",
      "avatarUsuario",
      "nombreTitular",
      "titular-operaciones",
      "titular-historial",
      "avatarPerfil",
      "nombrePerfil",
      "correoPerfil",
      "documentoPerfil"
    ]) {
      const elemento = document.getElementById(id);
      const cargandoDocumento = id === "documentoPerfil";
      if (elemento) {
        elemento.setAttribute(
          "aria-busy",
          String(isLoading && (!hasCachedUser || cargandoDocumento))
        );
      }
    }
  }

  function actualizarTexto(elemento, texto) {
    if (!elemento || elemento.textContent === texto) return;

    elemento.textContent = texto;
    elemento.classList.add("user-data-transition", "user-data-entering");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        elemento.classList.remove("user-data-entering");
      });
    });
  }

  function actualizarEncabezado(usuario, desdeCache = false) {
    const nombre = String(usuario.nombreCompleto || usuario.nombre || "").trim();
    const correo = String(usuario.email || "").trim();
    if (!nombre || !correo) {
      throw new Error("El usuario no tiene nombre y correo válidos.");
    }

    const saludo = `Hola, ${nombre}`;
    const inicial = nombre.charAt(0).toUpperCase();

    for (const id of ["saludoUsuario", "nombreUsuario"]) {
      actualizarTexto(document.getElementById(id), saludo);
    }

    const nombreElemento = document.getElementById("nombreEncabezado");
    const correoElemento = document.getElementById("correoEncabezado");
    const avatar = document.getElementById("avatarUsuario");
    const titular = document.getElementById("nombreTitular");
    const titularOperaciones = document.getElementById("titular-operaciones");
    const titularHistorial = document.getElementById("titular-historial");
    const nombrePerfil = document.getElementById("nombrePerfil");
    const correoPerfil = document.getElementById("correoPerfil");
    const avatarPerfil = document.getElementById("avatarPerfil");
    const documentoPerfil = document.getElementById("documentoPerfil");
    actualizarTexto(nombreElemento, nombre);
    actualizarTexto(correoElemento, correo);
    actualizarTexto(avatar, inicial);
    actualizarTexto(titular, `Titular: ${nombre}`);
    actualizarTexto(titularOperaciones, `Titular: ${nombre}`);
    actualizarTexto(titularHistorial, `Titular: ${nombre}`);
    actualizarTexto(nombrePerfil, nombre);
    actualizarTexto(correoPerfil, correo);
    actualizarTexto(avatarPerfil, inicial);
    if (documentoPerfil && !desdeCache) {
      actualizarTexto(
        documentoPerfil,
        `Documento: ${usuario.documento || usuario.numeroDocumento || "No disponible"}`
      );
    }

    if (correoElemento) {
      correoElemento.removeAttribute("title");
      delete correoElemento.dataset.stale;
    }

    hasCachedUser = desdeCache;
    if (!desdeCache) {
      isLoading = false;
      if (sesion) {
        sesion.nombre = nombre;
        sesion.email = correo;
        const almacenamiento = localStorage.getItem("sesion")
          ? localStorage
          : sessionStorage.getItem("sesion")
            ? sessionStorage
            : null;
        almacenamiento?.setItem("sesion", JSON.stringify(sesion));
      }
    }
    actualizarEstadoCarga();
  }

  function mostrarErrorEncabezado(error) {
    console.error("Error al cargar los datos del encabezado:", error);

    isLoading = false;
    actualizarEstadoCarga();

    if (hasCachedUser) {
      const correoElemento = document.getElementById("correoEncabezado");
      const titular = document.getElementById("nombreTitular");
      const titularOperaciones = document.getElementById("titular-operaciones");
      const titularHistorial = document.getElementById("titular-historial");
      if (correoElemento) {
        correoElemento.title = "No se pudo actualizar; se muestra la última información guardada.";
        correoElemento.dataset.stale = "true";
      }
      if (titular) {
        titular.title = "No se pudo actualizar; se muestra la última información guardada.";
        titular.dataset.stale = "true";
      }
      for (const elemento of [titularOperaciones, titularHistorial]) {
        if (elemento) {
          elemento.title = "No se pudo actualizar; se muestra la última información guardada.";
          elemento.dataset.stale = "true";
        }
      }
      return;
    }

    for (const id of ["saludoUsuario", "nombreUsuario"]) {
      const elemento = document.getElementById(id);
      if (elemento) elemento.textContent = "Datos no disponibles";
    }

    const nombreElemento = document.getElementById("nombreEncabezado");
    const correoElemento = document.getElementById("correoEncabezado");
    const avatar = document.getElementById("avatarUsuario");
    const titular = document.getElementById("nombreTitular");
    const titularOperaciones = document.getElementById("titular-operaciones");
    const titularHistorial = document.getElementById("titular-historial");
    actualizarTexto(nombreElemento, "No disponible");
    actualizarTexto(correoElemento, "No disponible");
    actualizarTexto(avatar, "!");
    actualizarTexto(titular, "Titular no disponible");
    actualizarTexto(titularOperaciones, "Titular no disponible");
    actualizarTexto(titularHistorial, "Titular no disponible");
  }

  window.actualizarEncabezadoUsuario = actualizarEncabezado;
  actualizarEstadoCarga();

  if (
    sesion?.id &&
    typeof sesion.nombre === "string" &&
    sesion.nombre.trim() &&
    typeof sesion.email === "string" &&
    sesion.email.trim()
  ) {
    actualizarEncabezado({
      nombreCompleto: sesion.nombre,
      email: sesion.email
    }, true);
  }

  window.usuarioActualPromise = (async () => {
    try {
      if (!sesion?.id) {
        throw new Error("No se encontró el usuario en la sesión.");
      }

      const respuesta = await fetch(
        `${API_USUARIOS_URL}/${encodeURIComponent(sesion.id)}`
      );
      if (!respuesta.ok) {
        throw new Error("No se pudieron consultar los datos del usuario.");
      }

      const usuario = await respuesta.json();
      if (!usuario || typeof usuario !== "object" || Array.isArray(usuario)) {
        throw new Error("La respuesta del usuario no es válida.");
      }

      actualizarEncabezado(usuario);
      return usuario;
    } catch (error) {
      mostrarErrorEncabezado(error);
      return null;
    }
  })();
})();
