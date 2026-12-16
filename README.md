# Sistema Bancario Web — Nu (Académico)

Prototipo académico de banca web para consultar cuentas, hacer operaciones y revisar movimientos. No es un servicio bancario real: usar únicamente información ficticia y nunca contraseñas reales.

## Equipo

- **Julián — líder técnico:** identidad visual, TailwindCSS, Dashboard, Perfil e integración.
- **Felipe — autenticación y API:** JSON Server, registro, inicio de sesión, sesiones y protección de páginas.
- **José — cuentas:** listado, apertura, detalle y bloqueo de cuentas.
- **Carlos — operaciones e historial:** depósitos, retiros, transferencias, comprobantes y consulta del historial.

## Tecnologías

- HTML, CSS y JavaScript con módulos ES.
- TailwindCSS y su CLI: versión `4.3.5`.
- JSON Server: versión `1.0.0-beta.15`.
- SweetAlert2 para confirmaciones y mensajes; Chart.js para la gráfica del historial.
- API de demostración alojada en Railway.

Las versiones de TailwindCSS y JSON Server están fijadas en `package.json`; `package-lock.json` registra el árbol de dependencias resuelto.

## Requisitos

- Node.js y npm.
- Un servidor HTTP estático para abrir el frontend. Por ejemplo, la extensión Live Server de VS Code.

## Ejecución


### Abrir el frontend

Abrir `index.html` con un servidor estático, como Live Server. El frontend actualmente envía sus peticiones a la API de Railway.


El CSS generado se escribe en `src/output.css`. La hoja de entrada es `src/input.css`.

## Estructura del proyecto

```text
.
├── index.html             # Página de inicio
├── pages/                 # Login, registro, Dashboard, cuentas,
│                          # operaciones, historial y perfil
├── js/                    # Autenticación y lógica de cada módulo
├── css/                   # Estilos propios de las páginas
├── src/
│   ├── input.css          # Entrada de TailwindCSS
│   └── output.css         # CSS compilado que cargan las páginas
├── db.json                # Datos para JSON Server local
├── package.json           # Scripts y versiones directas
└── package-lock.json      # Versiones resueltas de dependencias
```

## Datos y API

La aplicación utiliza actualmente estas colecciones de JSON Server:

- **`cuentas`**: registros de usuarios; cada usuario puede tener `cuentasBancarias`, `intentosFallidos` y `bloqueada`.
- **`cuentasBancarias`**: cuentas anidadas en cada usuario, con número, tipo, saldo, estado y movimientos.
- **`movimientos`**: registros de transferencias con emisor, receptor, monto, concepto y fecha.

Los depósitos, retiros y transferencias también se guardan en los movimientos de las cuentas. El formato concreto de los registros está en `db.json`.

### Cambiar de backend

La URL de Railway aún está escrita directamente en varios archivos JavaScript. Por tanto, en el estado actual no basta con cambiar una sola línea para seleccionar otro backend. Centralizar la URL en `config.js` y las peticiones en `api.js` sigue pendiente; hasta entonces, iniciar el servidor local no redirige las peticiones del frontend a `localhost:3000`.

## Funcionalidades implementadas

- Registro con validación de mayoría de edad y duplicados; login con bloqueo tras tres contraseñas incorrectas consecutivas, recuperación de contraseña simulada, sesión, cierre y protección de páginas privadas.
- Navegación con menú lateral en escritorio y menú desplegable en dispositivos móviles.
- Dashboard con saldo consolidado, cuentas y últimos movimientos.
- Apertura, detalle, bloqueo y desbloqueo de cuentas.
- Depósitos, retiros y transferencias entre cuentas propias o a terceros, con validación y comprobante.
- Vista académica de pago de servicios con opción PSE; no procesa transacciones ni envía datos.
- Historial con filtros, paginación y gráfica.
- Edición del perfil y cambio de contraseña con validación de la contraseña actual.

## Pruebas y datos de demostración

No hay una suite de pruebas automatizadas configurada. Probar manualmente, con datos ficticios, al menos:

1. Registro de una persona adulta y rechazo de una persona menor de 18 años.
2. Intento de registro con correo o documento ya existente.
3. Inicio de sesión con dos contraseñas incorrectas y comprobación del contador e intentos restantes guardados en JSON Server.
4. Tercer error de contraseña, rechazo de intentos mientras la cuenta está bloqueada y acceso a la recuperación.
5. Inicio de sesión válido antes del tercer error; confirmar que el contador se reinicia.
6. Recuperación académica de contraseña con el código ficticio `4444`; confirmar que se actualiza la contraseña, el contador vuelve a cero y la cuenta se desbloquea.
7. Apertura y bloqueo de una cuenta bancaria; confirmar que una cuenta bloqueada no pueda operar.
8. Depósito, retiro válido, retiro con saldo insuficiente y transferencias válidas e inválidas.
9. Filtros combinados y paginación del historial.
10. Edición del perfil y cambio de contraseña con contraseña actual correcta e incorrecta.

La recuperación de contraseña es únicamente una demostración: el código `4444` está definido en el frontend y no se envía por correo. No debe usarse con cuentas ni contraseñas reales.

El bloqueo y el contador se guardan en la API de JSON Server, pero la aplicación no cuenta con un backend de autenticación seguro. Esta simulación no protege contra cambios directos en la API, concurrencia ni manipulación del cliente; la validación de credenciales, el registro de intentos y el desbloqueo deben implementarse en un backend real.

## Identidad visual

- Marca de referencia: Nu (uso académico).
- Color principal: `#820ad1`; fondos claros: `#F7F5FA`; texto principal: `#1A1423`.
- Tipografías usadas en páginas de marca: DM Sans y Space Grotesk.
- TailwindCSS se compila desde `src/input.css` hacia `src/output.css`; los estilos específicos están en `css/`.
- El botón del historial etiquetado “CSV” actualmente genera un "CSV"`.
