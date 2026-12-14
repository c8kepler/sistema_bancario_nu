(() => {
  const boton = document.getElementById("toggleMenuMovil");
  const menu = document.getElementById("menuMovil");
  const icono = boton?.querySelector("[aria-hidden='true']");

  if (!boton || !menu || !icono) return;

  function cerrarMenu() {
    boton.setAttribute("aria-expanded", "false");
    boton.setAttribute("aria-label", "Abrir menú de navegación");
    icono.textContent = "☰";
    menu.hidden = true;
  }

  boton.addEventListener("click", () => {
    const estaAbierto = boton.getAttribute("aria-expanded") === "true";
    boton.setAttribute("aria-expanded", String(!estaAbierto));
    boton.setAttribute(
      "aria-label",
      estaAbierto ? "Abrir menú de navegación" : "Cerrar menú de navegación"
    );
    icono.textContent = estaAbierto ? "☰" : "×";
    menu.hidden = estaAbierto;
  });

  menu.addEventListener("click", (evento) => {
    if (evento.target instanceof Element && evento.target.closest("a")) {
      cerrarMenu();
    }
  });

  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") cerrarMenu();
  });
})();
