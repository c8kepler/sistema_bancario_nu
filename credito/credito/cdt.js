export function calcularCDT(capital, dias, teaPorcentaje) {
  if (capital <= 0 || dias <= 0 || teaPorcentaje < 0) {
    throw new Error("Ingresa valores válidos mayores a cero.");
  }

  const tasaDecimal = teaPorcentaje / 100;
  const fraccionAnio = dias / 360;
  const rendimiento = capital * tasaDecimal * fraccionAnio;
  const total = capital + rendimiento;

  return {
    rendimiento,
    total,
  };
}

export function calcularCredito(monto, meses, tasaMensualPorcentaje) {
  if (monto <= 0 || meses <= 0 || tasaMensualPorcentaje < 0) {
    throw new Error("Ingresa valores válidos para el crédito.");
  }

  const tasaDecimal = tasaMensualPorcentaje / 100;
  let cuotaMensual = 0;

  if (tasaDecimal === 0) {
    cuotaMensual = monto / meses;
  } else {
    const factor = Math.pow(1 + tasaDecimal, meses);
    cuotaMensual = (monto * (tasaDecimal * factor)) / (factor - 1);
  }

  const totalPagar = cuotaMensual * meses;
  const totalIntereses = totalPagar - monto;

  return {
    cuotaMensual,
    totalIntereses,
    totalPagar,
  };
}
