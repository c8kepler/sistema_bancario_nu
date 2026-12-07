const form = document.getElementById("form-operacion");
const tipoSelect = document.getElementById("tipo-operacion");
const montoInput = document.getElementById("monto-operacion");
const descripcionInput = document.getElementById("descripcion-operacion");
const mensajeEstado = document.getElementById("mensaje-estado");
const comprobanteSection = document.getElementById("comprobante-section");
const comprobanteDetalle = document.getElementById("comprobante-detalle");

function formatearMoneda(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  }).format(valor);
}

function validarOperacion(cuentaOrigen, monto, tipo, cuentaDestinoId, cuentaTerceroNumero) {
  if (!cuentaOrigen) {
    return { valido: false, mensaje: "Selecciona una cuenta válida." };
  }

  if (cuentaOrigen.status === "blocked") {
    return { valido: false, mensaje: "La cuenta está bloqueada y no permite operaciones." };
  }

  if (Number.isNaN(monto) || monto <= 0) {
    return { valido: false, mensaje: "El monto debe ser un número mayor a cero." };
  }

  const requiereSaldo =
    tipo === "withdrawal" ||
    tipo === "transfer-own" ||
    tipo === "transfer-third";

  if (requiereSaldo && monto > cuentaOrigen.balance) {
    return { valido: false, mensaje: "Saldo insuficiente para realizar la operación." };
  }

  if (tipo === "transfer-own") {
    if (!cuentaDestinoId) {
      return { valido: false, mensaje: "Selecciona la cuenta destino propia." };
    }
    if (String(cuentaOrigen.id) === String(cuentaDestinoId)) {
      return { valido: false, mensaje: "No puedes transferir a la misma cuenta." };
    }
  }

  if (tipo === "transfer-third") {
    if (!cuentaTerceroNumero || cuentaTerceroNumero.trim() === "") {
      return { valido: false, mensaje: "Ingresa el número de cuenta destino." };
    }
    if (cuentaTerceroNumero.trim() === String(cuentaOrigen.number)) {
      return { valido: false, mensaje: "No puedes transferir a la misma cuenta de origen." };
    }
  }

  return { valido: true, mensaje: "" };
}

function renderizarComprobante(datos) {
  comprobanteDetalle.innerHTML = `
    <p>Tipo: ${datos.tipo}</p>
    <p>Cuenta origen: ${datos.cuentaOrigen}</p>
    <p>Monto: ${formatearMoneda(datos.monto)}</p>
    <p>Descripción: ${datos.descripcion || "Sin descripción"}</p>
    <p>Fecha: ${datos.fecha}</p>
  `;
  comprobanteSection.hidden = false;
}

tipoSelect.addEventListener("change", () => {
  const tipo = tipoSelect.value;
  const bloquePropia = document.getElementById("campo-cuenta-propia");
  const bloqueTercero = document.getElementById("campo-cuenta-tercero");

  if (tipo === "transfer-own") {
    bloquePropia.hidden = false;
    bloqueTercero.hidden = true;
  } else if (tipo === "transfer-third") {
    bloqueTercero.hidden = false;
    bloquePropia.hidden = true;
  } else {
    bloquePropia.hidden = true;
    bloqueTercero.hidden = true;
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const monto = Number(montoInput.value);
  const tipo = tipoSelect.value;
  const destinoPropioId = document.getElementById("cuenta-destino-propia").value;
  const numeroTercero = document.getElementById("numero-cuenta-tercero").value;

  // Cuenta temporal de prueba mientras se conecta con las cuentas reales del usuario
  const cuentaPrueba = {
    id: 1,
    number: "4001234567",
    balance: 1500000,
    status: "active"
  };

  const resultado = validarOperacion(
    cuentaPrueba,
    monto,
    tipo,
    destinoPropioId,
    numeroTercero
  );

  if (!resultado.valido) {
    mensajeEstado.textContent = resultado.mensaje;
    comprobanteSection.hidden = true;
    return;
  }

  const confirmar = window.confirm(
    `Confirmar operación: ${tipo} por ${formatearMoneda(monto)}?`
  );

  if (!confirmar) {
    mensajeEstado.textContent = "Operación cancelada.";
    return;
  }

  mensajeEstado.textContent = "Operación completada.";
  renderizarComprobante({
    tipo,
    cuentaOrigen: cuentaPrueba.number,
    monto,
    descripcion: descripcionInput.value.trim(),
    fecha: new Date().toLocaleString("es-CO")
  });
});
