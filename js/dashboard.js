/* Nombre temporal del usuario */
/* TODO: Reemplazar el nombre temporal por el nombre del usuario autenticado. */
const nombre = "Pepito";
let saldoTotal = 0;

const saludo = document.getElementById("nombreUsuario");
const saldo = document.getElementById("saldoTotal");

saludo.textContent = `Hola, ${nombre}`;

/* TODO: Obtener las cuentas bancarias del usuario autenticado desde la fuente de datos */
/* TODO: Reemplazar este arreglo de prueba por las cuentas reales del usuario autenticado. */
const cuentas = [
    {saldo: 1500000},
    {saldo: 800000},
    {saldo: 350000}
];

for (let i = 0; i < cuentas.length; i++) {
    saldoTotal = saldoTotal + cuentas[i].saldo;
}

/* TODO: Verificar el formato de moneda colombiano cuando se implemente la presentación definitiva. */
saldo.textContent = `$ ${saldoTotal}`;
