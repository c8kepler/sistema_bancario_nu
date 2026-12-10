import { adaptarMovimiento, obtenerMovimientosUsuario } from "./movimientos.js";

const usuarioActualId = "1";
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
    transfer_out: "Enviado",
    transfer_in: "Recibido"
  };
  return etiquetas[tipo] || tipo;
}

function obtenerFechaISO(fecha) {
  const fechaTexto = String(fecha || "");
  const fechaParseada = new Date(fechaTexto);

  if (!Number.isNaN(fechaParseada.getTime())) {
    return fechaParseada.toISOString().slice(0, 10);
  }
  return fechaTexto.slice(0, 10);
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
    if (desde && fechaMovimiento < desde) {
      return false;
    }
    if (hasta && fechaMovimiento > hasta) {
      return false;
    }
    return true;
  });
}

function agregarCelda(fila, texto) {
  const celda = document.createElement("td");
  celda.textContent = texto;
  fila.appendChild(celda);
}

function renderizar() {
  const movimientosFiltrados = obtenerMovimientosFiltrados();
  const totalPaginas = Math.max(1, Math.ceil(movimientosFiltrados.length / POR_PAGINA));

  if (paginaActual > totalPaginas) {
    paginaActual = totalPaginas;
  }

  const inicio = (paginaActual - 1) * POR_PAGINA;
  const movimientosPagina = movimientosFiltrados.slice(inicio, inicio + POR_PAGINA);
  tablaBody.innerHTML = "";

  if (mensajeCarga) {
    const fila = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = 5;
    celda.textContent = mensajeCarga;
    fila.appendChild(celda);
    tablaBody.appendChild(fila);
  } else if (movimientosPagina.length === 0) {
    const fila = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = 5;
    celda.textContent = "No hay movimientos para mostrar.";
    fila.appendChild(celda);
    tablaBody.appendChild(fila);
  } else {
    for (const movimiento of movimientosPagina) {
      const fila = document.createElement("tr");
      fila.dataset.movimientoTipo = movimiento.type;
      agregarCelda(fila, obtenerFechaISO(movimiento.date));
      agregarCelda(fila, movimiento.accountId);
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

function agregarCuentasAlFiltro(movimientosUsuario) {
  filtroCuenta.innerHTML = "";
  const todas = document.createElement("option");
  todas.value = "all";
  todas.textContent = "Todas";
  filtroCuenta.appendChild(todas);

  const cuentas = [...new Set(
    movimientosUsuario.map((movimiento) => movimiento.accountId).filter(Boolean)
  )];

  for (const numeroCuenta of cuentas) {
    const opcion = document.createElement("option");
    opcion.value = numeroCuenta;
    opcion.textContent = `${numeroCuenta} · Cuenta`;
    filtroCuenta.appendChild(opcion);
  }
}

async function cargarMovimientos() {
  try {
    const registros = await obtenerMovimientosUsuario(usuarioActualId);
    movimientos = registros.map((movimiento) =>
      adaptarMovimiento(movimiento, usuarioActualId)
    );
    agregarCuentasAlFiltro(movimientos);
    mensajeCarga = "";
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
