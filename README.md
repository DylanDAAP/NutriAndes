# NutriAndes · Grupo 2 ESPE

Orientación alimentaria para personas de 60 años en adelante. El catálogo explica las cantidades de sodio por porción y compara alimentos tradicionales de Ecuador. Prototipo académico sin diagnóstico ni prescripción.

![Inicio](docs/inicio.png)

## Instalación

Descomprima el proyecto y abra una terminal en la carpeta que contiene este archivo. Use Python 3.11 de 64 bits y Node.js 22 con npm. Se verificaron Python 3.11.9 y Node 22.20. La primera instalación necesita Internet. Los datos ya están en data/. Ejecute solo el código y artefactos de su instalación de confianza. Reconstruya localmente antes de iniciar.

### Windows PowerShell

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe train_models.py
Set-Location frontend
npm.cmd ci
npm.cmd run build
Set-Location ..
.\.venv\Scripts\python.exe -m uvicorn backend.web:app --host 127.0.0.1 --port 8000
```

Si no tiene py, use python en la primera línea tras comprobar su versión.

### Linux o macOS

```bash
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python train_models.py
cd frontend
npm ci
npm run build
cd ..
python -m uvicorn backend.web:app --host 127.0.0.1 --port 8000
```

Si falta OpenMP en macOS, instale libomp con Homebrew. En Debian o Ubuntu puede necesitar python3.11-venv y libgomp1.

Abra [NutriAndes](http://127.0.0.1:8000) o la [API interactiva](http://127.0.0.1:8000/docs). Para detener use Ctrl+C. En usos posteriores basta con el último comando en el mismo entorno. Para desarrollo cambie backend.web por backend.main y ejecute npm run dev en otra terminal dentro de frontend. Abra http://127.0.0.1:5173. Vite redirige /api al puerto 8000. No sirva la raíz del proyecto por HTTP.

## Perfil e ideas de comida

En la instalación ya preparada de Windows, abra Iniciar-NutriAndes.cmd y entre en http://127.0.0.1:8010. Si ya está abierto, actualice la página. Para una instalación nueva use las instrucciones anteriores.

En Mi perfil puede indicar apodo, edad, favoritos y alimentos que prefiere evitar. Todos son opcionales. En ¿Qué puedo comer? elija el momento del día, sus preferencias y los ingredientes. Confirme la lista y pulse en los ingredientes de la sugerencia para cambiar las cantidades antes de anotar lo que comió. Ana también reconoce frases sencillas como «Tengo arroz y pollo, ¿qué puedo almorzar?». Consulte las [medidas y límites de las sugerencias](docs/medidas.md).

![Ejemplo de sugerencia](docs/ideas.png)

## Recorrido

1. Busque «azucar» para probar las tildes. Azúcar registra cero y panela carece de dato. En huevos revueltos, 40 g corresponden a 412 mg según el Atlas.
2. Compare 100 g de queso para untar. La diferencia con queso cheddar es de 360 mg. Abra una ficha para registrar la porción.
3. En Mis comidas puede activar el guardado de la lista y el tamaño de texto. El perfil SQLite es único y compartido en esta instalación, sin autenticación ni cifrado. Use solo en una computadora de confianza, sin exponer el puerto a la red. Borrar mis datos elimina la fila y desactiva el guardado. No hay registro automático de días.
4. En Consultar con Ana, escriba un alimento o pulse Hablar y autorice el micrófono. Confirme nombre, ficha y gramos. Puede corregir, ajustar la voz, repetir, detener u ocultar la figura. Elija la ficha del resultado para agregar una porción. La sección Cómo funciona, en Información del proyecto para estudiantes, da acceso a la demostración con muestras anónimas.
5. Consulte [arquitectura y resultados](docs/informe.md) y [pautas de prueba](docs/pruebas.md).

## Publicación en la nube

Para publicar en Render consulte [docs/despliegue-render.md](docs/despliegue-render.md). En esa versión el perfil se guarda en el navegador de cada visitante.

## Reconstrucción y pruebas

Ejecute train_models.py desde la raíz con el Python del entorno para regenerar modelos/local.joblib y modelos/resultados.json. Reinicie el servidor. No cargue joblib recibido de terceros. El control SHA-256 comprueba los CSV, no autentica archivos ejecutables.

Con el entorno activado, ejecute python -m pytest -q desde la raíz. En Windows también sirve .\.venv\Scripts\python.exe -m pytest -q. En frontend ejecute npm run build y npm test. Playwright abre un servidor temporal en el puerto 8027 y usa Edge en Windows. En otros sistemas instale Chromium con npx playwright install chromium antes de npm test. Los comandos npm pueden escribirse npm.cmd en PowerShell. Las variables opcionales de .env.example se exportan en la terminal y no requieren secretos.

Blender no se necesita para usar la aplicación. Para editar la figura cambie modelos/personaje.py y ejecute blender -b -P modelos/personaje.py desde la raíz con Blender 5.3. Se regenera frontend/public/ana.glb. Conserve los nombres de los nodos que anima Avatar.tsx y vuelva a compilar.

## Escena editable de Ana

Abra [Ana-NutriAndes.blend](modelos/Ana-NutriAndes.blend) en Blender 5.3. Pulse la barra espaciadora para ver el saludo sin audio de 120 fotogramas a 24 fps. F12 renderiza la escena. Puede editar las piezas de la colección Ana y las curvas de movimiento. Para reconstruir la escena use blender -b -P modelos/escena.py. El archivo de la web es independiente y la voz se controla en tiempo real desde el navegador.
