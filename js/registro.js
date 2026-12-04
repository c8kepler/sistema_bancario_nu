document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("#registro-form");
    const nombre = document.querySelector("#nombre");
    const email = document.querySelector("#email");
    const telefono = document.querySelector("#telefono");
    const password = document.querySelector("#password");
    const confirmarPassword = document.querySelector("#confirmar-password");
    const mensaje = document.querySelector("#mensaje");

    function mostrarMensaje(texto, tipo = "error") {
        mensaje.textContent = texto;
        mensaje.className = `rounded-md px-3 py-2 text-sm ${tipo === "exito"
            ? "bg-green-100 text-green-700"
            : "bg-red-100 text-red-700"}`;
    }

    function validarCoincidencia() {
        if (confirmarPassword.value && password.value !== confirmarPassword.value) {
            confirmarPassword.setCustomValidity("Las contraseñas no coinciden.");
        } else {
            confirmarPassword.setCustomValidity("");
        }
    }

    nombre.addEventListener("input", () => nombre.setCustomValidity(""));
    password.addEventListener("input", validarCoincidencia);
    confirmarPassword.addEventListener("input", validarCoincidencia);

    form.addEventListener("submit", (event) => {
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

        cuentas.push({
            nombre: nombreCompleto,
            email: correo,
            telefono: telefono.value.trim()
        });

        localStorage.setItem("cuentas", JSON.stringify(cuentas));
        form.reset();
        confirmarPassword.setCustomValidity("");
        mostrarMensaje("¡Cuenta creada correctamente!", "exito");
    });
});
