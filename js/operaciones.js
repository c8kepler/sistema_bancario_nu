const API_URL = "http://localhost:3000";
const USUARIOS_URL = `${API_URL}/cuentas`;
const CUENTAS_URL = `${API_URL}/cuentasBancarias`;
const MOVIMIENTOS_URL = `${API_URL}/movimientos`;

const form = document.getElementById("form-operacion");
const tipoSelect = document.getElementById("tipo-operacion");
const cuentaOrigenSelect = document.getElementById("cuenta-origen");
const cuentaDestinoPropiaSelect = document.getElementById(
  "cuenta-destino-propia",
);
const numeroCuentaTerceroInput = document.getElementById(
  "numero-cuenta-tercero",
);
const montoInput = document.getElementById("monto-operacion");
const descripcionInput = document.getElementById("descripcion-operacion");
const mensajeEstado = document.getElementById("mensaje-estado");
const comprobanteSection = document.getElementById("comprobante-section");
const comprobanteDetalle = document.getElementById("comprobante-detalle");

let cuentasDelUsuario = [];
let usuarioActual = null;

function formatearMoneda(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 2,
  }).format(valor);
}

async function consultarCuentasDelUsuario(usuarioId) {
  const respuesta = await fetch(
    `${CUENTAS_URL}?usuarioId=${encodeURIComponent(usuarioId)}`,
  );

  if (!respuesta.ok) {
    throw new Error("No fue posible consultar las cuentas bancarias.");
  }

  return respuesta.json();
}

async function consultarUsuarioPorCorreo(correo) {
  const correoNormalizado = correo.trim().toLowerCase();
  const respuesta = await fetch(
    `${USUARIOS_URL}?email=${encodeURIComponent(correoNormalizado)}`,
  );

  if (!respuesta.ok) {
    throw new Error("No fue posible buscar el usuario de la sesión.");
  }

  const usuarios = await respuesta.json();
  const coincidencias = usuarios.filter(
    (usuario) => usuario.email?.trim().toLowerCase() === correoNormalizado,
  );

  if (coincidencias.length > 1) {
    throw new Error("El correo está asociado a más de un usuario.");
  }

  return coincidencias[0] || null;
}

async function consultarCuentaPorNumero(numeroCuenta) {
  const respuesta = await fetch(CUENTAS_URL);

  if (!respuesta.ok) {
    throw new Error("No fue posible buscar la cuenta destino.");
  }

  const cuentas = await respuesta.json();
  const coincidencias = cuentas.filter(
    (cuenta) => cuenta.numeroCuenta === numeroCuenta,
  );

  if (coincidencias.length > 1) {
    throw new Error("El número de cuenta destino está duplicado en la base de datos.");
  }

  return coincidencias[0] || null;
}

async function actualizarSaldo(cuenta, nuevoSaldo) {
  const respuesta = await fetch(`${CUENTAS_URL}/${cuenta.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ saldo: nuevoSaldo }),
  });

  if (!respuesta.ok) {
    throw new Error(`No fue posible actualizar la cuenta ${cuenta.numeroCuenta}.`);
  }
}

async function guardarMovimiento(movimiento) {
  const respuesta = await fetch(MOVIMIENTOS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(movimiento),
  });

  if (!respuesta.ok) {
    throw new Error("No fue posible guardar el movimiento.");
  }

  return respuesta.json();
}

async function eliminarMovimiento(movimiento) {
  const respuesta = await fetch(`${MOVIMIENTOS_URL}/${movimiento.id}`, {
    method: "DELETE",
  });

  if (!respuesta.ok) {
    throw new Error("No fue posible revertir el movimiento guardado.");
  }
}

function obtenerCuentaPorNumero(cuentas, numeroCuenta) {
  const coincidencias = cuentas.filter(
    (cuenta) => cuenta.numeroCuenta === numeroCuenta,
  );

  if (coincidencias.length > 1) {
    throw new Error("El número de cuenta está duplicado en la base de datos.");
  }

  return coincidencias[0] || null;
}

function cuentaEstaActiva(cuenta) {
  return cuenta.status !== "blocked" && cuenta.estado !== "bloqueada";
}

function validarOperacion(origen, destino, monto, tipo) {
  if (!origen) {
    return "Selecciona una cuenta de origen.";
  }

  if (!cuentaEstaActiva(origen)) {
    return "La cuenta de origen está bloqueada.";
  }

  if (!Number.isFinite(monto) || monto <= 0) {
    return "El monto debe ser un número mayor a cero.";
  }

  const saldoOrigen = Number(origen.saldo);
  if (!Number.isFinite(saldoOrigen) || saldoOrigen < 0) {
    return "La cuenta de origen tiene un saldo inválido.";
  }

  if (tipo !== "deposit" && monto > saldoOrigen) {
    return "Saldo insuficiente para realizar la operación.";
  }

  if (tipo === "transfer-own" || tipo === "transfer-third") {
    if (!destino) {
      return "No se encontró la cuenta destino.";
    }

    if (origen.numeroCuenta === destino.numeroCuenta) {
      return "No puedes transferir a la misma cuenta.";
    }

    if (!cuentaEstaActiva(destino)) {
      return "La cuenta destino está bloqueada.";
    }

    if (!Number.isFinite(Number(destino.saldo)) || Number(destino.saldo) < 0) {
      return "La cuenta destino tiene un saldo inválido.";
    }
  }

  return "";
}

function agregarOpcion(select, texto, valor) {
  const opcion = document.createElement("option");
  opcion.value = valor;
  opcion.textContent = texto;
  select.appendChild(opcion);
}

function cargarOpcionesDeCuenta(cuentas) {
  for (const cuenta of cuentas) {
    const texto = `${cuenta.numeroCuenta} - ${formatearMoneda(Number(cuenta.saldo))}`;
    agregarOpcion(cuentaOrigenSelect, texto, cuenta.numeroCuenta);
    agregarOpcion(cuentaDestinoPropiaSelect, texto, cuenta.numeroCuenta);
  }
}

function crearDetalleComprobante(etiqueta, valor) {
  const linea = document.createElement("p");
  linea.textContent = `${etiqueta}: ${valor}`;
  comprobanteDetalle.appendChild(linea);
}

function renderizarComprobante(datos) {
  comprobanteDetalle.replaceChildren();
  crearDetalleComprobante("Tipo", datos.tipo);
  crearDetalleComprobante("Cuenta origen", datos.cuentaOrigen);

  if (datos.cuentaDestino) {
    crearDetalleComprobante("Cuenta destino", datos.cuentaDestino);
  }

  crearDetalleComprobante("Monto", formatearMoneda(datos.monto));
  crearDetalleComprobante("Descripción", datos.descripcion || "Sin descripción");
  crearDetalleComprobante("Fecha", datos.fecha);
  comprobanteSection.hidden = false;
}

function crearMovimiento(cuenta, tipo, monto, descripcion, cuentaRelacionada) {
  return {
    accountId: cuenta.id,
    numeroCuenta: cuenta.numeroCuenta,
    usuarioId: cuenta.usuarioId,
    type: tipo,
    amount: monto,
    description: descripcion,
    relatedAccountNumber: cuentaRelacionada || null,
    date: new Date().toISOString(),
  };
}

async function revertirCambios(cuentasActualizadas, movimientosGuardados) {
  const errores = [];

  for (const movimiento of movimientosGuardados.reverse()) {
    try {
      await eliminarMovimiento(movimiento);
    } catch (error) {
      errores.push(error.message);
    }
  }

  for (const cuenta of cuentasActualizadas.reverse()) {
    try {
      await actualizarSaldo(cuenta, Number(cuenta.saldo));
    } catch (error) {
      errores.push(error.message);
    }
  }

  return errores;
}

async function realizarOperacion(origen, destino, monto, tipo, descripcion) {
  const cuentasActualizadas = [];
  const movimientosGuardados = [];
  const nuevoSaldoOrigen =
    tipo === "deposit" ? Number(origen.saldo) + monto : Number(origen.saldo) - monto;
  const nuevoSaldoDestino =
    destino && (tipo === "transfer-own" || tipo === "transfer-third")
      ? Number(destino.saldo) + monto
      : null;

  try {
    await actualizarSaldo(origen, nuevoSaldoOrigen);
    cuentasActualizadas.push(origen);

    if (destino && nuevoSaldoDestino !== null) {
      await actualizarSaldo(destino, nuevoSaldoDestino);
      cuentasActualizadas.push(destino);
    }

    if (tipo === "transfer-own" || tipo === "transfer-third") {
      movimientosGuardados.push(
        await guardarMovimiento(
          crearMovimiento(origen, "transfer_out", monto, descripcion, destino.numeroCuenta),
        ),
      );
      movimientosGuardados.push(
        await guardarMovimiento(
          crearMovimiento(destino, "transfer_in", monto, descripcion, origen.numeroCuenta),
        ),
      );
    } else {
      movimientosGuardados.push(
        await guardarMovimiento(crearMovimiento(origen, tipo, monto, descripcion)),
      );
    }
  } catch (error) {
    const erroresReversion = await revertirCambios(
      cuentasActualizadas,
      movimientosGuardados,
    );

    if (erroresReversion.length > 0) {
      throw new Error(
        `${error.message} Además, no se pudieron revertir todos los cambios: ${erroresReversion.join(" ")}`,
      );
    }

    throw error;
  }
}

function actualizarCamposDeDestino() {
  const tipo = tipoSelect.value;
  const usaCuentaPropia = tipo === "transfer-own";
  const usaCuentaTercero = tipo === "transfer-third";

  document.getElementById("campo-cuenta-propia").hidden = !usaCuentaPropia;
  document.getElementById("campo-cuenta-tercero").hidden = !usaCuentaTercero;
  cuentaDestinoPropiaSelect.required = usaCuentaPropia;
  numeroCuentaTerceroInput.required = usaCuentaTercero;
}

tipoSelect.addEventListener("change", actualizarCamposDeDestino);
actualizarCamposDeDestino();

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  mensajeEstado.textContent = "";
  comprobanteSection.hidden = true;

  const sesion = window.obtenerSesion?.() || window.sesionActual;
  if (
    !sesion?.email ||
    !usuarioActual ||
    sesion.email.toLowerCase() !== usuarioActual.email.toLowerCase()
  ) {
    mensajeEstado.textContent = "No se pudo identificar al usuario de la sesión.";
    return;
  }

  const tipo = tipoSelect.value;
  const monto = Number(montoInput.value);
  let destino = null;

  try {
    const origen = obtenerCuentaPorNumero(
      cuentasDelUsuario,
      cuentaOrigenSelect.value,
    );

    if (tipo === "transfer-own") {
      destino = obtenerCuentaPorNumero(
        cuentasDelUsuario,
        cuentaDestinoPropiaSelect.value,
      );
    } else if (tipo === "transfer-third") {
      const numeroCuenta = numeroCuentaTerceroInput.value.trim();
      if (!numeroCuenta) {
        mensajeEstado.textContent = "Ingresa el número de cuenta destino.";
        return;
      }

      destino = await consultarCuentaPorNumero(numeroCuenta);
    }

    const mensajeValidacion = validarOperacion(origen, destino, monto, tipo);
    if (mensajeValidacion) {
      mensajeEstado.textContent = mensajeValidacion;
      return;
    }

    const confirmar = window.confirm(
      `¿Confirmas ${tipo} por ${formatearMoneda(monto)}?`,
    );
    if (!confirmar) {
      mensajeEstado.textContent = "Operación cancelada.";
      return;
    }

    await realizarOperacion(
      origen,
      destino,
      monto,
      tipo,
      descripcionInput.value.trim(),
    );

    mensajeEstado.textContent = "Operación completada.";
    renderizarComprobante({
      tipo,
      cuentaOrigen: origen.numeroCuenta,
      cuentaDestino: destino?.numeroCuenta,
      monto,
      descripcion: descripcionInput.value.trim(),
      fecha: new Date().toLocaleString("es-CO"),
    });

    origen.saldo =
      tipo === "deposit" ? Number(origen.saldo) + monto : Number(origen.saldo) - monto;
    if (destino && (tipo === "transfer-own" || tipo === "transfer-third")) {
      destino.saldo = Number(destino.saldo) + monto;
    }

    cuentaOrigenSelect.replaceChildren();
    cuentaDestinoPropiaSelect.replaceChildren();
    agregarOpcion(cuentaOrigenSelect, "Selecciona una cuenta", "");
    agregarOpcion(cuentaDestinoPropiaSelect, "Selecciona otra cuenta tuya", "");
    cargarOpcionesDeCuenta(cuentasDelUsuario);
    cuentaOrigenSelect.value = origen.numeroCuenta;
    form.reset();
    actualizarCamposDeDestino();
  } catch (error) {
    mensajeEstado.textContent = `No se pudo completar la operación: ${error.message}`;
  }
});

async function iniciarOperaciones() {
  const sesion = window.obtenerSesion?.() || window.sesionActual;

  if (!sesion?.email) {
    mensajeEstado.textContent = "No se pudo identificar al usuario de la sesión.";
    form.querySelector("button[type='submit']").disabled = true;
    return;
  }

  try {
    usuarioActual = await consultarUsuarioPorCorreo(sesion.email);
    if (!usuarioActual) {
      throw new Error("El correo de la sesión no existe en la base de datos.");
    }

    if (sesion.id && String(sesion.id) !== String(usuarioActual.id)) {
      throw new Error("El correo y el identificador de la sesión no coinciden.");
    }

    cuentasDelUsuario = await consultarCuentasDelUsuario(usuarioActual.id);
    cargarOpcionesDeCuenta(cuentasDelUsuario);
    mensajeEstado.textContent = `Sesión activa: ${usuarioActual.email}.`;

    if (cuentasDelUsuario.length === 0) {
      mensajeEstado.textContent +=
        " No hay cuentas bancarias asociadas a este usuario en la base de datos.";
      form.querySelector("button[type='submit']").disabled = true;
    }
  } catch (error) {
    mensajeEstado.textContent = `No se pudieron cargar las cuentas: ${error.message}`;
    form.querySelector("button[type='submit']").disabled = true;
  }
}

iniciarOperaciones();
