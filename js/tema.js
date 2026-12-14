const BOTON_TEMA_ID = "cambiarTema";
const CLAVE_TEMA = "tema";
const TEMA_OSCURO = "oscuro";

const botonesTema = document.querySelectorAll(`#${BOTON_TEMA_ID}`);

function aplicarTema(tema) {
	const esOscuro = tema === TEMA_OSCURO;

	document.documentElement.dataset.tema = esOscuro ? TEMA_OSCURO : "claro";

	botonesTema.forEach((boton) => {
		boton.textContent = esOscuro ? "☀" : "☾";
		boton.setAttribute(
			"aria-label",
			esOscuro ? "Cambiar a tema claro" : "Cambiar a tema oscuro",
		);
		boton.setAttribute("aria-pressed", String(esOscuro));
	});
}

let temaGuardado = "claro";

try {
	temaGuardado = localStorage.getItem(CLAVE_TEMA) || "claro";
} catch {
	temaGuardado = "claro";
}

aplicarTema(temaGuardado);

botonesTema.forEach((boton) => {
	boton.addEventListener("click", () => {
		const temaNuevo =
			document.documentElement.dataset.tema === TEMA_OSCURO ? "claro" : TEMA_OSCURO;

		aplicarTema(temaNuevo);

		try {
			localStorage.setItem(CLAVE_TEMA, temaNuevo);
		} catch {
		}
	});
});
