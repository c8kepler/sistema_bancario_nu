const API_CUENTAS_URL = "http://localhost:3000/cuentas";

async function obtenerDatosUsuario() {

    const usuarioId = window.sesionActual.id;

    const respuesta = await fetch(API_CUENTAS_URL);

    if (!respuesta.ok) {
        throw new Error("No se pudieron consultar los usuarios.");
    }

    const usuarios = await respuesta.json();

    const usuario = usuarios.find(
        usuario => String(usuario.id) === String(usuarioId)
    );

    if (!usuario) {
        throw new Error("No se encontró el usuario autenticado.");
    }

    return usuario;
}

async function obtenerUltimosMovimientos() {

    const usuario = await obtenerDatosUsuario();

    const cuentas = usuario.cuentasBancarias || [];

    let movimientos = [];

    for (const cuenta of cuentas) {

        if (Array.isArray(cuenta.movimientos)) {

            movimientos.push(...cuenta.movimientos);

        }

    }

    movimientos.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

    return movimientos.slice(0, 5);
}

function renderizarMovimientos(movimientos) {

    contenedorMovimientos.innerHTML = "";

    if (movimientos.length === 0) {
        contenedorMovimientos.textContent = "Todavía no tienes movimientos registrados.";
        return;
    }

    for (const movimiento of movimientos) {

        const elemento = document.createElement("article");

        const descripcion = document.createElement("h3");
        descripcion.textContent = movimiento.descripcion;

        const fecha = document.createElement("p");
        fecha.textContent = new Date(movimiento.fecha).toLocaleString("es-CO");

        const tipo = document.createElement("p");

        const tipos = {
            deposit: "Depósito",
            withdrawal: "Retiro",
            transfer_in: "Transferencia recibida",
            transfer_out: "Transferencia enviada"
        };

        tipo.textContent = tipos[movimiento.tipo] || "Movimiento";

        const monto = document.createElement("p");
        monto.textContent = new Intl.NumberFormat("es-CO", {
            style: "currency",
            currency: "COP",
            maximumFractionDigits: 0
        }).format(movimiento.monto);

        elemento.className = "border-b border-gray-200 py-4";

        elemento.appendChild(descripcion);
        elemento.appendChild(fecha);
        elemento.appendChild(tipo);
        elemento.appendChild(monto);

        contenedorMovimientos.appendChild(elemento);
    }
}

async function cargarUltimosMovimientos() {

    try {
        const movimientos = await obtenerUltimosMovimientos();

        renderizarMovimientos(movimientos);

    } catch (error) {
        console.error("Error al cargar los movimientos:", error);

        contenedorMovimientos.textContent =
            "No fue posible cargar los últimos movimientos.";
    }
}

/* Nombre del usuario autenticado */
const nombre = window.sesionActual?.nombre || "Usuario";
let saldoTotal = 0;

const saludo = document.getElementById("nombreUsuario");
const saldo = document.getElementById("saldoTotal");

const contenedorMovimientos = document.getElementById("ultimosMovimientos");

const contenedorTarjetas = document.getElementById("tarjetasCuentas");

saludo.textContent = `Hola, ${nombre}`;

/* TODO: Obtener las cuentas reales del usuario autenticado desde el módulo de cuentas de José. */
const cuentas = obtenerCuentasUsuario();

for (let i = 0; i < cuentas.length; i++) {
    saldoTotal = saldoTotal + cuentas[i].saldo;
}

/* TODO: Verificar el formato de moneda colombiano cuando se implemente la presentación definitiva. */
saldo.textContent = `$ ${saldoTotal}`;


function obtenerCuentasUsuario() {

    /* TODO: Integrar con el módulo de cuentas.
       Obtener las cuentas asociadas al usuario autenticado. */

    return [];
}

function enmascararNumeroCuenta(numero){
    const numeroTexto = String(numero);

    return `**** ${numeroTexto.slice(-4)}`;
}

function renderizarTarjetasCuentas(cuentas){
    /* TODO: Adaptar las propiedades de cada cuenta al modelo de datos que  se implementa en cuentas. */

    if (cuentas.length === 0) {
        contenedorTarjetas.innerHTML = `
            <p class="text-gray-500 col-span-full">
                Aún no tienes cuentas bancarias registradas.
            </p>
        `;
        return;
    }

    /* Limpiar el contenedor antes de generar las tarjetas. */
    contenedorTarjetas.innerHTML = "";

    for (const cuenta of cuentas) {

        const tipo = cuenta.tipo;
        const numero = enmascararNumeroCuenta(cuenta.numero);
        const saldoCuenta = cuenta.saldo;

        contenedorTarjetas.innerHTML += `
           <article class="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">

                <h3 class="text-lg font-bold text-gray-800">
                    Cuenta ${tipo}
                </h3>

                <p class="text-gray-500 text-sm mt-2">
                    ${numero}
                </p>

                <p class="text-gray-900 text-2xl font-bold mt-5">
                    $ ${saldoCuenta}
                </p>

            </article>
        `;
    }
}

renderizarTarjetasCuentas(cuentas);

cargarUltimosMovimientos();
