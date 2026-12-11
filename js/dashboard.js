const API_CUENTAS_URL = "https://api-proyecto-db-nu-bank-production.up.railway.app/cuentas";
const sesion = window.sesionActual;
const saludo = document.getElementById("nombreUsuario");
const saldo = document.getElementById("saldoTotal");
const contenedorMovimientos = document.getElementById("ultimosMovimientos");
const contenedorTarjetas = document.getElementById("tarjetasCuentas");

function formatearMoneda(valor) {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(Number(valor) || 0);
}

function agregarTexto(elemento, etiqueta, texto) {
    const parrafo = document.createElement("p");
    parrafo.textContent = `${etiqueta}${texto}`;
    elemento.appendChild(parrafo);
}

function renderizarCuentas(cuentas, nombreTitular) {
    contenedorTarjetas.replaceChildren();

    if (cuentas.length === 0) {
        contenedorTarjetas.textContent = "Aún no tienes cuentas bancarias registradas.";
        return;
    }

    for (const cuenta of cuentas) {
        const tarjeta = document.createElement("article");
        tarjeta.className = "rounded-2xl border border-gray-200 bg-white p-6 shadow-sm";

        const titulo = document.createElement("h3");
        titulo.className = "text-lg font-bold text-gray-800";
        titulo.textContent = `Cuenta ${cuenta.tipo || "Ahorros"}`;
        tarjeta.appendChild(titulo);
        agregarTexto(tarjeta, "Titular: ", nombreTitular);
        agregarTexto(tarjeta, "Número de cuenta: ", cuenta.numeroCuenta || "");

        const saldoCuenta = document.createElement("p");
        saldoCuenta.className = "mt-5 text-2xl font-bold text-gray-900";
        saldoCuenta.textContent = formatearMoneda(cuenta.saldo);
        tarjeta.appendChild(saldoCuenta);
        contenedorTarjetas.appendChild(tarjeta);
    }
}

function renderizarMovimientos(cuentas) {
    contenedorMovimientos.replaceChildren();
    const movimientos = cuentas.flatMap((cuenta) =>
        (Array.isArray(cuenta.movimientos) ? cuenta.movimientos : [])
            .map((movimiento) => ({ ...movimiento, numeroCuenta: cuenta.numeroCuenta }))
    ).sort((a, b) => new Date(b.fecha) - new Date(a.fecha)).slice(0, 5);

    if (movimientos.length === 0) {
        contenedorMovimientos.textContent = "Todavía no tienes movimientos registrados.";
        return;
    }

    const etiquetas = {
        deposit: "Depósito",
        withdrawal: "Retiro",
        transfer_in: "Transferencia recibida",
        transfer_out: "Transferencia enviada"
    };

    for (const movimiento of movimientos) {
        const elemento = document.createElement("article");
        elemento.className = "border-b border-gray-200 py-4";
        agregarTexto(elemento, "", movimiento.descripcion || "Movimiento");
        agregarTexto(elemento, "Titular: ", sesion.nombre || "Usuario");
        agregarTexto(elemento, "Cuenta: ", movimiento.numeroCuenta || "");
        agregarTexto(elemento, "", new Date(movimiento.fecha).toLocaleString("es-CO"));
        agregarTexto(elemento, "", etiquetas[movimiento.tipo] || "Movimiento");
        agregarTexto(elemento, "", formatearMoneda(movimiento.monto));
        contenedorMovimientos.appendChild(elemento);
    }
}

async function cargarDashboard() {
    saludo.textContent = `Hola, ${sesion.nombre || "Usuario"}`;

    try {
        const respuesta = await fetch(`${API_CUENTAS_URL}/${encodeURIComponent(sesion.id)}`);
        if (!respuesta.ok) {
            throw new Error("No se pudieron consultar los datos del usuario.");
        }

        const usuario = await respuesta.json();
        const cuentas = Array.isArray(usuario.cuentasBancarias) ? usuario.cuentasBancarias : [];
        saldo.textContent = formatearMoneda(
            cuentas.reduce((total, cuenta) => total + (Number(cuenta.saldo) || 0), 0)
        );
        renderizarCuentas(cuentas, usuario.nombreCompleto || usuario.nombre || "Usuario");
        renderizarMovimientos(cuentas);
    } catch (error) {
        console.error("Error al cargar el dashboard:", error);
        saldo.textContent = "No disponible";
        contenedorTarjetas.textContent = "No fue posible cargar tus cuentas.";
        contenedorMovimientos.textContent = "No fue posible cargar tus movimientos.";
    }
}

cargarDashboard();
