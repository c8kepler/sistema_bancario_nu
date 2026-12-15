import { calcularCDT, calcularCredito } from "../credito/credito/cdt.js";

const btnCdt = document.getElementById("btn-cdt");
const btnCredito = document.getElementById("btn-credito");
const camposCdt = document.getElementById("campos-cdt");
const camposCredito = document.getElementById("campos-credito");
const form = document.getElementById("simulador-form");
let modoActual = "cdt";

btnCdt.addEventListener("click", () => {
  modoActual = "cdt";
  btnCdt.classList.add("active");
  btnCredito.classList.remove("active");
  camposCdt.style.display = "block";
  camposCredito.style.display = "none";
});

btnCredito.addEventListener("click", () => {
  modoActual = "credito";
  btnCredito.classList.add("active");
  btnCdt.classList.remove("active");
  camposCredito.style.display = "block";
  camposCdt.style.display = "none";
});

const errorMsg = document.getElementById("error-msg");
const resultadoTitulo = document.getElementById("resultado-titulo");
const resultadoPrincipal = document.getElementById("resultado-principal");
const resultadoDetalle = document.getElementById("resultado-detalle");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  errorMsg.textContent = "";

  try {
    if (modoActual === "cdt") {
      const capital = Number(document.getElementById("capital").value);
      const dias = Number(document.getElementById("dias").value);
      const tea = Number(document.getElementById("tea").value);

      const { rendimiento, total } = calcularCDT(capital, dias, tea);

      resultadoTitulo.textContent = "Total estimado al vencimiento";
      resultadoPrincipal.textContent = `$${total.toLocaleString("es-CO")}`;
      resultadoDetalle.textContent = `Rendimiento estimado: $${rendimiento.toLocaleString("es-CO")} (${dias} días al ${tea}% TEA).`;
    } else {
      const monto = Number(document.getElementById("monto").value);
      const meses = Number(document.getElementById("meses").value);
      const tasaMensual = Number(document.getElementById("tasa-mensual").value);

      const { cuotaMensual, totalIntereses, totalPagar } = calcularCredito(
        monto,
        meses,
        tasaMensual,
      );

      resultadoTitulo.textContent = "Cuota mensual estimada";
      resultadoPrincipal.textContent = `$${cuotaMensual.toLocaleString("es-CO", { maximumFractionDigits: 0 })}`;
      resultadoDetalle.textContent = `Total intereses: $${totalIntereses.toLocaleString("es-CO", { maximumFractionDigits: 0 })} | Total a pagar: $${totalPagar.toLocaleString("es-CO", { maximumFractionDigits: 0 })}.`;
    }
  } catch (error) {
    errorMsg.textContent = error.message;
  }
});
