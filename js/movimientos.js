export const API_MOVIMIENTOS_URL = "https://api-proyecto-db-nu-bank-production.up.railway.app/movimientos";

export async function obtenerMovimientosUsuario(usuarioId) {
  const respuesta = await fetch(API_MOVIMIENTOS_URL);
  if (!respuesta.ok) {
    throw new Error("No se pudieron cargar los movimientos.");
  }

  const movimientos = await respuesta.json();
  if (!Array.isArray(movimientos)) {
    throw new Error("La respuesta de movimientos no tiene un formato válido.");
  }

  return movimientos.filter((movimiento) => {
    const emisorId = movimiento.emisor && movimiento.emisor.usuarioId;
    const receptorId = movimiento.receptor && movimiento.receptor.usuarioId;
    return String(emisorId) === String(usuarioId) ||
      String(receptorId) === String(usuarioId);
  });
}

export function adaptarMovimiento(movimiento, usuarioId) {
  const enviado =
    String(movimiento.emisor.usuarioId) === String(usuarioId);
  const cuentaUsuario = enviado
    ? movimiento.emisor.numeroCuenta
    : movimiento.receptor.numeroCuenta;

  return {
    accountId: String(cuentaUsuario || ""),
    type: enviado ? "transfer_out" : "transfer_in",
    description: String(movimiento.concepto || ""),
    date: movimiento.fecha || "",
    amount: Number(movimiento.monto) || 0
  };
}
