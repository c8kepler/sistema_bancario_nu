/* Nombre del usuario autenticado */
const nombre = window.sesionActual?.nombre || "Usuario";
let saldoTotal = 0;

const saludo = document.getElementById("nombreUsuario");
const saldo = document.getElementById("saldoTotal");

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
