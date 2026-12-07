(() => {
    function obtenerSesion() {
        try {
            const sesionLocal = localStorage.getItem("sesion");
            if (sesionLocal) return JSON.parse(sesionLocal);

            const sesionTemporal = sessionStorage.getItem("sesion");
            return sesionTemporal ? JSON.parse(sesionTemporal) : null;
        } catch {
            return null;
        }
    }

    function cerrarSesion() {
        localStorage.removeItem("sesion");
        sessionStorage.removeItem("sesion");
        window.location.replace("inicio-sesion.html");
    }

    const sesion = obtenerSesion();

    if (!sesion || !sesion.email) {
        localStorage.removeItem("sesion");
        sessionStorage.removeItem("sesion");
        window.location.replace("inicio-sesion.html");
        return;
    }

    window.sesionActual = sesion;
    window.obtenerSesion = obtenerSesion;
    window.cerrarSesion = cerrarSesion;
})();
