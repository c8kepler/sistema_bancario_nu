const API_URL = "http://localhost:3000/cuentas";

let todosLosRegistros = [];
let titulares = [];
let cuentasBancarias = [];
let titularSeleccionadoId = "";
let cuentaSeleccionadaId = "";

function estaCuentaBloqueada(cuenta) {
  return Boolean(cuenta?.bloqueada) || cuenta?.estado === "BLOQUEADA";
}

function puedeRealizarOperacion(cuenta, accion = "realizar operaciones") {
  if (!cuenta) {
    Swal.fire({
      icon: "warning",
      title: "Cuenta no encontrada",
      text: "Selecciona una cuenta válida.",
      confirmButtonColor: "#820ad1",
    });
    return false;
  }

  if (estaCuentaBloqueada(cuenta)) {
    Swal.fire({
      icon: "error",
      title: "Cuenta bloqueada",
      text: `No es posible ${accion} porque la cuenta ${cuenta.numeroCuenta || cuenta.id} está bloqueada.`,
      confirmButtonColor: "#820ad1",
    });
    return false;
  }

  return true;
}

function renderizarBloqueoEnVista(cuenta) {
  const bloqueada = estaCuentaBloqueada(cuenta);
  return {
    bloqueada,
    badgeClase: bloqueada ? "badge-bloqueada" : "badge-activa",
    badgeTexto: bloqueada ? "Bloqueada" : "Activa",
    btnClase: bloqueada ? "btn-success" : "btn-warn",
    btnTexto: bloqueada ? "Desbloquear" : "Bloquear",
  };
}

function mostrarMensajeGlobal(texto, tipo = "info") {
  const mensajeEl = document.querySelector("#mensaje");
  if (!mensajeEl) return;

  mensajeEl.textContent = texto;
  mensajeEl.classList.remove("hidden");

  if (tipo === "error") {
    mensajeEl.style.backgroundColor = "#fee2e2";
    mensajeEl.style.color = "#991b1b";
  } else if (tipo === "exito") {
    mensajeEl.style.backgroundColor = "#d1fae5";
    mensajeEl.style.color = "#065f46";
  } else {
    mensajeEl.style.backgroundColor = "#ede9fe";
    mensajeEl.style.color = "#5b21b6";
  }
}

function ocultarMensajeGlobal() {
  const mensajeEl = document.querySelector("#mensaje");
  if (!mensajeEl) return;
  mensajeEl.classList.add("hidden");
  mensajeEl.textContent = "";
}

function formatearMoneda(valor) {
  const numero = Number(valor) || 0;
  return numero.toLocaleString("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 2,
  });
}

function generarNumeroCuentaUnico(tipo) {
  const prefijo = tipo === "Corriente" ? "20" : "10";
  const existentes = new Set(
    cuentasBancarias.map((c) => String(c.numeroCuenta)),
  );

  let numero = "";
  do {
    const aleatorio = Math.floor(10000000 + Math.random() * 90000000);
    numero = `${prefijo}${aleatorio}`;
  } while (existentes.has(numero));

  return numero;
}

function esCuentaBancaria(registro) {
  return Boolean(registro && registro.numeroCuenta);
}

function clasificarRegistros(registros) {
  todosLosRegistros = Array.isArray(registros) ? registros : [];
  cuentasBancarias = todosLosRegistros.filter(esCuentaBancaria);
  titulares = todosLosRegistros.filter((r) => !esCuentaBancaria(r));
}

function obtenerCuentasDeTitular(titularId) {
  if (!titularId) return [];
  const titular = titulares.find((t) => String(t.id) === String(titularId));
  return cuentasBancarias.filter((c) => {
    const mismoId = String(c.titularId) === String(titularId);
    const mismoDocumento =
      titular &&
      c.documentoTitular &&
      String(c.documentoTitular) === String(titular.documento);
    return mismoId || mismoDocumento;
  });
}

function renderizarSelectTitulares() {
  const selectEl = document.querySelector("#selectTitular");
  if (!selectEl) return;

  const valorPrevio = titularSeleccionadoId || selectEl.value;
  selectEl.innerHTML = `<option value="">Selecciona un usuario...</option>`;

  titulares.forEach((titular) => {
    const option = document.createElement("option");
    option.value = String(titular.id);
    const nombre =
      titular.nombre || titular.nombreCompleto || "Usuario sin nombre";
    const doc = titular.documento ? ` (${titular.documento})` : "";
    option.textContent = `${nombre}${doc}`;
    selectEl.appendChild(option);
  });

  if (
    valorPrevio &&
    titulares.some((t) => String(t.id) === String(valorPrevio))
  ) {
    selectEl.value = String(valorPrevio);
    titularSeleccionadoId = String(valorPrevio);
  } else if (titulares.length > 0 && !titularSeleccionadoId) {
    titularSeleccionadoId = String(titulares[0].id);
    selectEl.value = titularSeleccionadoId;
  }
}

function renderizarDetalleCuenta() {
  const detalleEl = document.querySelector("#detalleCuenta");
  if (!detalleEl) return;

  const cuenta = cuentasBancarias.find(
    (c) => String(c.id) === String(cuentaSeleccionadaId),
  );
  if (!cuenta) {
    detalleEl.innerHTML = `<p class="muted">Selecciona una cuenta para ver su detalle y movimientos.</p>`;
    return;
  }

  const estadoVista = renderizarBloqueoEnVista(cuenta);
  const movimientos = Array.isArray(cuenta.movimientos)
    ? cuenta.movimientos
    : [];

  const avisoBloqueoHtml = estadoVista.bloqueada
    ? `
      <div class="blocked-notice">
        <strong>Cuenta bloqueada:</strong> Esta cuenta no puede realizar operaciones mientras permanezca bloqueada.
      </div>
    `
    : "";

  const movimientosHtml =
    movimientos.length === 0
      ? `<p class="muted">No hay movimientos registrados en esta cuenta.</p>`
      : `
        <ul class="mov-list">
          ${movimientos
            .map(
              (mov) => `
                <li class="mov-item">
                  <div class="mov-top">
                    <span>${mov.tipo || "Movimiento"}</span>
                    <span>${formatearMoneda(mov.monto)}</span>
                  </div>
                  <div class="mov-meta">
                    ${mov.descripcion || "Sin descripción"} · ${mov.fecha || ""}
                  </div>
                </li>
              `,
            )
            .join("")}
        </ul>
      `;

  detalleEl.innerHTML = `
    <div class="detail-box">
      <p><strong>Cuenta:</strong> ${cuenta.numeroCuenta}</p>
      <p><strong>Tipo:</strong> ${cuenta.tipo || "Ahorros"}</p>
      <p><strong>Saldo:</strong> ${formatearMoneda(cuenta.saldo)}</p>
      <p><strong>Estado:</strong> <span class="badge ${estadoVista.badgeClase}">${estadoVista.badgeTexto}</span></p>
    </div>

    ${avisoBloqueoHtml}

    <div class="actions-group" style="margin-bottom: 14px;">
      <button
        type="button"
        class="btn btn-primary btn-sm"
        data-action="operacion-prueba"
        data-id="${cuenta.id}"
        ${estadoVista.bloqueada ? "disabled" : ""}
      >
        Probar operación
      </button>
      <button
        type="button"
        class="btn ${estadoVista.btnClase} btn-sm"
        data-action="toggle-bloqueo"
        data-id="${cuenta.id}"
      >
        ${estadoVista.btnTexto}
      </button>
    </div>

    <h3 style="margin: 0 0 8px; font-size: 1rem;">Movimientos</h3>
    ${movimientosHtml}
  `;
}

function renderizarListaCuentas() {
  const listaEl = document.querySelector("#listaCuentas");
  if (!listaEl) return;

  if (!titularSeleccionadoId) {
    listaEl.innerHTML = `<p class="muted">Selecciona o registra un usuario para ver sus cuentas.</p>`;
    renderizarDetalleCuenta();
    return;
  }

  const cuentasUsuario = obtenerCuentasDeTitular(titularSeleccionadoId);
  if (cuentasUsuario.length === 0) {
    listaEl.innerHTML = `<p class="muted">Este usuario aún no tiene cuentas bancarias creadas.</p>`;
    cuentaSeleccionadaId = "";
    renderizarDetalleCuenta();
    return;
  }

  if (
    !cuentasUsuario.some((c) => String(c.id) === String(cuentaSeleccionadaId))
  ) {
    cuentaSeleccionadaId = String(cuentasUsuario[0].id);
  }

  listaEl.innerHTML = cuentasUsuario
    .map((cuenta) => {
      const estadoVista = renderizarBloqueoEnVista(cuenta);
      return `
        <div class="account-item">
          <div>
            <div class="account-badges">
              <strong>Cuenta ${cuenta.numeroCuenta}</strong>
              <span class="badge badge-type">${cuenta.tipo || "Ahorros"}</span>
              <span class="badge ${estadoVista.badgeClase}">${estadoVista.badgeTexto}</span>
            </div>
            <p class="saldo-text">${formatearMoneda(cuenta.saldo)}</p>
          </div>

          <div class="actions-group">
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              data-action="ver-detalle"
              data-id="${cuenta.id}"
            >
              Detalle
            </button>
            <button
              type="button"
              class="btn ${estadoVista.btnClase} btn-sm"
              data-action="toggle-bloqueo"
              data-id="${cuenta.id}"
            >
              ${estadoVista.btnTexto}
            </button>
          </div>
        </div>
      `;
    })
    .join("");

  renderizarDetalleCuenta();
}

async function cargarDatosDesdeApi() {
  const res = await fetch(API_URL);
  if (!res.ok) {
    throw new Error("No fue posible consultar /cuentas en JSON Server.");
  }
  const data = await res.json();
  clasificarRegistros(data);
  renderizarSelectTitulares();
  renderizarListaCuentas();
}

async function alternarBloqueoCuenta(cuenta, onActualizada) {
  if (!cuenta) return;

  const estaBloqueada = estaCuentaBloqueada(cuenta);
  const nuevoEstadoBloqueado = !estaBloqueada;

  const confirmacion = await Swal.fire({
    icon: "warning",
    title: nuevoEstadoBloqueado
      ? "¿Bloquear esta cuenta?"
      : "¿Desbloquear esta cuenta?",
    text: nuevoEstadoBloqueado
      ? `La cuenta ${cuenta.numeroCuenta || cuenta.id} no podrá realizar operaciones mientras esté bloqueada.`
      : `La cuenta ${cuenta.numeroCuenta || cuenta.id} volverá a estar habilitada para operaciones.`,
    showCancelButton: true,
    confirmButtonText: nuevoEstadoBloqueado
      ? "Sí, bloquear"
      : "Sí, desbloquear",
    cancelButtonText: "Cancelar",
    confirmButtonColor: nuevoEstadoBloqueado ? "#d97706" : "#059669",
  });

  if (!confirmacion.isConfirmed) return;

  const res = await fetch(`${API_URL}/${encodeURIComponent(cuenta.id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      bloqueada: nuevoEstadoBloqueado,
      estado: nuevoEstadoBloqueado ? "BLOQUEADA" : "ACTIVA",
    }),
  });

  if (!res.ok) {
    throw new Error("No se pudo actualizar el estado de la cuenta.");
  }

  const cuentaActualizada = await res.json();
  if (typeof onActualizada === "function") {
    await onActualizada(cuentaActualizada);
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  const selectTitularEl = document.querySelector("#selectTitular");
  const formAbrirCuentaEl = document.querySelector("#formAbrirCuenta");
  const tipoCuentaEl = document.querySelector("#tipoCuenta");
  const saldoInicialEl = document.querySelector("#saldoInicial");
  const listaCuentasEl = document.querySelector("#listaCuentas");
  const detalleCuentaEl = document.querySelector("#detalleCuenta");

  selectTitularEl?.addEventListener("change", (e) => {
    titularSeleccionadoId = e.target.value;
    cuentaSeleccionadaId = "";
    ocultarMensajeGlobal();
    renderizarListaCuentas();
  });

  formAbrirCuentaEl?.addEventListener("submit", async (e) => {
    e.preventDefault();
    ocultarMensajeGlobal();

    if (!titularSeleccionadoId) {
      mostrarMensajeGlobal(
        "Primero selecciona un usuario en la barra superior.",
        "error",
      );
      return;
    }

    const titular = titulares.find(
      (t) => String(t.id) === String(titularSeleccionadoId),
    );
    if (!titular) {
      mostrarMensajeGlobal("El usuario seleccionado no es válido.", "error");
      return;
    }

    const tipo = tipoCuentaEl?.value || "Ahorros";
    const saldoInicial = Number(saldoInicialEl?.value);

    if (Number.isNaN(saldoInicial) || saldoInicial < 0) {
      mostrarMensajeGlobal(
        "Ingresa un saldo inicial válido (0 o mayor).",
        "error",
      );
      return;
    }

    const nuevaCuentaBancaria = {
      titularId: titular.id,
      documentoTitular: titular.documento || "",
      numeroCuenta: generarNumeroCuentaUnico(tipo),
      tipo,
      saldo: saldoInicial,
      bloqueada: false,
      estado: "ACTIVA",
      movimientos:
        saldoInicial > 0
          ? [
              {
                tipo: "Depósito inicial",
                monto: saldoInicial,
                descripcion: "Apertura de cuenta",
                fecha: new Date().toLocaleString("es-CO"),
              },
            ]
          : [],
    };

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nuevaCuentaBancaria),
      });

      if (!res.ok) {
        throw new Error("No se pudo crear la cuenta bancaria.");
      }

      const creada = await res.json();
      cuentaSeleccionadaId = String(creada.id);
      formAbrirCuentaEl.reset();
      await cargarDatosDesdeApi();
      mostrarMensajeGlobal(
        `Cuenta ${creada.numeroCuenta} creada correctamente.`,
        "exito",
      );
    } catch (error) {
      mostrarMensajeGlobal(
        "Error al crear la cuenta. Verifica que JSON Server esté activo en el puerto 3000.",
        "error",
      );
    }
  });

  async function manejarAccionCuenta(event) {
    const boton = event.target.closest("button[data-action]");
    if (!boton) return;

    const accion = boton.dataset.action;
    const id = boton.dataset.id;
    const cuenta = cuentasBancarias.find((c) => String(c.id) === String(id));
    if (!cuenta) return;

    if (accion === "ver-detalle") {
      cuentaSeleccionadaId = String(cuenta.id);
      renderizarDetalleCuenta();
      return;
    }

    if (accion === "toggle-bloqueo") {
      try {
        await alternarBloqueoCuenta(cuenta, async (actualizada) => {
          cuentaSeleccionadaId = String(actualizada.id);
          await cargarDatosDesdeApi();
          mostrarMensajeGlobal(
            estaCuentaBloqueada(actualizada)
              ? `La cuenta ${actualizada.numeroCuenta} fue bloqueada.`
              : `La cuenta ${actualizada.numeroCuenta} fue desbloqueada.`,
            "exito",
          );
        });
      } catch (error) {
        mostrarMensajeGlobal(
          "No se pudo cambiar el estado de la cuenta.",
          "error",
        );
      }
      return;
    }

    if (accion === "operacion-prueba") {
      if (!puedeRealizarOperacion(cuenta, "ejecutar esta operación")) {
        return;
      }

      Swal.fire({
        icon: "success",
        title: "Cuenta habilitada",
        text: `La cuenta ${cuenta.numeroCuenta} está activa y puede realizar operaciones.`,
        confirmButtonColor: "#820ad1",
      });
    }
  }

  listaCuentasEl?.addEventListener("click", manejarAccionCuenta);
  detalleCuentaEl?.addEventListener("click", manejarAccionCuenta);

  try {
    await cargarDatosDesdeApi();
  } catch (error) {
    if (listaCuentasEl) {
      listaCuentasEl.innerHTML = `<p class="muted">No se pudo conectar con JSON Server en http://localhost:3000/cuentas.</p>`;
    }
    mostrarMensajeGlobal(
      "Asegúrate de tener JSON Server corriendo en el puerto 3000.",
      "error",
    );
  }
});
