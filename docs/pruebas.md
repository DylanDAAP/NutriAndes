# Evidencia de verificación

Ejecución en Windows con Python 3.11, Node 22 y Edge en modo automatizado.

* 13 pruebas de pytest en tests/test_app.py. Cubren conteos y paginación, búsqueda sin tildes, cantidades, nulos, rechazo de entradas, alternativas de todas las fichas, orden por distancia, exclusiones, demostración restringida, repetición de predicciones, consentimiento y borrado SQLite en una base temporal, validación de edad y exclusiones.
* Siete pruebas de Playwright en frontend/e2e/site.spec.ts contra el sitio compilado y FastAPI. Comprueban inicio y acceso con teclado, búsqueda y registro sin cuenta, consulta de queso para untar con confirmación y corrección en Ana, diferencia de sodio, GLB y canvas, ocultar personaje, demostración y ciclo de almacenamiento con recarga y borrado. También se comprueban el perfil temporal, favoritos, exclusiones, recetas sin coincidencia, preguntas por texto, medidas caseras y recálculo al pasar de media taza de arroz a una taza.
* En inicio, axe con reglas WCAG A y AA seleccionadas no detectó infracciones a 1280, 640 y 320 px. Se verificó ancho sin desplazamiento horizontal, también con zoom CSS del 200 % a 1280 px. El par principal #104d3a sobre blanco supera 4,5 a 1. Se inspeccionaron visualmente [inicio](inicio.png) y [asistente](ana.png).
* La compilación de Vite advierte del tamaño del módulo 3D de aproximadamente 933 kB antes de compresión. Se descarga al abrir el asistente. El modelo GLB se entrega localmente.

## Comprobaciones manuales pendientes

La automatización no certifica conformidad integral WCAG 2.2 AA. Para aceptación final pruebe con adultos mayores, un teléfono físico, zoom nativo al 200 %, teclado y lector de pantalla. Recorra todas las vistas con Tab y Mayús+Tab, confirme que el foco permanece visible y verifique las regiones de estado y mensajes de error.

Pruebe el micrófono físico en un navegador compatible desde localhost o 127.0.0.1. Rechace primero el permiso y complete una consulta con el teclado. Luego permita la captura y compruebe que puede corregir el texto antes de enviarlo. Revise volumen, velocidad, pronunciación, saludo, labios y detención con las voces del equipo. No se ha validado la inteligibilidad del audio ni el reconocimiento real de voz en dispositivos físicos.
