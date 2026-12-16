const API_CUENTAS_URL = "https://api-proyecto-db-nu-bank-production.up.railway.app/cuentas";
const CODIGO_RECUPERACION = "4444";

document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("#recovery-form");
    const correo = document.querySelector("#correo");
    const codigo = document.querySelector("#codigo");
    const botonVerificar = document.querySelector("#verificar-codigo");
    const camposContrasena = document.querySelector("#nuevas-contrasenas");
    const nuevaContrasena = document.querySelector("#nueva-contrasena");
    const confirmarContrasena = document.querySelector("#confirmar-contrasena");
    const botonActualizar = document.querySelector("#actualizar-contrasena");

    if (
        !form || !correo || !codigo || !botonVerificar || !camposContrasena ||
        !nuevaContrasena || !confirmarContrasena || !botonActualizar
    ) {
        return;
    }

    let cuentaVerificada = null;

    botonVerificar.addEventListener("click", async () => {
        if (!correo.checkValidity()) {
            correo.reportValidity();
            return;
        }

        botonVerificar.disabled = true;

        try {
            const respuesta = await fetch(API_CUENTAS_URL);
            if (!respuesta.ok) {
                throw new Error("No fue posible consultar las cuentas.");
            }

            const cuentas = await respuesta.json();
            if (!Array.isArray(cuentas)) {
                throw new Error("La respuesta de cuentas no tiene un formato válido.");
            }

            const email = correo.value.trim().toLowerCase();
            cuentaVerificada = cuentas.find((cuenta) =>
                cuenta.email?.trim().toLowerCase() === email
            ) || null;

            if (!cuentaVerificada) {
                await Swal.fire({
                    icon: "error",
                    title: "Correo no encontrado",
                    text: "No encontramos una cuenta registrada con ese correo."
                });
                return;
            }

            if (codigo.value !== CODIGO_RECUPERACION) {
                cuentaVerificada = null;
                await Swal.fire({
                    icon: "error",
                    title: "Verificación fallida",
                    text: "codigo incorrecto"
                });
                codigo.focus();
                return;
            }

            correo.readOnly = true;
            codigo.readOnly = true;
            botonVerificar.hidden = true;
            camposContrasena.hidden = false;
            nuevaContrasena.focus();
        } catch (error) {
            console.error("Error al verificar el código de recuperación:", error);
            await Swal.fire({
                icon: "error",
                title: "No fue posible verificar",
                text: error.message || "Inténtalo de nuevo más tarde."
            });
        } finally {
            botonVerificar.disabled = false;
        }
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!cuentaVerificada) {
            await Swal.fire({
                icon: "warning",
                title: "Verifica tu cuenta",
                text: "Primero ingresa el correo y el código de demostración correctos."
            });
            return;
        }

        if (nuevaContrasena.value !== confirmarContrasena.value) {
            await Swal.fire({
                icon: "warning",
                title: "Las contraseñas no coinciden",
                text: "Confirma que ambas contraseñas sean iguales."
            });
            confirmarContrasena.focus();
            return;
        }

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        if (cuentaVerificada.id === undefined || cuentaVerificada.id === null) {
            await Swal.fire({
                icon: "error",
                title: "No fue posible actualizar",
                text: "La cuenta no tiene un identificador válido."
            });
            return;
        }

        botonActualizar.disabled = true;

        try {
            const respuesta = await fetch(
                `${API_CUENTAS_URL}/${encodeURIComponent(cuentaVerificada.id)}`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ password: nuevaContrasena.value })
                }
            );

            if (!respuesta.ok) {
                throw new Error("Railway no pudo actualizar la contraseña.");
            }

            await Swal.fire({
                icon: "success",
                title: "Contraseña actualizada",
                text: "Ya puedes iniciar sesión con tu nueva contraseña.",
                confirmButtonText: "Ir al inicio de sesión",
                confirmButtonColor: "#820ad1"
            });
            window.location.href = "./inicio-sesion.html";
        } catch (error) {
            console.error("Error al actualizar la contraseña:", error);
            await Swal.fire({
                icon: "error",
                title: "No fue posible actualizar",
                text: error.message || "Inténtalo de nuevo más tarde."
            });
        } finally {
            botonActualizar.disabled = false;
        }
    });
});
