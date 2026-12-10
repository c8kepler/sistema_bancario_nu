const STORAGE_KEY = "cuentas";
const API_CUENTAS_URL = "http://localhost:3000/cuentas";

document.addEventListener("DOMContentLoaded", () => {
  const formRegistroEl = document.querySelector("#registro-form");
  const nombreEl = document.querySelector("#nombre");
  const documentoEl = document.querySelector("#documento");
  const fechaNacimientoEl = document.querySelector("#fecha-nacimiento");
  const emailEl = document.querySelector("#email");
  const telefonoEl = document.querySelector("#telefono");
  const passwordEl = document.querySelector("#password");
  const confirmarPasswordEl = document.querySelector("#confirmar-password");
  const mensajeEl = document.querySelector("#mensaje");

  function mostrarAviso(texto, esError = false) {
    mensajeEl.textContent = texto;
    mensajeEl.className = `rounded-md px-3 py-2 text-sm ${
      esError ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"
    }`;
  }

  async function crearHash(texto) {
    const bytes = new TextEncoder().encode(texto);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
  }

  function calcularEdad(fechaStr) {
    const [anio, mes, dia] = fechaStr.split("-").map(Number);
    const nacimiento = new Date(anio, mes - 1, dia);
    const hoy = new Date();

    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const cumplePendiente =
      hoy.getMonth() < nacimiento.getMonth() ||
      (hoy.getMonth() === nacimiento.getMonth() &&
        hoy.getDate() < nacimiento.getDate());

    if (cumplePendiente) {
      edad--;
    }

    return edad;
  }

  function validarCoincidencia() {
    if (
      confirmarPasswordEl.value &&
      passwordEl.value !== confirmarPasswordEl.value
    ) {
      confirmarPasswordEl.setCustomValidity("Las contraseñas no coinciden.");
    } else {
      confirmarPasswordEl.setCustomValidity("");
    }
  }

  const hoy = new Date();
  const hoyISO = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
  fechaNacimientoEl.max = hoyISO;

  nombreEl.addEventListener("input", () => nombreEl.setCustomValidity(""));
  documentoEl.addEventListener("input", () =>
    documentoEl.setCustomValidity(""),
  );
  passwordEl.addEventListener("input", validarCoincidencia);
  confirmarPasswordEl.addEventListener("input", validarCoincidencia);

  formRegistroEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    validarCoincidencia();

    if (!formRegistroEl.checkValidity()) {
      formRegistroEl.reportValidity();
      return;
    }

    const nombreCompleto = nombreEl.value.trim();
    if (nombreCompleto.length < 2) {
      nombreEl.setCustomValidity("Ingresa tu nombre completo.");
      nombreEl.reportValidity();
      return;
    }
    nombreEl.setCustomValidity("");

    const numeroDocumento = documentoEl.value.trim();
    if (!/^\d{5,20}$/.test(numeroDocumento)) {
      documentoEl.setCustomValidity(
        "Ingresa un documento válido (solo números).",
      );
      documentoEl.reportValidity();
      return;
    }
    documentoEl.setCustomValidity("");

    if (fechaNacimientoEl.value > hoyISO) {
      fechaNacimientoEl.setCustomValidity(
        "La fecha de nacimiento no puede ser futura.",
      );
      fechaNacimientoEl.reportValidity();
      return;
    }
    fechaNacimientoEl.setCustomValidity("");

    const edad = calcularEdad(fechaNacimientoEl.value);
    if (edad < 18) {
      await Swal.fire({
        icon: "warning",
        title: "Registro no permitido",
        text: "Debes tener al menos 18 años. Acércate a la oficina más cercana para recibir asesoría.",
        confirmButtonText: "Entendido",
        confirmButtonColor: "#820ad1",
      });
      return;
    }

    const email = emailEl.value.trim().toLowerCase();
    const telefono = telefonoEl.value.trim();
    const botonEnvioEl = formRegistroEl.querySelector("button[type='submit']");

    try {
      botonEnvioEl.disabled = true;
      botonEnvioEl.textContent = "Creando cuenta...";

      const [resEmail, resDocumento] = await Promise.all([
        fetch(`${API_CUENTAS_URL}?email=${encodeURIComponent(email)}`),
        fetch(
          `${API_CUENTAS_URL}?documento=${encodeURIComponent(numeroDocumento)}`,
        ),
      ]);

      if (!resEmail.ok || !resDocumento.ok) {
        throw new Error("No fue posible consultar las cuentas.");
      }

      const cuentasPorEmail = await resEmail.json();
      const cuentasPorDocumento = await resDocumento.json();

      if (cuentasPorEmail.length > 0) {
        mostrarAviso("Ya existe una cuenta registrada con este correo.", true);
        emailEl.focus();
        return;
      }

      if (cuentasPorDocumento.length > 0) {
        mostrarAviso(
          "Ya existe una cuenta registrada con este documento.",
          true,
        );
        documentoEl.focus();
        return;
      }

      const passwordHash = await crearHash(passwordEl.value);
      const nuevaCuenta = {
        nombre: nombreCompleto,
        nombreCompleto,
        documento: numeroDocumento,
        numeroDocumento,
        fechaNacimiento: fechaNacimientoEl.value,
        email,
        telefono,
        passwordHash,
      };

      const resRegistro = await fetch(API_CUENTAS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nuevaCuenta),
      });

      if (!resRegistro.ok) {
        throw new Error("No fue posible crear la cuenta.");
      }

      // Sincroniza caché local si cuentas.js lee desde localStorage
      const usuariosGuardados =
        JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
      usuariosGuardados.push(nuevaCuenta);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(usuariosGuardados));

      formRegistroEl.reset();
      confirmarPasswordEl.setCustomValidity("");
      mostrarAviso("¡Cuenta creada correctamente!", false);
    } catch (error) {
      mostrarAviso(
        "No se pudo conectar con JSON Server. Ejecuta el servidor en el puerto 3000.",
        true,
      );
    } finally {
      botonEnvioEl.disabled = false;
      botonEnvioEl.textContent = "Crear cuenta en Nu";
    }
  });
});
