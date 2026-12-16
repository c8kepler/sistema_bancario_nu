document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("#login-form");
    const correo = document.querySelector("#correo");
    const contrasena = document.querySelector("#contrasena");
    const botonMostrarContrasena = document.querySelector("#mostrar-contrasena");
    const recordar = document.querySelector("input[name='recordar']");
    const mensaje = document.querySelector("#login-mensaje");

    if (!form || !correo || !contrasena || !mensaje) return;

    botonMostrarContrasena?.addEventListener("click", () => {
        const mostrar = contrasena.type === "password";
        contrasena.type = mostrar ? "text" : "password";
        botonMostrarContrasena.textContent = mostrar ? "Ocultar" : "Mostrar";
        botonMostrarContrasena.setAttribute("aria-pressed", String(mostrar));
    });

    function mostrarMensaje(texto, tipo = "error") {
        mensaje.textContent = texto;
        mensaje.className = `login-message is-visible ${tipo === "exito" ? "success" : "error"}`;
    }

    function guardarSesion(sesion, mantenerSesion) {
        const sesionJSON = JSON.stringify(sesion);

        if (mantenerSesion) {
            localStorage.setItem("sesion", sesionJSON);
            sessionStorage.removeItem("sesion");
        } else {
            sessionStorage.setItem("sesion", sesionJSON);
            localStorage.removeItem("sesion");
        }
    }

    function obtenerSesion() {
        try {
            const sesionLocal = localStorage.getItem("sesion");
            if (sesionLocal) return JSON.parse(sesionLocal);

            const sesionTemporal = sessionStorage.getItem("sesion");
            return sesionTemporal ? JSON.parse(sesionTemporal) : null;
        } catch {
            return null;
        }
    }

    async function buscarCuenta(email) {
        const respuesta = await fetch(
            `https://api-proyecto-db-nu-bank-production.up.railway.app/cuentas?email=${encodeURIComponent(email)}`
        );

        if (!respuesta.ok) {
            throw new Error("No fue posible consultar las cuentas.");
        }

        const cuentas = await respuesta.json();
        return cuentas[0] || null;
    }

    window.cerrarSesion = function cerrarSesion() {
        localStorage.removeItem("sesion");
        sessionStorage.removeItem("sesion");
    };

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const email = correo.value.trim().toLowerCase();
        const boton = form.querySelector("button[type='submit']");
        const etiquetaBoton = boton.querySelector(".login-submit-label");

        try {
            boton.disabled = true;
            etiquetaBoton.textContent = "Verificando...";

            const cuenta = await buscarCuenta(email);

            if (!cuenta || cuenta.password !== contrasena.value) {
                mostrarMensaje("Correo o contraseña incorrectos.");
                contrasena.select();
                return;
            }

            const sesion = {
                id: cuenta.id,
                nombre: cuenta.nombre,
                email: cuenta.email,
                documento: cuenta.documento
            };

            guardarSesion(sesion, recordar?.checked === true);

            mostrarMensaje(`Bienvenido/a, ${cuenta.nombre}.`, "exito");
            setTimeout(() => {
                window.location.href = "./dashboard.html";
            }, 600);
        } catch {
            mostrarMensaje("No fue posible iniciar sesión.");
        } finally {
            boton.disabled = false;
            etiquetaBoton.textContent = "Iniciar sesión";
        }
    });
});
