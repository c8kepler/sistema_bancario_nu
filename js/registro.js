import { crearCuentaAhorros, generarNumeroCuentaUnico } from "./cuentas-utils.js";

document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("#registro-form");
    const nombre = document.querySelector("#nombre");
    const documento = document.querySelector("#documento");
    const fechaNacimiento = document.querySelector("#fecha-nacimiento");
    const email = document.querySelector("#email");
    const telefono = document.querySelector("#telefono");
    const password = document.querySelector("#password");
    const confirmarPassword = document.querySelector("#confirmar-password");
    const mensaje = document.querySelector("#mensaje");

    async function crearHash(texto) {
        const bytes = new TextEncoder().encode(texto);
        const digest = await crypto.subtle.digest("SHA-256", bytes);
        return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    }

    function mostrarMensaje(texto, tipo = "error") {
        mensaje.textContent = texto;
        mensaje.className = `mensaje ${tipo === "exito" ? "mensaje-exito" : "mensaje-error"}`;
    }

    function calcularEdad(fechaNacimiento) {
        const [anio, mes, dia] = fechaNacimiento.split("-").map(Number);
        const nacimiento = new Date(anio, mes - 1, dia);
        const hoy = new Date();

        let edad = hoy.getFullYear() - nacimiento.getFullYear();
        const cumpleanosPendiente = hoy.getMonth() < nacimiento.getMonth()
            || (hoy.getMonth() === nacimiento.getMonth() && hoy.getDate() < nacimiento.getDate());

        if (cumpleanosPendiente) {
            edad--;
        }

        return edad;
    }

    function validarCoincidencia() {
        if (confirmarPassword.value && password.value !== confirmarPassword.value) {
            confirmarPassword.setCustomValidity("Las contraseñas no coinciden.");
        } else {
            confirmarPassword.setCustomValidity("");
        }
    }

    const hoy = new Date();
    const hoyISO = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
    fechaNacimiento.max = hoyISO;

    nombre.addEventListener("input", () => nombre.setCustomValidity(""));
    documento.addEventListener("input", () => documento.setCustomValidity(""));
    password.addEventListener("input", validarCoincidencia);
    confirmarPassword.addEventListener("input", validarCoincidencia);

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        validarCoincidencia();

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const nombreCompleto = nombre.value.trim();
        if (nombreCompleto.length < 2) {
            nombre.setCustomValidity("Ingresa tu nombre completo.");
            nombre.reportValidity();
            return;
        }
        nombre.setCustomValidity("");

        const numeroDocumento = documento.value.trim();
        if (!/^\d{5,20}$/.test(numeroDocumento)) {
            documento.setCustomValidity("Ingresa un documento válido (solo números).");
            documento.reportValidity();
            return;
        }
        documento.setCustomValidity("");

        if (fechaNacimiento.value > hoyISO) {
            fechaNacimiento.setCustomValidity("La fecha de nacimiento no puede ser futura.");
            fechaNacimiento.reportValidity();
            return;
        }
        fechaNacimiento.setCustomValidity("");

        const edad = calcularEdad(fechaNacimiento.value);
        if (edad < 18) {
            await Swal.fire({
                icon: "warning",
                title: "Registro no permitido",
                text: "Debes tener al menos 18 años. Acércate a la oficina más cercana para recibir asesoría.",
                confirmButtonText: "Entendido",
                confirmButtonColor: "#820ad1"
            });
            return;
        }

        const correo = email.value.trim().toLowerCase();

        try {
            const boton = form.querySelector("button[type='submit']");
            boton.disabled = true;
            boton.textContent = "Creando cuenta...";

            const respuestaUsuarios = await fetch("http://localhost:3000/cuentas");
            if (!respuestaUsuarios.ok) {
                throw new Error("No fue posible consultar las cuentas.");
            }

            const usuarios = await respuestaUsuarios.json();

            if (usuarios.some((usuario) => usuario.email?.toLowerCase() === correo)) {
                mostrarMensaje("Ya existe una cuenta registrada con este correo.");
                email.focus();
                return;
            }

            if (usuarios.some((usuario) => String(usuario.documento) === numeroDocumento)) {
                mostrarMensaje("Ya existe una cuenta registrada con este documento.");
                documento.focus();
                return;
            }

            const passwordHash = await crearHash(password.value);
            const numeroCuenta = generarNumeroCuentaUnico(usuarios);
            const respuestaRegistro = await fetch("http://localhost:3000/cuentas", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nombre: nombreCompleto,
                    nombreCompleto,
                    documento: numeroDocumento,
                    numeroDocumento,
                    fechaNacimiento: fechaNacimiento.value,
                    email: correo,
                    telefono: telefono.value.trim(),
                    passwordHash,
                    cuentasBancarias: [crearCuentaAhorros(numeroCuenta)]
                })
            });

            if (!respuestaRegistro.ok) {
                throw new Error("No fue posible crear la cuenta.");
            }

            const cuenta = await respuestaRegistro.json();
            const sesion = {
                id: cuenta.id,
                nombre: cuenta.nombre,
                email: cuenta.email,
                documento: cuenta.documento
            };

            localStorage.removeItem("sesion");
            sessionStorage.setItem("sesion", JSON.stringify(sesion));
            window.location.href = "./dashboard.html";
            form.reset();
            confirmarPassword.setCustomValidity("");
            mostrarMensaje(
                `¡Cuenta creada correctamente! Tu cuenta de ahorros ${numeroCuenta} inicia con ${new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(200000)}.`,
                "exito"
            );
        } catch (error) {
            mostrarMensaje(error instanceof TypeError
                ? "No se pudo conectar con JSON Server. Ejecuta el servidor en el puerto 3000."
                : error.message || "No fue posible crear el usuario y su cuenta bancaria.");
        } finally {
            const boton = form.querySelector("button[type='submit']");
            boton.disabled = false;
            boton.textContent = "Crear cuenta en Nu";
        }
    });
});
