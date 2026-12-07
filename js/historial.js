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

function formatearMoneda(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  }).format(valor);
}

function obtenerMovimientosFiltrados() {
  const cuentaSel = filtroCuenta.value;
  const tipoSel = filtroTipo.value;
  const desdeVal = filtroDesde.value;
  const hastaVal = filtroHasta.value;

  const filtrados = [];

  for (const mov of movimientos) {
    if (cuentaSel !== "all" && String(mov.accountId) !== String(cuentaSel)) {
      continue;
    }

    if (tipoSel !== "all" && mov.type !== tipoSel) {
      continue;
    }

    const fechaMov = String(mov.date).slice(0, 10);

    if (desdeVal && fechaMov < desdeVal) {
      continue;
    }

    if (hastaVal && fechaMov > hastaVal) {
      continue;
    }

    filtrados.push(mov);
  }

  return filtrados;
}

function renderizar() {
  const listaFiltrada = obtenerMovimientosFiltrados();
  const totalPaginas = Math.max(1, Math.ceil(listaFiltrada.length / POR_PAGINA));

  if (paginaActual > totalPaginas) {
    paginaActual = totalPaginas;
  }

  const inicio = (paginaActual - 1) * POR_PAGINA;
  const fin = inicio + POR_PAGINA;
  const paginaItems = listaFiltrada.slice(inicio, fin);

  tablaBody.innerHTML = "";

  if (paginaItems.length === 0) {
    tablaBody.innerHTML = `<tr><td colspan="5">No hay movimientos para mostrar.</td></tr>`;
  } else {
    for (const item of paginaItems) {
      const fila = document.createElement("tr");
      fila.dataset.movimientoTipo = item.type;
      fila.innerHTML = `
        <td>${String(item.date).slice(0, 10)}</td>
        <td>${item.accountId}</td>
        <td>${item.type}</td>
        <td>${item.description || ""}</td>
        <td>${formatearMoneda(item.amount)}</td>
      `;
      tablaBody.appendChild(fila);
    }
  }

  infoPagina.textContent = `Página ${paginaActual} de ${totalPaginas}`;
  btnAnterior.disabled = paginaActual <= 1;
  btnSiguiente.disabled = paginaActual >= totalPaginas;
}

filtroCuenta.addEventListener("change", () => {
  paginaActual = 1;
  renderizar();
});

filtroTipo.addEventListener("change", () => {
  paginaActual = 1;
  renderizar();
});

filtroDesde.addEventListener("change", () => {
  paginaActual = 1;
  renderizar();
});

filtroHasta.addEventListener("change", () => {
  paginaActual = 1;
  renderizar();
});

btnLimpiar.addEventListener("click", () => {
  filtroCuenta.value = "all";
  filtroTipo.value = "all";
  filtroDesde.value = "";
  filtroHasta.value = "";
  paginaActual = 1;
  renderizar();
});

btnAnterior.addEventListener("click", () => {
  if (paginaActual > 1) {
    paginaActual -= 1;
    renderizar();
  }
});

btnSiguiente.addEventListener("click", () => {
  paginaActual += 1;
  renderizar();
});

renderizar();
