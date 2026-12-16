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
const btnDescargarCsv = document.getElementById("btn-descargar-csv");
const btnDescargarPdf = document.getElementById("btn-descargar-pdf");

let movimientos = [];
let paginaActual = 1;
let mensajeCarga = "";

/**
 * Nombre: formatearMoneda.
 * Explicacion: convierte un valor en moneda colombiana para mostrarlo en la tabla y exportaciones.
 */
function formatearMoneda(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  }).format(Number(valor) || 0);
}

/**
 * Nombre: obtenerNombreArchivo.
 * Explicacion: genera un nombre de archivo con la fecha actual y la extension indicada.
 */
function obtenerNombreArchivo(extension) {
  const hoy = new Date();
  const fecha = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
  return `extracto-movimientos-${fecha}.${extension}`;
}

/**
 * Nombre: descargarArchivo.
 * Explicacion: crea una descarga local a partir de texto o datos binarios.
 */
function descargarArchivo(contenido, tipo, nombreArchivo) {
  const blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}

/**
 * Nombre: escaparHtml.
 * Explicacion: convierte caracteres especiales en entidades HTML para evitar interpretacion como etiquetas.
 */
function escaparHtml(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, (caracter) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[caracter]);
}

/**
 * Nombre: descargarCsv.
 * Explicacion: genera un archivo CSV con los movimientos que actualmente estan filtrados.
 */
function descargarCsv(movimientosFiltrados) {
  const encabezados = ["Fecha", "Cuenta", "Titular", "Tipo", "Concepto", "Monto"];
  const filas = movimientosFiltrados.map((movimiento) => [
    obtenerFechaISO(movimiento.date),
    movimiento.accountId,
    movimiento.ownerName,
    obtenerEtiquetaTipo(movimiento.type),
    movimiento.description,
    formatearMoneda(movimiento.amount)
  ]);
  const contenidoCsv = [encabezados, ...filas]
    .map((fila) => fila
      .map((valor) => `"${String(valor ?? "").replaceAll('"', '""')}"`)
      .join(","))
    .join("\r\n");

  descargarArchivo(`\uFEFF${contenidoCsv}`, "text/csv;charset=utf-8", obtenerNombreArchivo("csv"));
}

/**
 * Nombre: textoPdf.
 * Explicacion: adapta texto con caracteres especiales para representarlo dentro del contenido PDF.
 */
function textoPdf(texto) {
  const reemplazos = {
    á: "\\351", Á: "\\301", é: "\\351", É: "\\305",
    í: "\\355", Í: "\\315", ó: "\\363", Ó: "\\323",
    ú: "\\372", Ú: "\\332", ü: "\\374", Ü: "\\334",
    ñ: "\\361", Ñ: "\\321",
    "$": "\\044", "\\": "\\\\", "(": "\\(", ")": "\\)"
  };
  return String(texto ?? "").replace(/[áÁéÉíÍóÓúÚüÜñÑ$\\()]/g, (caracter) => reemplazos[caracter]);
}

/**
 * Nombre: dividirTextoPdf.
 * Explicacion: divide una cadena larga en lineas que respetan la longitud maxima indicada.
 */
function dividirTextoPdf(texto, longitudMaxima) {
  const palabras = String(texto || "").split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return [""];

  const lineas = [];
  let lineaActual = "";
  palabras.forEach((palabra) => {
    const candidata = lineaActual ? `${lineaActual} ${palabra}` : palabra;
    if (candidata.length <= longitudMaxima) {
      lineaActual = candidata;
    } else {
      if (lineaActual) lineas.push(lineaActual);
      lineaActual = palabra;
    }
  });
  if (lineaActual) lineas.push(lineaActual);
  return lineas;
}

/**
 * Nombre: obtenerTotalesMensuales.
 * Explicacion: agrupa los movimientos filtrados por mes y suma ingresos y gastos.
 */
function obtenerTotalesMensuales(movimientosFiltrados) {
  const totalesPorMes = new Map();
  for (const movimiento of movimientosFiltrados) {
    const mes = obtenerFechaISO(movimiento.date).slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(mes)) continue;

    const totales = totalesPorMes.get(mes) || { ingresos: 0, gastos: 0 };
    if (movimiento.type === "deposit" || movimiento.type === "transfer_in") {
      totales.ingresos += Number(movimiento.amount) || 0;
    } else if (movimiento.type === "withdrawal" || movimiento.type === "transfer_out") {
      totales.gastos += Number(movimiento.amount) || 0;
    }
    totalesPorMes.set(mes, totales);
  }
  return [...totalesPorMes.entries()].sort(([mesA], [mesB]) => mesA.localeCompare(mesB));
}

/**
 * Nombre: agregarGraficaPdf.
 * Explicacion: agrega los comandos que dibujan la grafica de ingresos y gastos en el PDF.
 */
function agregarGraficaPdf(comandos, movimientosFiltrados) {
  const datos = obtenerTotalesMensuales(movimientosFiltrados);
  comandos.push(
    "0 0 0 rg /F1 13 Tf 1 0 0 1 21 525 Tm (Ingresos y gastos por mes) Tj",
    "0.51 0.04 0.82 rg 600 522 10 10 re f",
    "0 0 0 rg /F1 8 Tf 1 0 0 1 615 527 Tm (Ingresos) Tj",
    "0.84 0.64 1 rg 680 522 10 10 re f",
    "0 0 0 rg /F1 8 Tf 1 0 0 1 695 527 Tm (Gastos) Tj",
    "0.88 0.86 0.90 RG 0.5 w"
  );

  const x = 58;
  const yBase = 410;
  const alto = 82;
  const ancho = 690;
  const maximo = Math.max(1, ...datos.flatMap(([, valores]) => [valores.ingresos, valores.gastos]));
  for (let nivel = 0; nivel <= 4; nivel++) {
    const y = yBase + (alto * nivel) / 4;
    comandos.push(`${x} ${y} m ${x + ancho} ${y} l S`);
  }

  if (datos.length === 0) {
    comandos.push("/F1 9 Tf 1 0 0 1 300 450 Tm (No hay datos para graficar.) Tj");
    return;
  }

  const espacioMes = ancho / datos.length;
  const anchoBarra = Math.max(1, Math.min(12, espacioMes * 0.28));
  datos.forEach(([mes, valores], indice) => {
    const centro = x + espacioMes * (indice + 0.5);
    const altoIngresos = (valores.ingresos / maximo) * alto;
    const altoGastos = (valores.gastos / maximo) * alto;
    comandos.push(
      `0.51 0.04 0.82 rg ${centro - anchoBarra - 1} ${yBase} ${anchoBarra} ${altoIngresos} re f`,
      `0.84 0.64 1 rg ${centro + 1} ${yBase} ${anchoBarra} ${altoGastos} re f`
    );
    if (datos.length <= 24) {
      comandos.push(`0.25 0.23 0.27 rg /F1 6 Tf 1 0 0 1 ${centro - 13} 398 Tm (${textoPdf(mes.slice(5) + "/" + mes.slice(2, 4))}) Tj`);
    }
  });
}

/**
 * Nombre: crearPdf.
 * Explicacion: construye el extracto bancario PDF con tabla, paginacion y grafica.
 */
function crearPdf(movimientosFiltrados) {
  const columnas = [
    { titulo: "Fecha", x: 21, ancho: 70 },
    { titulo: "Cuenta", x: 91, ancho: 95 },
    { titulo: "Titular", x: 186, ancho: 125 },
    { titulo: "Tipo", x: 311, ancho: 145 },
    { titulo: "Concepto", x: 456, ancho: 205 },
    { titulo: "Monto", x: 661, ancho: 110 }
  ];
  const paginas = [];

  if (movimientosFiltrados.length === 0) {
    paginas.push([]);
  } else {
    let paginaActual = [];
    let yDisponible = 310;

    movimientosFiltrados.forEach((movimiento) => {
      const conceptoLineas = dividirTextoPdf(movimiento.description, 34);
      const tipoLineas = dividirTextoPdf(obtenerEtiquetaTipo(movimiento.type), 24);
      const titularLineas = dividirTextoPdf(movimiento.ownerName, 20);
      const altura = Math.max(20, 8 + Math.max(conceptoLineas.length, tipoLineas.length, titularLineas.length) * 9);

      if (yDisponible - altura < 45) {
        paginas.push(paginaActual);
        paginaActual = [];
        yDisponible = 500;
      }

      paginaActual.push({ movimiento, conceptoLineas, tipoLineas, titularLineas, altura });
      yDisponible -= altura;
    });
    paginas.push(paginaActual);
  }

  const objetos = [];
  objetos[1] = "<< /Type /Catalog /Pages 2 0 R >>";

  const idsPaginas = [];
  const idsContenidos = [];
  paginas.forEach((_, indice) => {
    idsPaginas.push(4 + indice * 2);
    idsContenidos.push(5 + indice * 2);
  });
  objetos[2] = `<< /Type /Pages /Kids [${idsPaginas.map((id) => `${id} 0 R`).join(" ")}] /Count ${paginas.length} >>`;
  objetos[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";

  paginas.forEach((pagina, indice) => {
    const pageId = idsPaginas[indice];
    const contentId = idsContenidos[indice];
    objetos[pageId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 792 612] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`;

    const comandos = [
      "BT",
      "/F1 16 Tf",
      "1 0 0 1 21 575 Tm",
      `(${textoPdf(`Extracto bancario - Pagina ${indice + 1} de ${paginas.length}`)}) Tj`,
      "0.75 w",
      "0.82 0.80 0.86 RG",
      "0.96 0.95 0.97 rg"
    ];

    if (indice === 0) {
      agregarGraficaPdf(comandos, movimientosFiltrados);
    }

    const encabezadoY = indice === 0 ? 340 : 530;
    comandos.push("0.96 0.95 0.97 rg");
    columnas.forEach((columna) => {
      comandos.push(`${columna.x} ${encabezadoY} ${columna.ancho} 26 re f`);
    });
    comandos.push("0.40 0.38 0.42 rg");
    columnas.forEach((columna) => {
      comandos.push(`/F1 8 Tf 1 0 0 1 ${columna.x + 5} ${encabezadoY + 9} Tm (${textoPdf(columna.titulo)}) Tj`);
    });

    comandos.push("0.50 w 0.82 0.80 0.86 RG 0.40 0.38 0.42 rg");
    let y = indice === 0 ? 310 : 500;

    pagina.forEach((fila) => {
      const movimiento = fila.movimiento;
      const altura = fila.altura;
      y -= altura;

      columnas.forEach((columna) => {
        comandos.push(`${columna.x} ${y} ${columna.ancho} ${altura} re S`);
      });

      const valores = [
        obtenerFechaISO(movimiento.date),
        String(movimiento.accountId),
        fila.titularLineas,
        fila.tipoLineas,
        fila.conceptoLineas,
        [formatearMoneda(movimiento.amount)]
      ];

      columnas.forEach((columna, indiceColumna) => {
        const contenido = valores[indiceColumna];
        const lineas = Array.isArray(contenido) ? contenido : [contenido];
        const desplazamiento = indiceColumna === 5 ? 0 : 5;
        lineas.forEach((linea, indiceLinea) => {
          const texto = textoPdf(linea);
          const yLinea = y + altura - 14 - indiceLinea * 9;
          let xLinea = columna.x + desplazamiento;
          if (indiceColumna === 5) {
            xLinea = columna.x + columna.ancho - 5 - (String(linea).length * 4.5);
          }
          comandos.push(`/F1 7.5 Tf 1 0 0 1 ${xLinea} ${yLinea} Tm (${texto}) Tj`);
        });
      });
    });

    if (pagina.length === 0) {
      comandos.push("/F1 9 Tf 1 0 0 1 21 500 Tm (No hay movimientos para mostrar.) Tj");
    }

    comandos.push("ET");
    const contenido = comandos.join("\n");
    objetos[contentId] = `<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`;
  });

  let pdf = "%PDF-1.4\n";
  const desplazamientos = [0];
  for (let id = 1; id < objetos.length; id++) {
    if (!objetos[id]) continue;
    desplazamientos[id] = pdf.length;
    pdf += `${id} 0 obj\n${objetos[id]}\nendobj\n`;
  }

  const inicioXref = pdf.length;
  pdf += `xref\n0 ${objetos.length}\n`;
  pdf += "0000000000 65535 f \n";
  for (let id = 1; id < objetos.length; id++) {
    pdf += desplazamientos[id] ? `${String(desplazamientos[id]).padStart(10, "0")} 00000 n \n` : "0000000000 00000 f \n";
  }
  pdf += `trailer\n<< /Size ${objetos.length} /Root 1 0 R >>\nstartxref\n${inicioXref}\n%%EOF`;

  return new Blob([pdf], { type: "application/pdf" });
}

/**
 * Nombre: descargarPdf.
 * Explicacion: crea el PDF filtrado y inicia su descarga con el nombre correspondiente.
 */
function descargarPdf(movimientosFiltrados) {
  descargarArchivo(crearPdf(movimientosFiltrados), "application/pdf", obtenerNombreArchivo("pdf"));
}

/**
 * Nombre: obtenerEtiquetaTipo.
 * Explicacion: devuelve el nombre legible de un tipo tecnico de movimiento.
 */
function obtenerEtiquetaTipo(tipo) {
  const etiquetas = {
    deposit: "Deposito",
    withdrawal: "Retiro",
    transfer_out: "Transferencia enviada",
    transfer_in: "Transferencia recibida"
  };
  return etiquetas[tipo] || tipo || "Movimiento";
}

/**
 * Nombre: obtenerFechaISO.
 * Explicacion: normaliza una fecha para compararla y mostrarla con formato AAAA-MM-DD.
 */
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

/**
 * Nombre: obtenerMovimientosFiltrados.
 * Explicacion: aplica los filtros de cuenta, tipo y fechas a la lista completa de movimientos.
 */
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

/**
 * Nombre: agregarCelda.
 * Explicacion: crea una celda de tabla, asigna su texto y la agrega a una fila.
 */
function agregarCelda(fila, texto) {
  const celda = document.createElement("td");
  celda.textContent = texto;
  fila.appendChild(celda);
}

/**
 * Nombre: renderizar.
 * Explicacion: filtra y pagina los movimientos, los muestra en la tabla y actualiza controles.
 */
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
  btnDescargarCsv.disabled = movimientosFiltrados.length === 0;
  btnDescargarPdf.disabled = movimientosFiltrados.length === 0;
  btnAnterior.disabled = paginaActual <= 1;
  btnSiguiente.disabled = paginaActual >= totalPaginas;
}

/**
 * Nombre: agregarCuentasAlFiltro.
 * Explicacion: completa el selector de cuentas con la opcion Todas y las cuentas del usuario.
 */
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

/**
 * Nombre: cargarMovimientos.
 * Explicacion: consulta al usuario autenticado, normaliza sus movimientos y activa el renderizado.
 */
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
  } catch (error) {
    mensajeCarga = error instanceof TypeError
      ? "No se pudo conectar con JSON Server. Inicia el servidor en el puerto 3000."
      : error.message;
  }

  renderizar();
}

/**
 * Nombre: reiniciarPagina.
 * Explicacion: devuelve la paginacion a la primera pagina y vuelve a renderizar el historial.
 */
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

btnDescargarCsv.addEventListener("click", () => {
  descargarCsv(obtenerMovimientosFiltrados());
});

btnDescargarPdf.addEventListener("click", () => {
  descargarPdf(obtenerMovimientosFiltrados());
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
