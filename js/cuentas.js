const STORAGE_KEY = "cuentas";

let usuarios = [];
let titularActivoIndex = 0;
let cuentaSeleccionadaNum = null;

const selectTitular = document.getElementById("selectTitular");
const formAbrirCuenta = document.getElementById("formAbrirCuenta");
const listaCuentasEl = document.getElementById("listaCuentas");
const detalleCuentaEl = document.getElementById("detalleCuenta");
const mensajeEl = document.getElementById("mensaje");

function mostrarAviso(texto, esError = false) {
  mensajeEl.textContent = texto;
  mensajeEl.className = `p-3 rounded text-sm block ${
    esError
      ? "bg-red-900/70 text-red-200 border border-red-700"
      : "bg-emerald-900/70 text-emerald-200 border border-emerald-700"
  }`;
}

function normalizarUsuarios(rawData) {
  return rawData.map((user, idx) => ({
    ...user,
    cuentasBancarias: Array.isArray(user.cuentasBancarias)
      ? user.cuentasBancarias
      : [
          {
            numeroCuenta: `NU-${1000 + idx}`,
            tipo: "Ahorros",
            saldo: 0,
            estado: "Activa",
            movimientos: [
              {
                id: crypto.randomUUID
                  ? crypto.randomUUID()
                  : String(Date.now() + idx),
                tipo: "Apertura",
                monto: 0,
                fecha: new Date().toLocaleString(),
                descripcion: "Cuenta inicial asignada",
              },
            ],
          },
        ],
  }));
}

function cargarDatos() {
  const raw = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  usuarios = normalizarUsuarios(raw);
  guardarDatos();

  selectTitular.innerHTML = "";
  if (usuarios.length === 0) {
    selectTitular.innerHTML = `<option value="">Sin usuarios registrados</option>`;
    listaCuentasEl.innerHTML = `<p class="text-gray-400 text-sm">Primero registra un usuario en registro.html.</p>`;
    detalleCuentaEl.innerHTML = `<p class="text-gray-400 text-sm">No hay cuenta seleccionada.</p>`;
    return;
  }

  usuarios.forEach((u, i) => {
    const opt = document.createElement("option");
    opt.value = i;
    opt.textContent = `${u.nombreCompleto || "Usuario"} (${u.numeroDocumento || u.email || i})`;
    selectTitular.appendChild(opt);
  });

  if (titularActivoIndex >= usuarios.length) titularActivoIndex = 0;
  selectTitular.value = titularActivoIndex;
  const cuentasActuales = usuarios[titularActivoIndex].cuentasBancarias;
  cuentaSeleccionadaNum = cuentasActuales[0]?.numeroCuenta || null;

  renderizarCuentas();
  renderizarDetalle();
}

function guardarDatos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(usuarios));
}

function formatoMoneda(valor) {
  return Number(valor).toLocaleString("es-CO", {
    style: "currency",
    currency: "COP",
  });
}

// BANK-18 & BANK-21
function renderizarCuentas() {
  const usuario = usuarios[titularActivoIndex];
  if (!usuario) return;

  if (!usuario.cuentasBancarias.length) {
    listaCuentasEl.innerHTML = `<p class="text-gray-400 text-sm">Este usuario aún no tiene cuentas.</p>`;
    return;
  }

  listaCuentasEl.innerHTML = usuario.cuentasBancarias
    .map((cta) => {
      const esActiva = cta.estado === "Activa";
      const badgeClass = esActiva
        ? "bg-emerald-900 text-emerald-300 border-emerald-700"
        : "bg-red-900 text-red-300 border-red-700";

      return `
        <div class="border border-gray-800 bg-gray-800/60 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="flex items-center gap-2">
              <span class="font-bold text-white">${cta.numeroCuenta}</span>
              <span class="text-xs px-2 py-0.5 rounded bg-gray-700 text-gray-200">${cta.tipo}</span>
              <span class="text-xs px-2 py-0.5 rounded border ${badgeClass}">${cta.estado}</span>
            </div>
            <p class="text-lg font-semibold text-nu-purple mt-1">${formatoMoneda(cta.saldo)}</p>
          </div>
          <div class="flex items-center gap-2">
            <button onclick="seleccionarCuenta('${cta.numeroCuenta}')"
              class="bg-gray-700 hover:bg-gray-600 text-xs font-medium px-3 py-2 rounded">
              Ver detalle
            </button>
            <button onclick="confirmarCambioEstado('${cta.numeroCuenta}')"
              class="${esActiva ? "bg-amber-600 hover:bg-amber-500" : "bg-emerald-600 hover:bg-emerald-500"} text-xs font-medium px-3 py-2 rounded">
              ${esActiva ? "Bloquear" : "Desbloquear"}
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

// BANK-19: Apertura de cuenta
formAbrirCuenta.addEventListener("submit", (e) => {
  e.preventDefault();
  const usuario = usuarios[titularActivoIndex];
  if (!usuario) {
    mostrarAviso("Selecciona o crea un usuario primero.", true);
    return;
  }

  const tipo = document.getElementById("tipoCuenta").value;
  const saldoInicial = parseFloat(
    document.getElementById("saldoInicial").value,
  );

  if (isNaN(saldoInicial) || saldoInicial < 0) {
    mostrarAviso("Ingresa un saldo inicial válido (0 o mayor).", true);
    return;
  }

  const numeroCuenta = `NU-${Math.floor(100000 + Math.random() * 900000)}`;
  const nuevaCuenta = {
    numeroCuenta,
    tipo,
    saldo: saldoInicial,
    estado: "Activa",
    movimientos: [
      {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        tipo: "Apertura",
        monto: saldoInicial,
        fecha: new Date().toLocaleString(),
        descripcion: `Apertura de cuenta ${tipo}`,
      },
    ],
  };

  usuario.cuentasBancarias.push(nuevaCuenta);
  cuentaSeleccionadaNum = numeroCuenta;
  guardarDatos();
  formAbrirCuenta.reset();
  renderizarCuentas();
  renderizarDetalle();
  mostrarAviso(`Cuenta ${tipo} (${numeroCuenta}) creada con éxito.`);
});

// BANK-20: Detalle de cuenta y movimientos + operación rápida si está activa
function seleccionarCuenta(numeroCuenta) {
  cuentaSeleccionadaNum = numeroCuenta;
  renderizarDetalle();
}

function renderizarDetalle() {
  const usuario = usuarios[titularActivoIndex];
  const cuenta = usuario?.cuentasBancarias.find(
    (c) => c.numeroCuenta === cuentaSeleccionadaNum,
  );

  if (!cuenta) {
    detalleCuentaEl.innerHTML = `<p class="text-gray-400">No hay cuenta seleccionada.</p>`;
    return;
  }

  const bloqueada = cuenta.estado !== "Activa";
  const movsHtml = cuenta.movimientos
    .slice()
    .reverse()
    .map(
      (m) => `
      <li class="border-b border-gray-800 pb-2">
        <div class="flex justify-between text-white font-medium">
          <span>${m.tipo}</span>
          <span>${formatoMoneda(m.monto)}</span>
        </div>
        <p class="text-xs text-gray-400">${m.descripcion} · ${m.fecha}</p>
      </li>
    `,
    )
    .join("");

  detalleCuentaEl.innerHTML = `
    <div class="space-y-4">
      <div class="bg-gray-800/70 p-3 rounded border border-gray-700 space-y-1">
        <p class="text-white font-semibold">${cuenta.numeroCuenta} — ${cuenta.tipo}</p>
        <p class="text-gray-300">Saldo actual: <strong class="text-white">${formatoMoneda(cuenta.saldo)}</strong></p>
        <p class="text-gray-300">Estado: <strong>${cuenta.estado}</strong></p>
      </div>

      ${
        bloqueada
          ? `<p class="text-xs text-amber-300 bg-amber-950/60 border border-amber-800 p-2 rounded">
               Cuenta bloqueada: desbloquéala para registrar depósitos o retiros.
             </p>`
          : `<form id="formMovimiento" class="space-y-2 bg-gray-800/40 p-3 rounded border border-gray-800">
               <p class="text-xs font-semibold text-gray-300">Registrar movimiento</p>
               <div class="flex gap-2">
                 <select id="tipoMov" class="bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-xs text-white">
                   <option value="Depósito">Depósito</option>
                   <option value="Retiro">Retiro</option>
                 </select>
                 <input id="montoMov" type="number" min="1" step="0.01" required placeholder="Monto"
                   class="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-xs text-white" />
               </div>
               <button type="submit" class="w-full bg-nu-purple hover:opacity-90 text-xs font-semibold py-1.5 rounded">
                 Aplicar movimiento
               </button>
             </form>`
      }

      <div>
        <h3 class="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Historial de movimientos</h3>
        <ul class="space-y-2 max-h-60 overflow-y-auto pr-1">
          ${movsHtml || `<li class="text-gray-500 text-xs">Sin movimientos registrados.</li>`}
        </ul>
      </div>
    </div>
  `;

  const formMov = document.getElementById("formMovimiento");
  if (formMov) {
    formMov.addEventListener("submit", (e) => {
      e.preventDefault();
      const tipoMov = document.getElementById("tipoMov").value;
      const monto = parseFloat(document.getElementById("montoMov").value);

      if (isNaN(monto) || monto <= 0) {
        mostrarAviso("Ingresa un monto mayor a cero.", true);
        return;
      }

      if (tipoMov === "Retiro" && monto > cuenta.saldo) {
        mostrarAviso("Saldo insuficiente para realizar el retiro.", true);
        return;
      }

      cuenta.saldo =
        tipoMov === "Depósito" ? cuenta.saldo + monto : cuenta.saldo - monto;
      cuenta.movimientos.push({
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        tipo: tipoMov,
        monto,
        fecha: new Date().toLocaleString(),
        descripcion: `${tipoMov} en cuenta ${cuenta.numeroCuenta}`,
      });

      guardarDatos();
      renderizarCuentas();
      renderizarDetalle();
      mostrarAviso(`${tipoMov} de ${formatoMoneda(monto)} registrado.`);
    });
  }
}

// BANK-21: Bloqueo / desbloqueo con confirmación
async function confirmarCambioEstado(numeroCuenta) {
  const usuario = usuarios[titularActivoIndex];
  const cuenta = usuario?.cuentasBancarias.find(
    (c) => c.numeroCuenta === numeroCuenta,
  );
  if (!cuenta) return;

  const bloquear = cuenta.estado === "Activa";
  const accionTexto = bloquear ? "bloquear" : "desbloquear";

  const confirmacion = await Swal.fire({
    title: `¿${bloquear ? "Bloquear" : "Desbloquear"} cuenta ${cuenta.numeroCuenta}?`,
    text: bloquear
      ? "Mientras esté bloqueada no se podrán realizar movimientos en esta cuenta."
      : "La cuenta volverá a estar activa para operaciones.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: `Sí, ${accionTexto}`,
    cancelButtonText: "Cancelar",
  });

  if (!confirmacion.isConfirmed) return;

  cuenta.estado = bloquear ? "Bloqueada" : "Activa";
  cuenta.movimientos.push({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    tipo: bloquear ? "Bloqueo" : "Desbloqueo",
    monto: 0,
    fecha: new Date().toLocaleString(),
    descripcion: `Estado cambiado a ${cuenta.estado}`,
  });

  guardarDatos();
  renderizarCuentas();
  renderizarDetalle();
  mostrarAviso(`Cuenta ${cuenta.numeroCuenta} ahora está ${cuenta.estado}.`);
}

selectTitular.addEventListener("change", (e) => {
  titularActivoIndex = Number(e.target.value);
  const cuentasActuales = usuarios[titularActivoIndex]?.cuentasBancarias || [];
  cuentaSeleccionadaNum = cuentasActuales[0]?.numeroCuenta || null;
  renderizarCuentas();
  renderizarDetalle();
});

cargarDatos();
