(() => {
  const API_USUARIOS_URL = "https://api-proyecto-db-nu-bank-production.up.railway.app/cuentas";
  const sesion = window.sesionActual;

  function actualizarEncabezado(usuario) {
    const nombre = usuario.nombreCompleto || usuario.nombre || "Usuario";
    const correo = usuario.email || "";
    const saludo = `Hola, ${nombre}`;
    const inicial = nombre.trim().charAt(0).toUpperCase() || "U";

    for (const id of ["saludoUsuario", "nombreUsuario"]) {
      const elemento = document.getElementById(id);
      if (elemento) elemento.textContent = saludo;
    }

    const nombreElemento = document.getElementById("nombreEncabezado");
    const correoElemento = document.getElementById("correoEncabezado");
    const avatar = document.getElementById("avatarUsuario");
    if (nombreElemento) nombreElemento.textContent = nombre;
    if (correoElemento) correoElemento.textContent = correo;
    if (avatar) avatar.textContent = inicial;

    sesion.nombre = nombre;
    sesion.email = correo;
    const almacenamiento = localStorage.getItem("sesion")
      ? localStorage
      : sessionStorage.getItem("sesion")
        ? sessionStorage
        : null;
    almacenamiento?.setItem("sesion", JSON.stringify(sesion));
  }

  function mostrarErrorEncabezado(error) {
    console.error("Error al cargar los datos del encabezado:", error);

    for (const id of ["saludoUsuario", "nombreUsuario"]) {
      const elemento = document.getElementById(id);
      if (elemento) elemento.textContent = "No fue posible cargar tus datos";
    }

    const nombreElemento = document.getElementById("nombreEncabezado");
    const correoElemento = document.getElementById("correoEncabezado");
    const avatar = document.getElementById("avatarUsuario");
    if (nombreElemento) nombreElemento.textContent = "No disponible";
    if (correoElemento) correoElemento.textContent = "No disponible";
    if (avatar) avatar.textContent = "!";
  }

  window.actualizarEncabezadoUsuario = actualizarEncabezado;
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
      if (!usuario || typeof usuario !== "object") {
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
