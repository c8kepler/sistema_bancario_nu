import {
  crearCuentaAhorros,
  formatearMoneda,
  generarNumeroCuentaUnico
} from "./cuentas-utils.js";

const API_CUENTAS_URL = "https://api-proyecto-db-nu-bank-production.up.railway.app/cuentas";
const sesion = window.sesionActual;
const form = document.getElementById("formAbrirCuenta");
const listaCuentas = document.getElementById("listaCuentas");
const detalleCuenta = document.getElementById("detalleCuenta");
const mensaje = document.getElementById("mensaje");
const nombreTitular = document.getElementById("nombreTitular");

let usuarios = [];
let usuarioActual = null;

function mostrarMensaje(texto, esError = false) {
  if (!mensaje) return;
  mensaje.textContent = texto;
  mensaje.className = `alert-box ${esError ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`;
}

function agregarTexto(contenedor, texto, clase = "") {
  const parrafo = document.createElement("p");
  parrafo.textContent = texto;
  if (clase) parrafo.className = clase;
  contenedor.appendChild(parrafo);
}

function crearBoton(texto, clase, alHacerClick) {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = `btn ${clase} btn-sm`;
  boton.textContent = texto;
  boton.addEventListener("click", alHacerClick);
  return boton;
}

async function guardarCuentas(cuentasBancarias) {
  const respuesta = await fetch(
    `${API_CUENTAS_URL}/${encodeURIComponent(usuarioActual.id)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cuentasBancarias })
    }
  );
  if (!respuesta.ok) {
    throw new Error("No se pudieron guardar los cambios de las cuentas.");
  }
  usuarioActual.cuentasBancarias = cuentasBancarias;
  usuarios = usuarios.map((usuario) =>
    String(usuario.id) === String(usuarioActual.id) ? usuarioActual : usuario
  );
}

function renderizarDetalle(cuenta) {
  if (!detalleCuenta) return;
  detalleCuenta.replaceChildren();
  const titular = usuarioActual.nombreCompleto || usuarioActual.nombre || "Usuario";
  const caja = document.createElement("div");
  caja.className = "detail-box";
  agregarTexto(caja, `Titular: ${titular}`);
  agregarTexto(caja, `Número de cuenta: ${cuenta.numeroCuenta}`);
  agregarTexto(caja, `Tipo: Cuenta de ${cuenta.tipo}`);
  agregarTexto(caja, `Saldo: ${formatearMoneda(cuenta.saldo)}`);
  agregarTexto(caja, `Estado: ${cuenta.estado}`);
  detalleCuenta.appendChild(caja);

  const encabezado = document.createElement("h3");
  encabezado.textContent = "Movimientos";
  detalleCuenta.appendChild(encabezado);
  const movimientos = Array.isArray(cuenta.movimientos) ? cuenta.movimientos : [];
  if (movimientos.length === 0) {
    agregarTexto(detalleCuenta, "No hay movimientos registrados.", "muted");
    return;
  }

  const lista = document.createElement("ul");
  lista.className = "mov-list";
  for (const movimiento of [...movimientos].reverse()) {
    const item = document.createElement("li");
    item.className = "mov-item";
    const tipo = movimiento.tipo === "deposit" ? "Depósito" : movimiento.tipo;
    const fecha = new Date(movimiento.fecha);
    agregarTexto(item, `${tipo}: ${formatearMoneda(movimiento.monto)}`, "mov-top");
    agregarTexto(
      item,
      `${movimiento.descripcion || "Movimiento"} · ${Number.isNaN(fecha.getTime()) ? "" : fecha.toLocaleString("es-CO")}`,
      "mov-meta"
    );
    lista.appendChild(item);
  }
  detalleCuenta.appendChild(lista);
}

function renderizarCuentas() {
  if (!listaCuentas) return;
  listaCuentas.replaceChildren();
  const cuentas = Array.isArray(usuarioActual.cuentasBancarias)
    ? usuarioActual.cuentasBancarias
    : [];
  if (cuentas.length === 0) {
    agregarTexto(listaCuentas, "No tienes cuentas bancarias registradas.", "muted");
    return;
  }

  for (const cuenta of cuentas) {
    const elemento = document.createElement("article");
    elemento.className = "account-item";
    const informacion = document.createElement("div");
    const titular = usuarioActual.nombreCompleto || usuarioActual.nombre || "Usuario";
    agregarTexto(informacion, `Cuenta de ${cuenta.tipo}`);
    agregarTexto(informacion, `Titular: ${titular}`, "muted");
    agregarTexto(informacion, `Número: ${cuenta.numeroCuenta}`, "muted");
    agregarTexto(informacion, formatearMoneda(cuenta.saldo), "saldo-text");

    const acciones = document.createElement("div");
    acciones.className = "actions-group";
    acciones.appendChild(crearBoton("Ver detalle", "btn-secondary", () => renderizarDetalle(cuenta)));
    acciones.appendChild(crearBoton(
      cuenta.estado === "Activa" ? "Bloquear" : "Desbloquear",
      cuenta.estado === "Activa" ? "btn-warn" : "btn-success",
      async () => {
        try {
          const nuevasCuentas = usuarioActual.cuentasBancarias.map((item) =>
            String(item.numeroCuenta) === String(cuenta.numeroCuenta)
              ? { ...item, estado: item.estado === "Activa" ? "Bloqueada" : "Activa" }
              : item
          );
          await guardarCuentas(nuevasCuentas);
          renderizarCuentas();
          const actualizada = nuevasCuentas.find(
            (item) => String(item.numeroCuenta) === String(cuenta.numeroCuenta)
          );
          renderizarDetalle(actualizada);
          mostrarMensaje("Estado de la cuenta actualizado.");
        } catch (error) {
          mostrarMensaje(error.message, true);
        }
      }
    ));

    elemento.append(informacion, acciones);
    listaCuentas.appendChild(elemento);
  }
}

async function cargarDatos() {
  try {
    const respuesta = await fetch(API_CUENTAS_URL);
    if (!respuesta.ok) {
      throw new Error("No se pudieron cargar las cuentas.");
    }
    usuarios = await respuesta.json();
    usuarioActual = usuarios.find((usuario) => String(usuario.id) === String(sesion?.id));
    if (!usuarioActual) {
      throw new Error("No se encontraron los datos del usuario autenticado.");
    }
    usuarioActual.cuentasBancarias = Array.isArray(usuarioActual.cuentasBancarias)
      ? usuarioActual.cuentasBancarias
      : [];
    if (nombreTitular) {
      nombreTitular.textContent = `Titular: ${usuarioActual.nombreCompleto || usuarioActual.nombre}`;
    }
    renderizarCuentas();
    const submitBtn = form?.querySelector("button[type='submit']");
    if (submitBtn) submitBtn.disabled = false;
  } catch (error) {
    mostrarMensaje(
      error instanceof TypeError
        ? "No se pudo conectar con el servidor de cuentas."
        : error.message,
      true
    );
    if (listaCuentas) listaCuentas.textContent = error.message;
  }
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const boton = form.querySelector("button[type='submit']");

  try {
    if (boton) boton.disabled = true;
    if (!usuarioActual) {
      throw new Error("Espera a que se carguen tus datos antes de crear una cuenta.");
    }
    const numeroCuenta = generarNumeroCuentaUnico(usuarios);
    const nuevasCuentas = [
      ...usuarioActual.cuentasBancarias,
      crearCuentaAhorros(numeroCuenta)
    ];
    await guardarCuentas(nuevasCuentas);
    renderizarCuentas();
    mostrarMensaje(`Cuenta de ahorros ${numeroCuenta} creada con ${formatearMoneda(200000)}.`);
  } catch (error) {
    mostrarMensaje(error.message, true);
  } finally {
    if (boton) boton.disabled = false;
  }
});

const submitInicial = form?.querySelector("button[type='submit']");
if (submitInicial) submitInicial.disabled = true;
cargarDatos();