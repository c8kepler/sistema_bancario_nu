export function generarNumeroCuentaUnico(usuarios) {
  const numerosExistentes = new Set(
    usuarios.flatMap((usuario) =>
      (Array.isArray(usuario.cuentasBancarias) ? usuario.cuentasBancarias : [])
        .map((cuenta) => String(cuenta.numeroCuenta))
    )
  );

  for (let intento = 0; intento < 20; intento++) {
    const digitos = new Uint8Array(10);
    crypto.getRandomValues(digitos);
    const numeroCuenta = `${1 + (digitos[0] % 9)}${Array.from(
      digitos.slice(1),
      (digito) => digito % 10
    ).join("")}`;

    if (!numerosExistentes.has(numeroCuenta)) {
      return numeroCuenta;
    }
  }

  throw new Error("No fue posible generar un número de cuenta único.");
}

export function crearCuentaAhorros(numeroCuenta) {
  const fecha = new Date().toISOString();

  return {
    numeroCuenta,
    tipo: "Ahorros",
    saldo: 200000,
    estado: "Activa",
    movimientos: [{
      id: `apertura-${numeroCuenta}`,
      tipo: "deposit",
      monto: 200000,
      fecha,
      descripcion: "Saldo inicial de apertura"
    }]
  };
}

export function formatearMoneda(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  }).format(Number(valor) || 0);
}
