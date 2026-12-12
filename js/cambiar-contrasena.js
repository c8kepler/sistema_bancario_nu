// URL de la API de usuarios
const API_CONTRASENAS_URL = "https://api-proyecto-db-nu-bank-production.up.railway.app/cuentas";

// Obtener la sesión del usuario
const sesionContrasena = window.sesionActual;

// Obtener el formulario y sus campos
const formularioContrasena = document.getElementById("formContrasena");
const campoContrasenaActual = document.getElementById("contrasenaActual");
const campoNuevaContrasena = document.getElementById("nuevaContrasena");
const campoConfirmarContrasena = document.getElementById("confirmarContrasena");

// Validar que las dos contraseñas nuevas sean iguales
function validarCoincidencia() {
    if (
        campoConfirmarContrasena.value &&
        campoNuevaContrasena.value !== campoConfirmarContrasena.value
    ) {
        campoConfirmarContrasena.setCustomValidity(
            "Las contraseñas no coinciden."
        );
    } else {
        campoConfirmarContrasena.setCustomValidity("");
    }
}

// Escuchar los cambios en los campos
campoNuevaContrasena.addEventListener("input", validarCoincidencia);
campoConfirmarContrasena.addEventListener("input", validarCoincidencia);

// Escuchar el envío del formulario
formularioContrasena.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    // Validar los campos del formulario
    validarCoincidencia();

    if (!formularioContrasena.checkValidity()) {
        formularioContrasena.reportValidity();
        return;
    }

    try {
        // Consultar el usuario que inició sesión
        const respuesta = await fetch(
            `${API_CONTRASENAS_URL}/${encodeURIComponent(sesionContrasena.id)}`
        );

        if (!respuesta.ok) {
            throw new Error("No fue posible consultar tu cuenta.");
        }

        const usuario = await respuesta.json();

        // Comprobar la contraseña actual
        if (usuario.password !== campoContrasenaActual.value) {
            Swal.fire({
                icon: "error",
                title: "Contraseña incorrecta",
                text: "La contraseña actual no es correcta."
            });

            campoContrasenaActual.value = "";
            campoContrasenaActual.focus();
            return;
        }

        // Actualizar la contraseña en Railway
        const respuestaActualizacion = await fetch(
            `${API_CONTRASENAS_URL}/${encodeURIComponent(sesionContrasena.id)}`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    password: campoNuevaContrasena.value
                })
            }
        );

        if (!respuestaActualizacion.ok) {
            throw new Error("No fue posible actualizar tu contraseña.");
        }

        // Limpiar los campos del formulario
        formularioContrasena.reset();

        // Mostrar confirmación
        Swal.fire({
            icon: "success",
            title: "Contraseña actualizada",
            text: "Tu contraseña se cambió correctamente."
        });

    } catch (error) {
        Swal.fire({
            icon: "error",
            title: "Error",
            text: error.message || "No fue posible verificar tu contraseña."
        });
    }
});