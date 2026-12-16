// Dirección de la API de usuarios
const API_USUARIOS_URL = "https://api-proyecto-db-nu-bank-production.up.railway.app/cuentas";

// Obtener los elementos de la página
const totalAhorrado = document.getElementById("totalAhorrado");
const listaBolsillos = document.getElementById("listaBolsillos");
const btnCrearBolsillo = document.getElementById("btnCrearBolsillo");

// Obtener elementos del formulario
const formularioBolsillo = document.getElementById("formularioBolsillo");
const btnCancelarBolsillo = document.getElementById("btnCancelarBolsillo");

// Obtener los campos del formulario
const formularioCrearBolsillo = document.getElementById("formCrearBolsillo");
const nombreBolsillo = document.getElementById("nombreBolsillo");
const metaBolsillo = document.getElementById("metaBolsillo");

// Mostrar el formulario
btnCrearBolsillo.addEventListener("click", function () {
    formularioBolsillo.classList.remove("hidden");
});

// Ocultar el formulario
btnCancelarBolsillo.addEventListener("click", function () {
    formularioBolsillo.classList.add("hidden");
});

// Escuchar cuando se envía el formulario
formularioCrearBolsillo.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    // Obtener los valores escritos
    const nombre = nombreBolsillo.value.trim();
    const meta = Number(metaBolsillo.value);

    // Validar el nombre
    if (nombre === "") {
        Swal.fire("Atención", "Escribe un nombre para tu bolsillo.", "warning");
        return;
    }

    // Validar la meta
    if (meta <= 0 || !Number.isFinite(meta)) {
        Swal.fire("Atención", "La meta debe ser un valor mayor que cero.", "warning");
        return;
    }

    // Crear el nuevo bolsillo
const nuevoBolsillo = {
    id: Date.now().toString(),
    nombre: nombre,
    meta: meta,
    saldo: 0
};

    // Obtener los bolsillos actuales
    let bolsillos = [];

    if (Array.isArray(usuarioActual.bolsillos)) {
        bolsillos = usuarioActual.bolsillos;
    }

    // Agregar el nuevo bolsillo
    bolsillos.push(nuevoBolsillo);

    // Guardar el bolsillo en Railway
    try {
        await guardarDatosUsuario(bolsillos);

        // Mostrar confirmación
        await Swal.fire(
            "¡Bolsillo creado!",
            "Tu nueva meta de ahorro fue registrada correctamente.",
            "success"
        );

        // Limpiar y cerrar el formulario
        formularioCrearBolsillo.reset();
        formularioBolsillo.classList.add("hidden");

        // Actualizar el resumen
        await cargarBolsillos();

    } catch (error) {
        console.error("Error al guardar el bolsillo:", error);

        Swal.fire(
            "Error",
            "No fue posible guardar tu bolsillo. Inténtalo nuevamente.",
            "error"
        );
}
});

// Dar formato de pesos colombianos
function formatearMoneda(valor) {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(Number(valor) || 0);
}

// Mostrar los bolsillos en pantalla
function renderizarBolsillos(bolsillos) {

    // Limpiar la lista antes de mostrar los bolsillos
    listaBolsillos.replaceChildren();

    // Verificar si no hay bolsillos
    if (bolsillos.length === 0) {
        listaBolsillos.textContent = "Todavía no tienes bolsillos de ahorro. ¡Crea el primero!";
        return;
    }

    // Recorrer los bolsillos
    for (const bolsillo of bolsillos) {

        // Crear la tarjeta
        const tarjeta = document.createElement("article");

        tarjeta.className = "bg-white rounded-2xl border border-gray-200 p-6 shadow-sm";

        // Crear el nombre
        const titulo = document.createElement("h3");
        titulo.className = "text-lg font-bold text-gray-900";
        titulo.textContent = bolsillo.nombre;

        tarjeta.appendChild(titulo);

        // Crear el saldo
        const saldo = document.createElement("p");
        saldo.className = "text-2xl font-bold text-purple-700 mt-4";
        saldo.textContent = formatearMoneda(bolsillo.saldo);

        tarjeta.appendChild(saldo);

        // Crear la meta
        const meta = document.createElement("p");
        meta.className = "text-sm text-gray-500 mt-2";
        meta.textContent = "Meta: " + formatearMoneda(bolsillo.meta);

        tarjeta.appendChild(meta);

        // Calcular el porcentaje de avance
        let porcentaje = 0;

        if (Number(bolsillo.meta) > 0) {
            porcentaje = (Number(bolsillo.saldo) / Number(bolsillo.meta)) * 100;
        }

        // Evitar que el porcentaje supere el 100%
        if (porcentaje > 100) {
            porcentaje = 100;
        }

        // Crear el fondo de la barra
        const barraFondo = document.createElement("div");
        barraFondo.className = "w-full rounded-full mt-4 overflow-hidden";
        barraFondo.style.height = "12px";
        barraFondo.style.backgroundColor = "#E9D5FF";

        // Crear la barra de progreso
        const barraProgreso = document.createElement("div");
        barraProgreso.className = "rounded-full transition-all duration-500";
        barraProgreso.style.width = porcentaje + "%";
        barraProgreso.style.height = "12px";
        barraProgreso.style.backgroundColor = "#820AD1";

        // Agregar la barra
        barraFondo.appendChild(barraProgreso);
        tarjeta.appendChild(barraFondo);

        // Mostrar el porcentaje
        const textoProgreso = document.createElement("p");
        textoProgreso.className = "text-sm text-gray-500 mt-2";
        textoProgreso.textContent = porcentaje.toFixed(0) + "% completado";

        tarjeta.appendChild(textoProgreso);

        // Crear el botón para agregar dinero
        const botonAgregar = document.createElement("button");
        botonAgregar.type = "button";
        botonAgregar.textContent = "Agregar dinero";
        botonAgregar.className = "w-full mt-5 bg-purple-700 text-white py-3 rounded-xl font-semibold hover:bg-purple-800";

        // Agregar el botón a la tarjeta
        tarjeta.appendChild(botonAgregar);

        // Crear el botón para retirar dinero
        const botonRetirar = document.createElement("button");

        botonRetirar.type = "button";
        botonRetirar.textContent = "Retirar dinero";
        botonRetirar.className = "w-full mt-4 border border-purple-700 text-purple-700 py-3 rounded-xl font-semibold hover:bg-purple-50";

        // Agregar el botón a la tarjeta
        tarjeta.appendChild(botonRetirar);

        // Crear el botón para eliminar el bolsillo
        const botonEliminar = document.createElement("button");

        botonEliminar.type = "button";
        botonEliminar.textContent = "Eliminar bolsillo";
        botonEliminar.className = "w-full mt-4 text-red-600 border border-red-200 py-3 rounded-xl font-semibold hover:bg-red-50";

        // Agregar el botón a la tarjeta
        tarjeta.appendChild(botonEliminar);

        // Escuchar el clic en eliminar
        botonEliminar.addEventListener("click", async function () {

            // Verificar que el bolsillo no tenga dinero
            if (Number(bolsillo.saldo) > 0) {
                Swal.fire(
                    "No puedes eliminarlo",
                    "Primero debes retirar todo el dinero de este bolsillo.",
                    "warning"
                );
                return;
            }


            // Pedir confirmación antes de eliminar
            const confirmacion = await Swal.fire({
                title: "¿Eliminar bolsillo?",
                text: "Esta acción no se puede deshacer.",
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: "Sí, eliminar",
                cancelButtonText: "Cancelar",
                confirmButtonColor: "#dc2626"
            });

            // Verificar si el usuario confirmó
            if (!confirmacion.isConfirmed) {
                return;
            }

            // Crear una lista sin el bolsillo seleccionado
            let bolsillosActualizados = [];

            for (const bolsilloActual of usuarioActual.bolsillos) {

                if (bolsilloActual.id !== bolsillo.id) {
                    bolsillosActualizados.push(bolsilloActual);
                }

            }

            // Guardar los cambios en Railway
            try {

                await guardarDatosUsuario(bolsillosActualizados);

                // Actualizar las tarjetas
                await cargarBolsillos();

                Swal.fire(
                    "¡Bolsillo eliminado!",
                    "Tu bolsillo fue eliminado correctamente.",
                    "success"
                );

            } catch (error) {

                console.error("Error al eliminar el bolsillo:", error);

                Swal.fire(
                    "Error",
                    "No fue posible eliminar el bolsillo.",
                    "error"
                );

            }

        });

        // Abrir formulario para retirar dinero
        botonRetirar.addEventListener("click", async function () {

            const resultado = await Swal.fire({
                title: "Retirar dinero",
                text: "Bolsillo: " + bolsillo.nombre,
                html: `
                    <div class="nu-pocket-form">
                        <p class="nu-pocket-muted">
                            Saldo disponible: ${formatearMoneda(bolsillo.saldo)}
                        </p>

                        <label for="cuentaDestino">Cuenta de destino</label>
                        <select id="cuentaDestino" class="swal2-input">
                            <option value="">Selecciona una cuenta</option>
                        </select>

                        <label for="montoRetirar">Monto a retirar</label>
                        <input id="montoRetirar" type="number" class="swal2-input" placeholder="Ejemplo: 50000" min="1">
                    </div>
                `,
                showCancelButton: true,
                confirmButtonText: "Continuar",
                cancelButtonText: "Cancelar",

                didOpen: function () {

                    // Obtener el selector de cuentas
                    const selectorCuenta = document.getElementById("cuentaDestino");

                    // Recorrer las cuentas bancarias
                    for (const cuenta of usuarioActual.cuentasBancarias) {

                        const opcion = document.createElement("option");

                        opcion.value = cuenta.numeroCuenta;

                        opcion.textContent = cuenta.tipo + " - " +
                            cuenta.numeroCuenta + " - " +
                            formatearMoneda(cuenta.saldo);

                        selectorCuenta.appendChild(opcion);
                    }
                },

                preConfirm: function () {

                    const selectorCuenta = document.getElementById("cuentaDestino");
                    const campoMonto = document.getElementById("montoRetirar");

                    return {
                        numeroCuenta: selectorCuenta.value,
                        monto: campoMonto.value
                    };
                }
            });

            // Verificar si el usuario confirmó la ventana
            if (!resultado.isConfirmed) {
                return;
            }

            // Obtener los datos confirmados
            const numeroCuenta = resultado.value.numeroCuenta;
            const monto = Number(resultado.value.monto);

            // Verificar que se haya seleccionado una cuenta
            if (numeroCuenta === "") {
                Swal.fire("Atención", "Selecciona una cuenta bancaria.", "warning");
                return;
            }

            // Verificar que el monto sea válido
            if (monto <= 0 || !Number.isFinite(monto)) {
                Swal.fire("Atención", "Ingresa un monto válido.", "warning");
                return;
            }

            // Verificar que el bolsillo tenga suficiente saldo
            if (monto > Number(bolsillo.saldo)) {
                Swal.fire(
                    "Saldo insuficiente",
                    "El bolsillo no tiene suficiente dinero para este retiro.",
                    "warning"
                );
                return;
            }


            // Buscar la cuenta bancaria de destino
            let cuentaSeleccionada = null;

            for (const cuenta of usuarioActual.cuentasBancarias) {

                if (cuenta.numeroCuenta === numeroCuenta) {
                    cuentaSeleccionada = cuenta;
                }

            }

            // Verificar que encontramos la cuenta
            if (cuentaSeleccionada === null) {
                Swal.fire("Error", "No se encontró la cuenta seleccionada.", "error");
                return;
            }

            // Guardar los saldos anteriores por si ocurre un error
            const saldoAnteriorBolsillo = Number(bolsillo.saldo);
            const saldoAnteriorCuenta = Number(cuentaSeleccionada.saldo);

            // Restar dinero del bolsillo
            bolsillo.saldo = saldoAnteriorBolsillo - monto;

            // Sumar dinero a la cuenta bancaria
            cuentaSeleccionada.saldo = saldoAnteriorCuenta + monto;

            // Guardar los cambios en Railway
            try {

                await guardarDatosUsuario(usuarioActual.bolsillos);

                // Actualizar las tarjetas
                await cargarBolsillos();

                // Mostrar confirmación
                Swal.fire(
                    "¡Retiro realizado!",
                    "El dinero fue enviado correctamente a tu cuenta bancaria.",
                    "success"
                );

            } catch (error) {

                // Recuperar los saldos anteriores
                bolsillo.saldo = saldoAnteriorBolsillo;
                cuentaSeleccionada.saldo = saldoAnteriorCuenta;

                console.error("Error al realizar el retiro:", error);

                Swal.fire(
                    "Error",
                    "No fue posible guardar el retiro. Los saldos anteriores fueron restaurados.",
                    "error"
                );

            }

        });

        // Abrir formulario para agregar dinero
        botonAgregar.addEventListener("click", async function () {

            const resultado = await Swal.fire({
                title: "Agregar dinero",
                text: "Bolsillo: " + bolsillo.nombre,
                html: `
                    <div class="nu-pocket-form">
                        <label for="cuentaOrigen">Cuenta de origen</label>
                        <select id="cuentaOrigen" class="swal2-input">
                            <option value="">Selecciona una cuenta</option>
                        </select>

                        <label for="montoAgregar">Monto a ahorrar</label>
                        <input id="montoAgregar" type="number" class="swal2-input" placeholder="Ejemplo: 50000" min="1">
                    </div>
                `,
                showCancelButton: true,
                confirmButtonText: "Continuar",
                cancelButtonText: "Cancelar",

                preConfirm: function () {

                    const selectorCuenta = document.getElementById("cuentaOrigen");
                    const campoMonto = document.getElementById("montoAgregar");

                    return {
                        numeroCuenta: selectorCuenta.value,
                        monto: campoMonto.value
                    };
                },

                didOpen: function () {

                    // Obtener el selector de cuentas
                    const selectorCuenta = document.getElementById("cuentaOrigen");

                    // Recorrer las cuentas bancarias
                    for (const cuenta of usuarioActual.cuentasBancarias) {

                        // Crear una opción
                        const opcion = document.createElement("option");

                        opcion.value = cuenta.numeroCuenta;

                        opcion.textContent = cuenta.tipo + " - " +
                            cuenta.numeroCuenta + " - " +
                            formatearMoneda(cuenta.saldo);

                        // Agregar la opción al selector
                        selectorCuenta.appendChild(opcion);
                    }
                }
            });

            // Verificar si el usuario confirmó la ventana
            if (!resultado.isConfirmed) {
                return;
            }

            // Obtener los datos confirmados
            const numeroCuenta = resultado.value.numeroCuenta;
            const monto = Number(resultado.value.monto);

            // Validar que se haya seleccionado una cuenta
            if (numeroCuenta === "") {
                Swal.fire("Atención", "Selecciona una cuenta bancaria.", "warning");
                return;
            }

            // Validar que el monto sea mayor que cero
            if (monto <= 0 || !Number.isFinite(monto)) {
                Swal.fire("Atención", "Ingresa un monto válido.", "warning");
                return;
            }

            // Buscar la cuenta seleccionada
            let cuentaSeleccionada = null;

            for (const cuenta of usuarioActual.cuentasBancarias) {

                if (cuenta.numeroCuenta === numeroCuenta) {
                    cuentaSeleccionada = cuenta;
                }

            }

            // Verificar que encontramos la cuenta
            if (cuentaSeleccionada === null) {
                Swal.fire("Error", "No se encontró la cuenta seleccionada.", "error");
                return;
            }

            // Verificar que tenga saldo suficiente
            if (monto > Number(cuentaSeleccionada.saldo)) {
                Swal.fire("Saldo insuficiente", "La cuenta seleccionada no tiene suficiente dinero.", "warning");
                return;
            }

            // Guardar los saldos anteriores por si ocurre un error
            const saldoAnteriorCuenta = Number(cuentaSeleccionada.saldo);
            const saldoAnteriorBolsillo = Number(bolsillo.saldo);

            // Descontar dinero de la cuenta bancaria
            cuentaSeleccionada.saldo = Number(cuentaSeleccionada.saldo) - monto;

            // Agregar dinero al bolsillo
            bolsillo.saldo = Number(bolsillo.saldo) + monto;

            // Guardar los cambios en Railway
            try {

                await guardarDatosUsuario(usuarioActual.bolsillos);

                // Actualizar las tarjetas
                await cargarBolsillos();

                // Mostrar confirmación
                Swal.fire(
                    "¡Ahorro realizado!",
                    "El dinero se agregó correctamente a tu bolsillo.",
                    "success"
                );

            } catch (error) {

                // Recuperar los saldos anteriores
                cuentaSeleccionada.saldo = saldoAnteriorCuenta;
                bolsillo.saldo = saldoAnteriorBolsillo;

                console.error("Error al realizar el ahorro:", error);

                Swal.fire(
                    "Error",
                    "No fue posible guardar el movimiento.",
                    "error"
                );

            }

        });

        // Agregar la tarjeta a la lista
        listaBolsillos.appendChild(tarjeta);
    }
}

// Guardar los cambios del usuario en Railway
async function guardarDatosUsuario(bolsillos) {

    let cuentasBancarias = [];
    if (Array.isArray(usuarioActual.cuentasBancarias)) {
        cuentasBancarias = usuarioActual.cuentasBancarias;
    }

    const respuesta = await fetch(
        `${API_USUARIOS_URL}/${encodeURIComponent(usuarioActual.id)}`,
        {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                cuentasBancarias: cuentasBancarias,
                bolsillos: bolsillos
            })
        }
    );

    if (!respuesta.ok) {
        throw new Error("No se pudieron guardar los bolsillos.");
    }

    // Actualizar los datos del usuario en memoria
    usuarioActual.cuentasBancarias = cuentasBancarias;
    usuarioActual.bolsillos = bolsillos;
}

// Guardar los datos del usuario
let usuarioActual = null;

// Cargar los datos del usuario
async function cargarBolsillos() {
    try {
        usuarioActual = await window.usuarioActualPromise;

        if (!usuarioActual) {
            throw new Error("No se pudieron cargar los datos del usuario.");
        }

        // Obtener los bolsillos registrados
        let bolsillos = [];

        if (Array.isArray(usuarioActual.bolsillos)) {
            bolsillos = usuarioActual.bolsillos;
        }

        renderizarBolsillos(bolsillos);

        // Calcular el total ahorrado
        let total = 0;

        for (const bolsillo of bolsillos) {
            total = total + Number(bolsillo.saldo);
        }

        // Mostrar el total en pantalla
        totalAhorrado.textContent = formatearMoneda(total);


    } catch (error) {
        console.error("Error al cargar los bolsillos:", error);
    }
}

// Ejecutar la función
cargarBolsillos();