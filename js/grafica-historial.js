const canvas = document.getElementById("grafica-movimientos");
let grafica;

function obtenerMes(fecha) {
  const fechaParseada = new Date(String(fecha || ""));
  if (!Number.isNaN(fechaParseada.getTime())) {
    return `${fechaParseada.getFullYear()}-${String(fechaParseada.getMonth() + 1).padStart(2, "0")}`;
  }
  return String(fecha || "").slice(0, 7);
}

function formatearMes(mes) {
  const fecha = new Date(`${mes}-01T12:00:00`);
  return new Intl.DateTimeFormat("es-CO", { month: "short", year: "numeric" }).format(fecha);
}

function actualizarGrafica(movimientos) {
  const totalesPorMes = new Map();

  for (const movimiento of movimientos) {
    const mes = obtenerMes(movimiento.date);
    if (!/^\d{4}-\d{2}$/.test(mes)) continue;

    const totales = totalesPorMes.get(mes) || { ingresos: 0, gastos: 0 };
    const monto = Number(movimiento.amount) || 0;
    if (movimiento.type === "deposit" || movimiento.type === "transfer_in") {
      totales.ingresos += monto;
    } else if (movimiento.type === "withdrawal" || movimiento.type === "transfer_out") {
      totales.gastos += monto;
    }
    totalesPorMes.set(mes, totales);
  }

  const meses = [...totalesPorMes.keys()].sort();
  const datos = {
    labels: meses.map(formatearMes),
    datasets: [
      {
        label: "Ingresos",
        data: meses.map((mes) => totalesPorMes.get(mes).ingresos),
        backgroundColor: " #820ad1",
        borderRadius: 4
      },
      {
        label: "Gastos",
        data: meses.map((mes) => totalesPorMes.get(mes).gastos),
        backgroundColor: "#d7a4ff",
        borderRadius: 4
      }
    ]
  };

  if (grafica) {
    grafica.data = datos;
    grafica.update();
    return;
  }

  if (!canvas || !window.Chart) return;
  grafica = new window.Chart(canvas, {
    type: "bar",
    data: datos,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { position: "top", align: "end" },
        tooltip: {
          callbacks: {
            label(contexto) {
              return `${contexto.dataset.label}: ${new Intl.NumberFormat("es-CO", {
                style: "currency",
                currency: "COP",
                maximumFractionDigits: 0
              }).format(contexto.parsed.y || 0)}`;
            }
          }
        }
      },
      scales: {
        x: { grid: { display: false } },
        y: {
          beginAtZero: true,
          ticks: {
            callback(valor) {
              return new Intl.NumberFormat("es-CO", {
                notation: "compact",
                maximumFractionDigits: 1
              }).format(valor);
            }
          }
        }
      }
    }
  });
}

document.addEventListener("historial:movimientos-actualizados", (evento) => {
  actualizarGrafica(evento.detail.movimientos);
});