document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("#login-form");
    const correo = document.querySelector("#correo");
    const contrasena = document.querySelector("#contrasena");
    const recordar = document.querySelector("input[name='recordar']");
    const mensaje = document.querySelector("#login-mensaje");

    function mostrarMensaje(texto, tipo = "error") {
        mensaje.textContent = texto;
        mensaje.className = `rounded-xl px-3 py-2 text-sm ${tipo === "exito"
            ? "bg-green-100 text-green-700"
            : "bg-red-100 text-red-700"}`;
    }

    async function crearHash(texto) {
        const bytes = new TextEncoder().encode(texto);
        const digest = await crypto.subtle.digest("SHA-256", bytes);
        return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    }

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

            const respuesta = await fetch(`http://localhost:3000/cuentas?email=${encodeURIComponent(email)}`);
            if (!respuesta.ok) {
                throw new Error("No fue posible consultar las cuentas.");
            }

            const cuentas = await respuesta.json();
            const cuenta = cuentas[0];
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

            if (recordar.checked) {
                localStorage.setItem("sesion", JSON.stringify(sesion));
                sessionStorage.removeItem("sesion");
            } else {
                sessionStorage.setItem("sesion", JSON.stringify(sesion));
                localStorage.removeItem("sesion");
            }

            mostrarMensaje(`Bienvenido/a, ${cuenta.nombre}.`, "exito");
            setTimeout(() => {
                window.location.href = "../index.html";
            }, 600);
        } catch (error) {
            mostrarMensaje("No se pudo conectar con JSON Server. Ejecuta el servidor en el puerto 3000.");
        } finally {
            boton.disabled = false;
            boton.textContent = "Iniciar sesión";
        }
    });
});
