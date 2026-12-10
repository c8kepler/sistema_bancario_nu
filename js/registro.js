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

    async function crearCuentaBancaria(usuario) {
        for (let intento = 0; intento < 5; intento++) {
            const digitos = crypto.getRandomValues(new Uint8Array(10));
            const numeroCuenta = Array.from(digitos, (digito) => digito % 10).join("");
            const respuestaBusqueda = await fetch(
                "http://localhost:3000/cuentasBancarias"
            );

            if (!respuestaBusqueda.ok) {
                throw new Error("No fue posible verificar el número de cuenta.");
            }

            const cuentasExistentes = await respuestaBusqueda.json();
            if (cuentasExistentes.some((cuenta) => cuenta.numeroCuenta === numeroCuenta)) {
                continue;
            }

            const respuestaCreacion = await fetch("http://localhost:3000/cuentasBancarias", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    numeroCuenta,
                    usuarioId: usuario.id,
                    titular: usuario.nombre,
                    tipo: "Ahorros",
                    saldo: 0,
                    status: "active"
                })
            });

            if (!respuestaCreacion.ok) {
                throw new Error("No fue posible crear la cuenta bancaria.");
            }

            return numeroCuenta;
        }

        throw new Error("No fue posible asignar un número de cuenta único.");
    }

    function mostrarMensaje(texto, tipo = "error") {
        mensaje.textContent = texto;
        mensaje.className = `rounded-md px-3 py-2 text-sm ${tipo === "exito"
            ? "bg-green-100 text-green-700"
            : "bg-red-100 text-red-700"}`;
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

            const [respuestaCorreo, respuestaDocumento] = await Promise.all([
                fetch(`http://localhost:3000/cuentas?email=${encodeURIComponent(correo)}`),
                fetch(`http://localhost:3000/cuentas?documento=${encodeURIComponent(numeroDocumento)}`)
            ]);

            if (!respuestaCorreo.ok || !respuestaDocumento.ok) {
                throw new Error("No fue posible consultar las cuentas.");
            }

            const cuentasPorCorreo = await respuestaCorreo.json();
            const cuentasPorDocumento = await respuestaDocumento.json();

            if (cuentasPorCorreo.length > 0) {
                mostrarMensaje("Ya existe una cuenta registrada con este correo.");
                email.focus();
                return;
            }

            if (cuentasPorDocumento.length > 0) {
                mostrarMensaje("Ya existe una cuenta registrada con este documento.");
                documento.focus();
                return;
            }

            const passwordHash = await crearHash(password.value);
            const respuestaRegistro = await fetch("http://localhost:3000/cuentas", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nombre: nombreCompleto,
                    documento: numeroDocumento,
                    fechaNacimiento: fechaNacimiento.value,
                    email: correo,
                    telefono: telefono.value.trim(),
                    passwordHash
                })
            });

            if (!respuestaRegistro.ok) {
                throw new Error("No fue posible crear la cuenta.");
            }

            const usuarioCreado = await respuestaRegistro.json();
            let numeroCuentaBancaria;

            try {
                numeroCuentaBancaria = await crearCuentaBancaria(usuarioCreado);
            } catch (error) {
                const respuestaReversion = await fetch(
                    `http://localhost:3000/cuentas/${encodeURIComponent(usuarioCreado.id)}`,
                    { method: "DELETE" }
                );

                if (!respuestaReversion.ok) {
                    throw new Error(
                        `${error.message} Tampoco fue posible revertir el registro del usuario.`
                    );
                }

                throw error;
            }

            form.reset();
            confirmarPassword.setCustomValidity("");
            mostrarMensaje(
                `¡Cuenta creada correctamente! Tu número de cuenta es ${numeroCuentaBancaria}.`,
                "exito"
            );
        } catch (error) {
            mostrarMensaje(
                `No se pudo completar el registro: ${error.message} Asegúrate de que JSON Server esté activo en el puerto 3000.`
            );
        } finally {
            const boton = form.querySelector("button[type='submit']");
            boton.disabled = false;
            boton.textContent = "Crear cuenta en Nu";
        }
    });
});
