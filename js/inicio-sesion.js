document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("#login-form");
    const correo = document.querySelector("#correo");
    const contrasena = document.querySelector("#contrasena");
    const recordar = document.querySelector("input[name='recordar']");
    const mensaje = document.querySelector("#login-mensaje");

    if (!form || !correo || !contrasena || !mensaje) return;

    function mostrarMensaje(texto, tipo = "error") {
        mensaje.textContent = texto;
        mensaje.className = `rounded-xl px-3 py-2 text-sm ${tipo === "exito"
            ? "bg-green-100 text-green-700"
            : "bg-red-100 text-red-700"}`;
    }

    async function crearHash(texto) {
        const bytes = new TextEncoder().encode(texto);
        const digest = await crypto.subtle.digest("SHA-256", bytes);
        return Array.from(new Uint8Array(digest), (byte) =>
            byte.toString(16).padStart(2, "0")
        ).join("");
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
        try {
            const respuesta = await fetch(
                `http://localhost:3000/cuentas?email=${encodeURIComponent(email)}`
            );

            if (respuesta.ok) {
                const cuentas = await respuesta.json();
                if (cuentas.length > 0) return cuentas[0];
            }
        } catch {
            // También permite iniciar sesión con cuentas creadas antes en localStorage.
        }

        try {
            const cuentas = JSON.parse(localStorage.getItem("cuentas") || "[]");
            return cuentas.find((cuenta) => cuenta.email === email) || null;
        } catch {
            return null;
        }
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

        try {
            boton.disabled = true;
            boton.textContent = "Verificando...";

            const cuenta = await buscarCuenta(email);
            const passwordHash = await crearHash(contrasena.value);

            if (!cuenta || cuenta.passwordHash !== passwordHash) {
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
                window.location.href = "../index.html";
            }, 600);
        } catch {
            mostrarMensaje("No fue posible iniciar sesión.");
        } finally {
            boton.disabled = false;
            boton.textContent = "Iniciar sesión";
        }
    });
});
