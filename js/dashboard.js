const API_URL = "http://localhost:3000";
const saludo = document.getElementById("nombreUsuario");
const correoUsuario = document.getElementById("correoUsuario");
const saldo = document.getElementById("saldoTotal");
const mensaje = document.getElementById("dashboard-mensaje");

function formatearMoneda(valor) {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 2
    }).format(valor);
}

async function cargarDashboard() {
    const sesion = window.obtenerSesion?.() || window.sesionActual;
    if (!sesion?.email) {
        throw new Error("No hay una sesión activa. Inicia sesión nuevamente.");
    }

    const correo = sesion.email.trim().toLowerCase();
    const respuestaUsuario = await fetch(
        `${API_URL}/cuentas?email=${encodeURIComponent(correo)}`
    );
    if (!respuestaUsuario.ok) {
        throw new Error("No fue posible consultar el usuario de la sesión.");
    }

    const usuarios = await respuestaUsuario.json();
    const usuario = usuarios.find(
        (item) => item.email?.trim().toLowerCase() === correo
    );
    if (!usuario) {
        throw new Error("El correo de la sesión no existe en la base de datos.");
    }

    if (sesion.id && String(sesion.id) !== String(usuario.id)) {
        throw new Error("El correo y el identificador de la sesión no coinciden.");
    }

    const respuestaCuentas = await fetch(
        `${API_URL}/cuentasBancarias?usuarioId=${encodeURIComponent(usuario.id)}`
    );
    if (!respuestaCuentas.ok) {
        throw new Error("No fue posible consultar las cuentas bancarias.");
    }

    const cuentas = await respuestaCuentas.json();
    const saldos = cuentas.map((cuenta) => Number(cuenta.saldo));
    if (saldos.some((valor) => !Number.isFinite(valor) || valor < 0)) {
        throw new Error("Una de las cuentas tiene un saldo inválido.");
    }

    const saldoTotal = saldos.reduce((total, valor) => total + valor, 0);
    saludo.textContent = `Hola, ${usuario.nombre}`;
    correoUsuario.textContent = `Sesión activa: ${usuario.email}`;
    saldo.textContent = formatearMoneda(saldoTotal);

    if (cuentas.length === 0) {
        mensaje.textContent = "No hay cuentas bancarias asociadas a este usuario.";
    }
}

saldo.textContent = "Cargando...";
cargarDashboard().catch((error) => {
    saldo.textContent = "No disponible";
    mensaje.textContent = error.message;
});
