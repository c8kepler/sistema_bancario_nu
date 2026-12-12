const API_USUARIOS_URL = "https://api-proyecto-db-nu-bank-production.up.railway.app/cuentas";

// Obtener el formulario y campos
const formularioPerfil = document.getElementById("formPerfil");
const campoNombre = document.getElementById("nombreCompleto");
const campoCorreo = document.getElementById("correo");
const campoTelefono = document.getElementById("telefono");

// Se guardan los datos del usuario que inició sesión
let usuarioActual = null;

// Consultar los usuarios y cargar la información del perfil
async function cargarPerfil() {
    try {
        const usuario = await window.usuarioActualPromise;

        if (!usuario) {
            throw new Error("No se encontró la información del usuario.");
        }

        usuarioActual = usuario;

        // Obtener los datos del usuario
        const nombre = usuario.nombreCompleto || usuario.nombre || "Usuario";
        const correo = usuario.email || "";
        const documento = usuario.documento || usuario.numeroDocumento || "";
        const telefono = usuario.telefono || "";

        // Actualizar el avatar del perfil
        const inicial = nombre.trim().charAt(0).toUpperCase() || "U";
        document.getElementById("avatarPerfil").textContent = inicial;

        // Actualizar la tarjeta del perfil
        document.getElementById("nombrePerfil").textContent = nombre;
        document.getElementById("correoPerfil").textContent = correo;
        document.getElementById("documentoPerfil").textContent = `Documento: ${documento}`;

        // Rellenar el formulario
        document.getElementById("nombreCompleto").value = nombre;
        document.getElementById("correo").value = correo;
        document.getElementById("telefono").value = telefono;
        document.getElementById("documento").value = documento;

    } catch (error) {
        console.error("Error al cargar el perfil:", error);
        const sesionGuardada = window.sesionActual;
        if (!sesionGuardada?.nombre || !sesionGuardada?.email) {
            document.getElementById("nombrePerfil").textContent = "No disponible";
            document.getElementById("correoPerfil").textContent = "No disponible";
            document.getElementById("avatarPerfil").textContent = "!";
        }
        document.getElementById("documentoPerfil").textContent = "Documento no disponible";

        Swal.fire({
            icon: "error",
            title: "Error",
            text: error.message || "No fue posible cargar tu perfil."
        });
    }
}

// Guardar los cambios del perfil
async function guardarPerfil(evento) {
    evento.preventDefault();

    try {

        // Obtener los valores escritos en el formulario
        const nombreNuevo = campoNombre.value.trim();
        const correoNuevo = campoCorreo.value.trim().toLowerCase();
        const telefonoNuevo = campoTelefono.value.trim();

        // Validar que no existan campos vacíos
        if (!nombreNuevo || !correoNuevo || !telefonoNuevo) {
            Swal.fire({
                icon: "warning",
                title: "Campos incompletos",
                text: "Por favor, completa todos los campos."
            });

            return;
        }

        // Consultar los usuarios registrados
        const respuestaUsuarios = await fetch(API_USUARIOS_URL);

        if (!respuestaUsuarios.ok) {
            throw new Error("No fue posible validar el correo electrónico.");
        }

        const usuarios = await respuestaUsuarios.json();

        // Comprobar si otro usuario ya tiene ese correo
        const correoExiste = usuarios.some((usuario) =>
            usuario.email?.toLowerCase() === correoNuevo &&
            String(usuario.id) !== String(usuarioActual.id)
        );

        if (correoExiste) {
            Swal.fire({
                icon: "warning",
                title: "Correo ya registrado",
                text: "Este correo electrónico pertenece a otro usuario."
            });

            return;
        }

        // Actualizar los datos del usuario en Railway
        const respuesta = await fetch(
            `${API_USUARIOS_URL}/${encodeURIComponent(usuarioActual.id)}`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    nombre: nombreNuevo,
                    nombreCompleto: nombreNuevo,
                    email: correoNuevo,
                    telefono: telefonoNuevo
                })
            }
        );

        if (!respuesta.ok) {
            throw new Error("No fue posible actualizar tu perfil.");
        }

        const usuarioActualizado = await respuesta.json();

        // Actualizar los datos del usuario en memoria
        usuarioActual = usuarioActualizado;
        window.actualizarEncabezadoUsuario(usuarioActualizado);

        // Actualizar la tarjeta del perfil
        document.getElementById("nombrePerfil").textContent = nombreNuevo;
        document.getElementById("correoPerfil").textContent = correoNuevo;

        // Actualizar las iniciales de los avatares
        const inicial = nombreNuevo.trim().charAt(0).toUpperCase() || "U";

        document.getElementById("avatarPerfil").textContent = inicial;

        Swal.fire({
            icon: "success",
            title: "Perfil actualizado",
            text: "Tus datos personales se actualizaron correctamente."
        });

    } catch (error) {
        console.error("Error al actualizar el perfil:", error);

        Swal.fire({
            icon: "error",
            title: "Error al actualizar",
            text: error.message || "No fue posible actualizar tus datos."
        });
    }

}

// Escuchar el envío del formulario
formularioPerfil.addEventListener("submit", guardarPerfil);

// Cargar la información del perfil
cargarPerfil();
