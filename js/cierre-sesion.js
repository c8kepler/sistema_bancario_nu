document.addEventListener("DOMContentLoaded", () => {
    const botonesCerrarSesion = document.querySelectorAll(
        "#logout, [data-action='logout']"
    );

    if (!botonesCerrarSesion.length) return;

    botonesCerrarSesion.forEach((boton) => {
        boton.addEventListener("click", async () => {
            const resultado = await Swal.fire({
                title: "¿Cerrar sesión?",
                text: "Tendrás que volver a iniciar sesión.",
                icon: "question",
                showCancelButton: true,
                confirmButtonText: "Cerrar sesión",
                cancelButtonText: "Cancelar",
                confirmButtonColor: "#820ad1",
                cancelButtonColor: "#6b7280"
            });

            if (!resultado.isConfirmed) return;

            localStorage.removeItem("sesion");
            sessionStorage.removeItem("sesion");
            window.location.replace("inicio-sesion.html");
        });
    });
});