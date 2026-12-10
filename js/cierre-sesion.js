document.addEventListener("DOMContentLoaded", () => {
    const botonCerrarSesion = document.getElementById("logout");

    if (!botonCerrarSesion) return;

    botonCerrarSesion.addEventListener("click", async () => {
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