const API_CUENTAS_URL = "https://api-proyecto-db-nu-bank-production.up.railway.app/cuentas";
const usuarioActualId = String(window.sesionActual?.id || "");
const POR_PAGINA = 10;

const filtroCuenta = document.getElementById("filtro-cuenta");
const filtroTipo = document.getElementById("filtro-tipo");
const filtroDesde = document.getElementById("filtro-desde");
const filtroHasta = document.getElementById("filtro-hasta");
const btnLimpiar = document.getElementById("btn-limpiar-filtros");
const tablaBody = document.getElementById("tabla-movimientos");
const btnAnterior = document.getElementById("btn-anterior");
const btnSiguiente = document.getElementById("btn-siguiente");
const infoPagina = document.getElementById("info-pagina");

let movimientos = [];
let paginaActual = 1;
let mensajeCarga = "";

function formatearMoneda(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  }).format(Number(valor) || 0);
}

function obtenerEtiquetaTipo(tipo) {
  const etiquetas = {
    deposit: "Depósito",
    withdrawal: "Retiro",
    transfer_out: "Transferencia enviada",
    transfer_in: "Transferencia recibida"
  };
  return etiquetas[tipo] || tipo || "Movimiento";
}

function obtenerFechaISO(fecha) {
  const fechaParseada = new Date(String(fecha || ""));
  if (Number.isNaN(fechaParseada.getTime())) {
    return String(fecha || "").slice(0, 10);
  }
  const anio = fechaParseada.getFullYear();
  const mes = String(fechaParseada.getMonth() + 1).padStart(2, "0");
  const dia = String(fechaParseada.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

function obtenerMovimientosFiltrados() {
  const cuentaSeleccionada = filtroCuenta.value;
  const tipoSeleccionado = filtroTipo.value;
  const desde = filtroDesde.value;
  const hasta = filtroHasta.value;

  return movimientos.filter((movimiento) => {
    if (cuentaSeleccionada !== "all" && movimiento.accountId !== cuentaSeleccionada) {
      return false;
    }
    if (tipoSeleccionado !== "all" && movimiento.type !== tipoSeleccionado) {
      return false;
    }

    const fechaMovimiento = obtenerFechaISO(movimiento.date);
    return (!desde || fechaMovimiento >= desde) && (!hasta || fechaMovimiento <= hasta);
  });
}

function agregarCelda(fila, texto) {
  const celda = document.createElement("td");
  celda.textContent = texto;
  fila.appendChild(celda);
}

function renderizar() {
  const movimientosFiltrados = obtenerMovimientosFiltrados();
  document.dispatchEvent(new CustomEvent("historial:movimientos-actualizados", {
    detail: { movimientos: movimientosFiltrados }
  }));
  const totalPaginas = Math.max(1, Math.ceil(movimientosFiltrados.length / POR_PAGINA));
  paginaActual = Math.min(paginaActual, totalPaginas);
  const inicio = (paginaActual - 1) * POR_PAGINA;
  const movimientosPagina = movimientosFiltrados.slice(inicio, inicio + POR_PAGINA);
  tablaBody.replaceChildren();

  if (mensajeCarga || movimientosPagina.length === 0) {
    const fila = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = 6;
    celda.textContent = mensajeCarga || "No hay movimientos para mostrar.";
    fila.appendChild(celda);
    tablaBody.appendChild(fila);
  } else {
    for (const movimiento of movimientosPagina) {
      const fila = document.createElement("tr");
      fila.dataset.movimientoTipo = movimiento.type;
      agregarCelda(fila, obtenerFechaISO(movimiento.date));
      agregarCelda(fila, movimiento.accountId);
      agregarCelda(fila, movimiento.ownerName);
      agregarCelda(fila, obtenerEtiquetaTipo(movimiento.type));
      agregarCelda(fila, movimiento.description);
      agregarCelda(fila, formatearMoneda(movimiento.amount));
      tablaBody.appendChild(fila);
    }
  }

  infoPagina.textContent = `Página ${paginaActual} de ${totalPaginas}`;
  btnAnterior.disabled = paginaActual <= 1;
  btnSiguiente.disabled = paginaActual >= totalPaginas;
}

function agregarCuentasAlFiltro(cuentas, nombreTitular) {
  filtroCuenta.replaceChildren();
  const todas = document.createElement("option");
  todas.value = "all";
  todas.textContent = "Todas";
  filtroCuenta.appendChild(todas);

  for (const cuenta of cuentas) {
    const opcion = document.createElement("option");
    opcion.value = String(cuenta.numeroCuenta);
    opcion.textContent = `${cuenta.numeroCuenta} · Ahorros · ${nombreTitular}`;
    filtroCuenta.appendChild(opcion);
  }
}

async function cargarMovimientos() {
  try {
    const respuesta = await fetch(`${API_CUENTAS_URL}/${encodeURIComponent(usuarioActualId)}`);
    if (!respuesta.ok) {
      throw new Error("No se pudieron cargar los datos del usuario autenticado.");
    }

    const usuario = await respuesta.json();
    const nombreTitular = usuario.nombreCompleto || usuario.nombre || "Usuario";
    const cuentas = Array.isArray(usuario.cuentasBancarias) ? usuario.cuentasBancarias : [];
    movimientos = cuentas.flatMap((cuenta) =>
      (Array.isArray(cuenta.movimientos) ? cuenta.movimientos : []).map((movimiento) => ({
        accountId: String(cuenta.numeroCuenta || ""),
        ownerName: nombreTitular,
        type: movimiento.tipo,
        description: movimiento.descripcion || movimiento.concepto || "",
        date: movimiento.fecha || "",
        amount: Number(movimiento.monto) || 0
      }))
    ).sort((a, b) => new Date(b.date) - new Date(a.date));
    agregarCuentasAlFiltro(cuentas, nombreTitular);
    document.getElementById("titular-historial").textContent = `Titular: ${nombreTitular}`;
  } catch (error) {
    mensajeCarga = error instanceof TypeError
      ? "No se pudo conectar con JSON Server. Inicia el servidor en el puerto 3000."
      : error.message;
  }

  renderizar();
}

function reiniciarPagina() {
  paginaActual = 1;
  renderizar();
}

filtroCuenta.addEventListener("change", reiniciarPagina);
filtroTipo.addEventListener("change", reiniciarPagina);
filtroDesde.addEventListener("change", reiniciarPagina);
filtroHasta.addEventListener("change", reiniciarPagina);

btnLimpiar.addEventListener("click", () => {
  filtroCuenta.value = "all";
  filtroTipo.value = "all";
  filtroDesde.value = "";
  filtroHasta.value = "";
  reiniciarPagina();
});

btnAnterior.addEventListener("click", () => {
  if (paginaActual > 1) {
    paginaActual--;
    renderizar();
  }
});

btnSiguiente.addEventListener("click", () => {
  const totalPaginas = Math.max(1, Math.ceil(obtenerMovimientosFiltrados().length / POR_PAGINA));
  if (paginaActual < totalPaginas) {
    paginaActual++;
    renderizar();
  }
});

renderizar();
cargarMovimientos();
