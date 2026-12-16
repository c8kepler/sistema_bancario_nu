import {
  API_MOVIMIENTOS_URL
} from "./movimientos.js";

const API_CUENTAS_URL = "https://api-proyecto-db-nu-bank-production.up.railway.app/cuentas";
const usuarioActualId = String(window.sesionActual?.id || "");

const form = document.getElementById("form-operacion");
const tipoSelect = document.getElementById("tipo-operacion");
const cuentaOrigenSelect = document.getElementById("cuenta-origen");
const cuentaDestinoPropiaSelect = document.getElementById("cuenta-destino-propia");
const cuentaDestinoTerceroInput = document.getElementById("numero-cuenta-tercero");
const montoInput = document.getElementById("monto-operacion");
const descripcionInput = document.getElementById("descripcion-operacion");
const mensajeEstado = document.getElementById("mensaje-estado");
const comprobanteSection = document.getElementById("comprobante-section");
const comprobanteDetalle = document.getElementById("comprobante-detalle");
const tablaMovimientosRecientes = document.getElementById("tabla-movimientos-recientes");
const botonPagarServicios = document.getElementById("btn-pagar-servicios");

let usuarios = [];
let usuarioActual = null;

const SERVICIOS_PUBLICOS = {
  epm: "EPM (Agua, luz y gas)",
  enel: "Enel Colombia",
  eaab: "Acueducto de Bogotá (EAAB)",
  vanti: "Vanti",
  claro: "Claro",
  movistar: "Movistar",
  tigo: "Tigo",
  wom: "WOM",
};

/**
 * Nombre: obtenerCuentas.
 * Explicacion: devuelve las cuentas bancarias de un usuario y retorna una lista vacia si no existen.
 */
function obtenerCuentas(usuario) {
  if (!usuario || !Array.isArray(usuario.cuentasBancarias)) {
    return [];
  }
  return usuario.cuentasBancarias;
}

/**
 * Nombre: formatearMoneda.
 * Explicacion: convierte un valor numerico al formato de moneda colombiana sin decimales.
 */
function formatearMoneda(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  }).format(valor);
}

/**
 * Nombre: formatearEntradaMonto.
 * Explicacion: elimina caracteres no numericos, separa los miles con puntos y conserva la posicion del cursor.
 */
function formatearEntradaMonto() {
  const posicionCursor = montoInput.selectionStart ?? montoInput.value.length;
  const digitosAntesCursor = montoInput.value
    .slice(0, posicionCursor)
    .replace(/\D/g, "").length; // Buscar todo lo que noes un numero y borrarlo
  const digitos = montoInput.value.replace(/\D/g, "");
  const montoFormateado = digitos.replace(/\B(?=(\d{3})+(?!\d))/g, "."); // poner puntos a las 3 cifras

  montoInput.value = montoFormateado;

  let nuevaPosicion = 0;
  let digitosContados = 0;
  while (nuevaPosicion < montoFormateado.length && digitosContados < digitosAntesCursor) {
    if (/\d/.test(montoFormateado[nuevaPosicion])) {
      digitosContados++;
    }
    nuevaPosicion++;
  }
  montoInput.setSelectionRange(nuevaPosicion, nuevaPosicion);
}

/**
 * Nombre: mostrarMensaje.
 * Explicacion: escribe un mensaje de estado visible dentro del formulario.
 */
function mostrarMensaje(texto) {
  mensajeEstado.textContent = texto;
}

/**
 * Nombre: mostrarAlerta.
 * Explicacion: presenta una alerta modal con un texto y un icono configurable.
 */
function mostrarAlerta(texto, icono = "warning") {
  return Swal.fire({
    text: texto,
    icon: icono,
    confirmButtonText: "Entendido",
    confirmButtonColor: "#820ad1"
  });
}
/**
 * Nombre: abrirPagoServiciosDemo.
 * Explicacion: muestra el formulario de pago de servicios, valida los datos y simula el pago con PSE.
 */
async function abrirPagoServiciosDemo() {
  const resultado = await Swal.fire({
    title: "Pago de servicios",
    html: `
      <form class="nu-service-form" id="form-pago-servicios">
        <label for="proveedor-servicio">
          Proveedor
          <select id="proveedor-servicio" required>
            <option value="">Selecciona un servicio</option>
            <option value="epm">💧⚡ EPM (Agua, luz y gas)</option>
            <option value="enel">⚡ Enel Colombia</option>
            <option value="eaab">💧 Acueducto de Bogotá (EAAB)</option>
            <option value="vanti">🔥 Vanti</option>
            <option value="claro">📱 Claro</option>
            <option value="movistar">📶 Movistar</option>
            <option value="tigo">📱 Tigo</option>
            <option value="wom">📡 WOM</option>
          </select>
        </label>
        <label for="referencia-servicio">
          Referencia, contrato o número de línea
          <input id="referencia-servicio" type="text" maxlength="40" autocomplete="off"
            placeholder="Ingresa la referencia del servicio" required>
        </label>
        <label for="monto-servicio">
          Valor a pagar (COP)
          <input id="monto-servicio" type="number" min="1" step="1" inputmode="numeric"
            placeholder="Ej. 67000" required>
        </label>
        <div class="nu-pse-option" aria-label="Método de pago: PSE">
          <span class="nu-pse-mark" aria-hidden="true">PSE</span>
          <span class="nu-pse-copy">
            <strong>Pagos Seguros en Línea</strong>
            <small>Método de pago seleccionado</small>
          </span>
        </div>
      </form>
    `,
    showCancelButton: true,
    confirmButtonText: "Simular pago con PSE",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#820ad1",
    focusConfirm: false,
    preConfirm: () => {
      const proveedor = document.getElementById("proveedor-servicio").value;
      const referencia = document.getElementById("referencia-servicio").value.trim();
      const monto = Number(document.getElementById("monto-servicio").value);

      if (!Object.hasOwn(SERVICIOS_PUBLICOS, proveedor)) {
        Swal.showValidationMessage("Selecciona un proveedor de servicios.");
        return false;
      }
      if (!referencia) {
        Swal.showValidationMessage("Ingresa la referencia del servicio.");
        return false;
      }
      if (!Number.isSafeInteger(monto) || monto <= 0) {
        Swal.showValidationMessage("Ingresa un valor entero mayor a cero.");
        return false;
      }

      return { proveedor, referencia, monto };
    }
  });

  if (!resultado.isConfirmed || !resultado.value) return;

  await Swal.fire({
    icon: "info",
    title: "Pago Exitoso",
    text: `El pago de ${SERVICIOS_PUBLICOS[resultado.value.proveedor]} fue realizado con exito.`,
    confirmButtonText: "Entendido",
    confirmButtonColor: "#820ad1"
  });
}

/**
 * Nombre: cargarMovimientosRecientes.
 * Explicacion: obtiene los cinco movimientos mas recientes y los renderiza en la tabla de la pagina.
 */
async function cargarMovimientosRecientes() {
  tablaMovimientosRecientes.replaceChildren();

  try {
    const titular = usuarioActual?.nombreCompleto || usuarioActual?.nombre || "Usuario";
    const movimientos = obtenerCuentas(usuarioActual)
      .flatMap((cuenta) =>
        (Array.isArray(cuenta.movimientos) ? cuenta.movimientos : [])
          .map((movimiento) => ({
            ...movimiento,
            accountId: String(cuenta.numeroCuenta || ""),
            ownerName: titular,
            date: movimiento.fecha || "",
            description: movimiento.descripcion || movimiento.concepto || "",
            amount: Number(movimiento.monto) || 0,
            type: movimiento.tipo
          }))
      )
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);

    if (movimientos.length === 0) {
      const fila = document.createElement("tr");
      const celda = document.createElement("td");
      celda.colSpan = 6;
      celda.textContent = "No hay movimientos para mostrar.";
      fila.appendChild(celda);
      tablaMovimientosRecientes.appendChild(fila);
      return true;
    }

    for (const movimiento of movimientos) {
      const fila = document.createElement("tr");
      fila.dataset.movimientoTipo = movimiento.type;

      const fecha = new Date(movimiento.date);
      const valores = [
        Number.isNaN(fecha.getTime()) ? movimiento.date : fecha.toLocaleString("es-CO"),
        movimiento.ownerName,
        movimiento.accountId,
        movimiento.description,
        ({
          deposit: "Depósito",
          withdrawal: "Retiro",
          transfer_out: "Enviado",
          transfer_in: "Recibido"
        })[movimiento.type] || "Movimiento",
        formatearMoneda(movimiento.amount)
      ];

      for (const valor of valores) {
        const celda = document.createElement("td");
        celda.textContent = valor;
        fila.appendChild(celda);
      }

      tablaMovimientosRecientes.appendChild(fila);
    }

    return true;
  } catch (error) {
    const fila = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = 6;
    celda.textContent = error.message;
    fila.appendChild(celda);
    tablaMovimientosRecientes.appendChild(fila);
    return false;
  }
}
/**
 * Nombre: agregarOpcion.
 * Explicacion: crea una opcion para un selector HTML y la agrega al elemento indicado.
 */
function agregarOpcion(select, valor, texto) {
  const opcion = document.createElement("option");
  opcion.value = valor;
  opcion.textContent = texto;
  select.appendChild(opcion);
}
/**
 * Nombre: cargarCuentasEnSelectores.
 * Explicacion: actualiza los selectores de cuenta origen y cuenta destino con las cuentas disponibles.
 */
function cargarCuentasEnSelectores() {
  const cuentas = obtenerCuentas(usuarioActual);

  cuentaOrigenSelect.innerHTML = "";
  cuentaDestinoPropiaSelect.innerHTML = "";
  agregarOpcion(cuentaOrigenSelect, "", "Selecciona una cuenta");
  agregarOpcion(cuentaDestinoPropiaSelect, "", "Selecciona otra cuenta tuya");

  for (const cuenta of cuentas) {
    const titular = usuarioActual.nombreCompleto || usuarioActual.nombre || "Usuario";
    const texto = `${cuenta.numeroCuenta} · ${cuenta.tipo || "Cuenta"} · ${titular} · ${formatearMoneda(Number(cuenta.saldo) || 0)}`;
    agregarOpcion(cuentaOrigenSelect, cuenta.numeroCuenta, texto);
    agregarOpcion(cuentaDestinoPropiaSelect, cuenta.numeroCuenta, texto);
  }

  if (cuentas.length === 0) {
    mostrarMensaje(`${usuarioActual.nombre || "El usuario"} no tiene cuentas bancarias en JSON Server.`);
  } else {
    mostrarMensaje("");
  }
}
/**
 * Nombre: cargarDatos.
 * Explicacion: consulta los usuarios, identifica al usuario autenticado y carga sus cuentas y movimientos.
 */
async function cargarDatos() {
  try {
    const respuesta = await fetch(API_CUENTAS_URL);
    if (!respuesta.ok) {
      throw new Error("No se pudieron cargar los usuarios.");
    }

    usuarios = await respuesta.json();
    usuarioActual = usuarios.find((usuario) => String(usuario.id) === usuarioActualId);

    if (!usuarioActual) {
      mostrarMensaje("No se encontraron los datos del usuario autenticado en JSON Server.");
      return;
    }

    cargarCuentasEnSelectores();
    await cargarMovimientosRecientes();
  } catch (error) {
    mostrarMensaje("No se pudo conectar con JSON Server. Inicia el servidor en el puerto 3000.");
  }
}

/**
 * Nombre: crearMovimiento.
 * Explicacion: construye el objeto de movimiento que se guardara en una cuenta o transferencia.
 */
function crearMovimiento(tipo, monto, descripcion, cuentaRelacionada, transferencia) {
  const movimiento = {
    id: transferencia
      ? transferencia.id
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    tipo,
    monto,
    fecha: transferencia ? transferencia.fecha : new Date().toISOString(),
    descripcion,
    cuentaRelacionada
  };

  if (transferencia) {
    movimiento.emisor = transferencia.emisor;
    movimiento.receptor = transferencia.receptor;
    movimiento.concepto = transferencia.concepto;
  }

  return movimiento;
}

/**
 * Nombre: cambiarCuenta.
 * Explicacion: actualiza el saldo y agrega un movimiento a una cuenta dentro de una lista de cuentas.
 */
function cambiarCuenta(cuentas, numeroCuenta, cambio, movimiento) {
  return cuentas.map((cuenta) => {
    if (String(cuenta.numeroCuenta) !== String(numeroCuenta)) {
      return cuenta;
    }

    const saldoActual = Number(cuenta.saldo);
    if (!Number.isFinite(saldoActual)) {
      throw new Error("El saldo de la cuenta no es válido en JSON Server.");
    }

    const movimientos = Array.isArray(cuenta.movimientos)
      ? cuenta.movimientos
      : [];

    return {
      ...cuenta,
      saldo: Math.round((saldoActual + cambio) * 100) / 100,
      movimientos: [...movimientos, movimiento]
    };
  });
}

/**
 * Nombre: guardarCuentasUsuario.
 * Explicacion: envia mediante PATCH las cuentas modificadas de un usuario a la API.
 */
async function guardarCuentasUsuario(usuario, cuentasBancarias) {
  const respuesta = await fetch(
    `${API_CUENTAS_URL}/${encodeURIComponent(usuario.id)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cuentasBancarias })
    }
  );

  if (!respuesta.ok) {
    throw new Error(`No se pudieron guardar las cuentas de ${usuario.nombre || "un usuario"}.`);
  }
}

/**
 * Nombre: guardarMovimientoTransferencia.
 * Explicacion: registra en la API los datos generales de una transferencia entre usuarios.
 */
async function guardarMovimientoTransferencia(transferencia, monto) {
  const respuesta = await fetch(API_MOVIMIENTOS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: transferencia.id,
      emisor: transferencia.emisor,
      receptor: transferencia.receptor,
      monto,
      concepto: transferencia.concepto,
      fecha: transferencia.fecha
    })
  });

  if (!respuesta.ok) {
    throw new Error("No se pudo guardar el movimiento de la transferencia.");
  }
}

/**
 * Nombre: buscarCuentaTercero.
 * Explicacion: busca una cuenta destino perteneciente a otro usuario y devuelve el usuario y la cuenta encontrados.
 */
function buscarCuentaTercero(numeroCuenta) {
  for (const usuario of usuarios) {
    if (String(usuario.id) === String(usuarioActual.id)) {
      continue;
    }

    const cuenta = obtenerCuentas(usuario).find(
      (item) => String(item.numeroCuenta) === String(numeroCuenta)
    );
    if (cuenta) {
      return { usuario, cuenta };
    }
  }

  return null;
}

/**
 * Nombre: validarFormulario.
 * Explicacion: valida los campos obligatorios y organiza los datos necesarios para procesar la operacion.
 */
async function validarFormulario() {
  const tipo = tipoSelect.value;
  const numeroOrigen = cuentaOrigenSelect.value.trim();
  const montoTexto = montoInput.value.trim();
  const descripcion = descripcionInput.value.trim();

  if (!tipo || !numeroOrigen || !montoTexto || !descripcion) {
    await mostrarAlerta("Completa todos los campos obligatorios.");
    return null;
  }

  const monto = Number(montoTexto.replace(/\./g, ""));
  if (!Number.isFinite(monto) || monto <= 0) {
    await mostrarAlerta("El monto debe ser un número mayor a cero.");
    return null;
  }

  let numeroDestino = "";
  if (tipo === "transfer-own") {
    numeroDestino = cuentaDestinoPropiaSelect.value.trim();
    if (!numeroDestino) {
      await mostrarAlerta("Selecciona la cuenta destino propia.");
      return null;
    }
    if (numeroDestino === numeroOrigen) {
      await mostrarAlerta("No puedes transferir a la misma cuenta.");
      return null;
    }
  }

  if (tipo === "transfer-third") {
    numeroDestino = cuentaDestinoTerceroInput.value.trim();
    if (!numeroDestino) {
      await mostrarAlerta("Ingresa el número de cuenta destino.");
      return null;
    }
    if (numeroDestino === numeroOrigen) {
      await mostrarAlerta("No puedes transferir a la misma cuenta de origen.");
      return null;
    }
  }

  return { tipo, numeroOrigen, numeroDestino, monto, descripcion };
}

/**
 * Nombre: mostrarComprobante.
 * Explicacion: genera y muestra los detalles de la operacion completada en el comprobante.
 */
function mostrarComprobante(datos) {
  comprobanteDetalle.innerHTML = "";
  const detalle = [
    `Operación: ${datos.tipoTexto}`,
    `Cuenta origen: ${datos.numeroOrigen}`,
    datos.numeroDestino ? `Cuenta destino: ${datos.numeroDestino}` : "",
    `Monto: ${formatearMoneda(datos.monto)}`,
    `Descripción: ${datos.descripcion}`,
    `Fecha: ${new Date().toLocaleString("es-CO")}`
  ];

  for (const texto of detalle) {
    if (!texto) {
      continue;
    }
    const parrafo = document.createElement("p");
    parrafo.textContent = texto;
    comprobanteDetalle.appendChild(parrafo);
  }

  comprobanteSection.hidden = false;
}

/**
 * Nombre: obtenerTipoMovimiento.
 * Explicacion: transforma el tipo de operacion en el tipo de movimiento usado por el historial.
 */
function obtenerTipoMovimiento(tipo, esDestino) {
  if (tipo === "deposit") {
    return "deposit";
  }
  if (tipo === "withdrawal") {
    return "withdrawal";
  }
  return esDestino ? "transfer_in" : "transfer_out";
}

/**
 * Nombre: validarTransferencia.
 * Explicacion: verifica saldo, cuenta de origen y destinatario antes de realizar una transferencia.
 */
async function validarTransferencia(datos) {
  if (datos.tipo !== "transfer-own" && datos.tipo !== "transfer-third") {
    return datos;
  }

  const respuestaUsuario = await fetch(
    `${API_CUENTAS_URL}/${encodeURIComponent(usuarioActualId)}`
  );
  if (!respuestaUsuario.ok) {
    throw new Error("No se pudieron consultar los datos del usuario actual.");
  }

  usuarioActual = await respuestaUsuario.json();
  const cuentaOrigen = obtenerCuentas(usuarioActual).find(
    (cuenta) => String(cuenta.numeroCuenta) === datos.numeroOrigen
  );

  if (!cuentaOrigen) {
    await mostrarAlerta("No se encontró la cuenta de origen.");
    return null;
  }

  const saldoOrigen = Number(cuentaOrigen.saldo);
  if (!Number.isFinite(saldoOrigen)) {
    throw new Error("El saldo de la cuenta de origen no es válido.");
  }
  if (saldoOrigen < datos.monto) {
    await mostrarAlerta("Saldo insuficiente para realizar la transferencia.");
    return null;
  }

  if (datos.tipo === "transfer-own") {
    return datos;
  }

  const respuestaUsuarios = await fetch(API_CUENTAS_URL);
  if (!respuestaUsuarios.ok) {
    throw new Error("No se pudieron consultar los destinatarios.");
  }

  usuarios = await respuestaUsuarios.json();
  const indiceUsuarioActual = usuarios.findIndex(
    (usuario) => String(usuario.id) === usuarioActualId
  );
  if (indiceUsuarioActual >= 0) {
    usuarios[indiceUsuarioActual] = usuarioActual;
  } else {
    usuarios.push(usuarioActual);
  }

  const destinoIngresado = datos.numeroDestino.trim();
  const usuarioPorCuenta = usuarios.find(
    (usuario) =>
      String(usuario.id) !== usuarioActualId &&
      obtenerCuentas(usuario).some(
        (cuenta) => String(cuenta.numeroCuenta) === destinoIngresado
      )
  );

  if (usuarioPorCuenta) {
    return datos;
  }

  const correoDestino = destinoIngresado.toLowerCase();
  const usuarioPorCorreo = usuarios.find(
    (usuario) =>
      String(usuario.id) !== usuarioActualId &&
      String(usuario.email || "").trim().toLowerCase() === correoDestino
  );

  if (!usuarioPorCorreo) {
    await mostrarAlerta("No se encontró un destinatario con esa cuenta o correo.");
    return null;
  }

  const cuentasActivas = obtenerCuentas(usuarioPorCorreo).filter(
    (cuenta) => cuenta.estado === "Activa" || cuenta.estado === "active"
  );

  if (cuentasActivas.length === 0) {
    await mostrarAlerta("El destinatario no tiene cuentas activas.");
    return null;
  }
  if (cuentasActivas.length > 1) {
    await mostrarAlerta("El destinatario tiene varias cuentas activas. Ingresa el número de cuenta.");
    return null;
  }

  return { ...datos, numeroDestino: String(cuentasActivas[0].numeroCuenta) };
}

/**
 * Nombre: procesarOperacion.
 * Explicacion: calcula saldos, solicita confirmacion, guarda la operacion y actualiza la interfaz.
 */
async function procesarOperacion(datos) {
  const cuentasActuales = obtenerCuentas(usuarioActual);
  const cuentaOrigen = cuentasActuales.find(
    (cuenta) => String(cuenta.numeroCuenta) === datos.numeroOrigen
  );

  if (!cuentaOrigen) {
    throw new Error("Selecciona una cuenta de origen válida.");
  }
  if (cuentaOrigen.estado !== "Activa" && cuentaOrigen.estado !== "active") {
    throw new Error("La cuenta de origen está bloqueada o inactiva.");
  }

  const requiereSaldo = datos.tipo !== "deposit";
  const saldoOrigen = Number(cuentaOrigen.saldo);
  if (!Number.isFinite(saldoOrigen)) {
    throw new Error("El saldo de la cuenta de origen no es válido.");
  }
  if (requiereSaldo && datos.monto > saldoOrigen) {
    throw new Error("Saldo insuficiente para realizar la operación.");
  }

  let usuarioDestino = null;
  let cuentaDestino = null;

  if (datos.tipo === "transfer-own") {
    cuentaDestino = cuentasActuales.find(
      (cuenta) => String(cuenta.numeroCuenta) === datos.numeroDestino
    );
    usuarioDestino = usuarioActual;
  } else if (datos.tipo === "transfer-third") {
    const destinoEncontrado = buscarCuentaTercero(datos.numeroDestino);
    if (!destinoEncontrado) {
      throw new Error("No se encontró la cuenta destino en JSON Server.");
    }
    usuarioDestino = destinoEncontrado.usuario;
    cuentaDestino = destinoEncontrado.cuenta;
  }

  if (cuentaDestino && cuentaDestino.estado !== "Activa" && cuentaDestino.estado !== "active") {
    throw new Error("La cuenta destino está bloqueada o inactiva.");
  }

  const tipoOrigen = obtenerTipoMovimiento(datos.tipo, false);
  const textoOperacion = {
    deposit: "Depósito",
    withdrawal: "Retiro",
    "transfer-own": "Transferencia entre cuentas propias",
    "transfer-third": "Transferencia a terceros"
  }[datos.tipo];

  const transferencia = cuentaDestino
    ? {
        id: `transfer-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        fecha: new Date().toISOString(),
        emisor: {
          usuarioId: usuarioActual.id,
          nombre: usuarioActual.nombre,
          numeroCuenta: datos.numeroOrigen
        },
        receptor: {
          usuarioId: usuarioDestino.id,
          nombre: usuarioDestino.nombre,
          numeroCuenta: datos.numeroDestino
        },
        concepto: datos.descripcion
      }
    : null;

  const movimientoOrigen = crearMovimiento(
    tipoOrigen,
    datos.monto,
    datos.descripcion,
    datos.numeroDestino,
    transferencia
  );
  const cambioOrigen = datos.tipo === "deposit" ? datos.monto : -datos.monto;
  let cuentasOrigenNuevas = cambiarCuenta(
    cuentasActuales,
    datos.numeroOrigen,
    cambioOrigen,
    movimientoOrigen
  );

  let cuentasDestinoNuevas = null;
  if (cuentaDestino) {
    const movimientoDestino = crearMovimiento(
      obtenerTipoMovimiento(datos.tipo, true),
      datos.monto,
      datos.descripcion,
      datos.numeroOrigen,
      transferencia
    );

    if (usuarioDestino.id === usuarioActual.id) {
      cuentasOrigenNuevas = cambiarCuenta(
        cuentasOrigenNuevas,
        datos.numeroDestino,
        datos.monto,
        movimientoDestino
      );
    } else {
      cuentasDestinoNuevas = cambiarCuenta(
        obtenerCuentas(usuarioDestino),
        datos.numeroDestino,
        datos.monto,
        movimientoDestino
      );
    }
  }

  const confirmacion = await Swal.fire({
    text: `¿Confirmas ${textoOperacion.toLowerCase()} por ${formatearMoneda(datos.monto)}?`,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Confirmar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#820ad1",
    cancelButtonColor: "#b47dbe"
  });
  if (!confirmacion.isConfirmed) {
    mostrarMensaje("Operación cancelada.");
    return;
  }

  const cuentasOrigenAnteriores = obtenerCuentas(usuarioActual);
  const cuentasDestinoAnteriores = cuentaDestino && usuarioDestino.id !== usuarioActual.id
    ? obtenerCuentas(usuarioDestino)
    : null;
  let origenGuardado = false;
  let destinoGuardado = false;
  try {
    await guardarCuentasUsuario(usuarioActual, cuentasOrigenNuevas);
    origenGuardado = true;
    if (cuentasDestinoNuevas) {
      await guardarCuentasUsuario(usuarioDestino, cuentasDestinoNuevas);
      destinoGuardado = true;
    }
    if (transferencia) {
      await guardarMovimientoTransferencia(transferencia, datos.monto);
    }
  } catch (error) {
    let falloReversion = false;
    if (destinoGuardado) {
      try {
        await guardarCuentasUsuario(usuarioDestino, cuentasDestinoAnteriores);
      } catch (errorReversion) {
        falloReversion = true;
      }
    }
    if (origenGuardado) {
      try {
        await guardarCuentasUsuario(usuarioActual, cuentasOrigenAnteriores);
      } catch (errorReversion) {
        falloReversion = true;
      }
    }
    if (falloReversion) {
      throw new Error("No se pudo completar ni revertir la transferencia. Revisa los saldos de ambas cuentas.");
    }
    throw error;
  }

  usuarioActual.cuentasBancarias = cuentasOrigenNuevas;
  if (cuentasDestinoNuevas) {
    usuarioDestino.cuentasBancarias = cuentasDestinoNuevas;
  }


  // Carga los movimientos guardados dentro de las cuentas, adaptanlos al formato de tabla si falla el procesarlo presenta el error en la tabla
  cargarCuentasEnSelectores();
  const historialActualizado = await cargarMovimientosRecientes();
  mostrarMensaje(historialActualizado
    ? "Operación completada."
    : "Operación completada, pero no se pudo actualizar el historial.");
  mostrarComprobante({
    tipoTexto: textoOperacion,
    numeroOrigen: datos.numeroOrigen,
    numeroDestino: datos.numeroDestino,
    monto: datos.monto,
    descripcion: datos.descripcion
  });
  form.reset();
  tipoSelect.dispatchEvent(new Event("change"));
  await mostrarAlerta(datos.tipo === "transfer-third" || datos.tipo === "transfer-own"
    ? "Transferencia realizada con éxito."
    : "Operación realizada con éxito.", "success");
}

tipoSelect.addEventListener("change", () => {
  const esTransferenciaPropia = tipoSelect.value === "transfer-own";
  const esTransferenciaTercero = tipoSelect.value === "transfer-third";

  document.getElementById("campo-cuenta-propia").hidden = !esTransferenciaPropia;
  document.getElementById("campo-cuenta-tercero").hidden = !esTransferenciaTercero;
});

montoInput.addEventListener("input", formatearEntradaMonto);
botonPagarServicios.addEventListener("click", abrirPagoServiciosDemo);

// Leer el tipo de operación enviado desde los accesos rápidos del dashboard.
const parametrosURL = new URLSearchParams(window.location.search);
const tipoInicial = parametrosURL.get("tipo");

const tiposPermitidos = [
  "deposit",
  "withdrawal",
  "transfer-own",
  "transfer-third"
];

if (tiposPermitidos.includes(tipoInicial)) {
  tipoSelect.value = tipoInicial;
  tipoSelect.dispatchEvent(new Event("change"));
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  comprobanteSection.hidden = true;

  const datos = await validarFormulario();
  if (!datos) {
    return;
  }

  if (!usuarioActual) {
    await mostrarAlerta("No se encontraron los datos del usuario autenticado en JSON Server.");
    return;
  }

  try {
    const datosValidados = await validarTransferencia(datos);
    if (!datosValidados) {
      return;
    }
    await procesarOperacion(datosValidados);
  } catch (error) {
    mostrarMensaje(error.message);
    await mostrarAlerta(error.message);
  }
});

cargarDatos();
