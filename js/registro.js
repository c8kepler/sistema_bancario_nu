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
        let cuentas = [];

        try {
            cuentas = JSON.parse(localStorage.getItem("cuentas") || "[]");
        } catch {
            cuentas = [];
        }

        if (cuentas.some((cuenta) => cuenta.email === correo)) {
            mostrarMensaje("Ya existe una cuenta registrada con este correo.");
            email.focus();
            return;
        }

        if (cuentas.some((cuenta) => cuenta.documento === numeroDocumento)) {
            mostrarMensaje("Ya existe una cuenta registrada con este documento.");
            documento.focus();
            return;
        }

        const passwordHash = await crearHash(password.value);
        cuentas.push({
            nombre: nombreCompleto,
            documento: numeroDocumento,
            fechaNacimiento: fechaNacimiento.value,
            email: correo,
            telefono: telefono.value.trim(),
            passwordHash
        });

        localStorage.setItem("cuentas", JSON.stringify(cuentas));
        form.reset();
        confirmarPassword.setCustomValidity("");
        mostrarMensaje("¡Cuenta creada correctamente!", "exito");
    });
});
