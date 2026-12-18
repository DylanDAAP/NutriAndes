# Publicar NutriAndes en Render

La carpeta incluye `Dockerfile`, `.dockerignore` y `render.yaml`. Render construye la imagen, compila la interfaz, entrena los modelos con `train_models.py` e inicia el servidor. No se publica ningún archivo `.joblib`.

## Diferencias con la versión local

- Con `NUTRI_PUBLICO=1` el servidor desactiva `/api/perfil` (responde 404). El perfil del servidor es único y lo compartirían todos los visitantes.
- La interfaz se compila con `VITE_PERFIL_NAVEGADOR=1`: «Guardar en este equipo» guarda el perfil, las comidas y el tamaño de texto en el navegador de cada persona (`localStorage`). «Borrar mis datos» lo elimina.
- Las métricas «Local» que muestra la demostración son las del entrenamiento en Linux durante la construcción. Pueden diferir ligeramente de las obtenidas en Windows.

En el equipo local nada cambia: sin esas variables, el perfil sigue guardándose en SQLite.

## Pasos

1. Cree un repositorio en GitHub y suba el contenido de esta carpeta. `.gitignore` ya excluye `.venv`, `node_modules`, `dist`, modelos `.joblib`, bases SQLite y archivos ZIP. Revise si desea incluir el informe `.docx` y el notebook.
2. En [Render](https://render.com), elija **New → Blueprint** y seleccione el repositorio. Render leerá `render.yaml` y creará el servicio `nutriandes` (plan gratuito, Docker).
   - Alternativa: **New → Web Service**, repositorio, *Runtime: Docker*, *Health Check Path: `/api/health`* y la variable `NUTRI_PUBLICO=1`.
3. Espere la construcción (varios minutos la primera vez). La dirección será parecida a `https://nutriandes.onrender.com`.
4. Compruebe `https://<su-servicio>.onrender.com/api/health`: debe responder `{"atlas":130,"nhanes":4246,"modelos":3,"estado":"Listo"}`.

## Prueba local de la imagen (opcional)

Con Docker Desktop iniciado:

```powershell
docker build -t nutriandes .
docker run --rm -p 10000:10000 nutriandes
```

Abra http://127.0.0.1:10000.

## Avisos

- En el plan gratuito el servicio se suspende tras un periodo sin visitas; la primera visita posterior tarda alrededor de un minuto.
- Datos de terceros: NHANES es de dominio público; Bitácora USFQ tiene licencia CC BY-NC 4.0 (uso no comercial con atribución); el Atlas del Ecuador debe citarse. La aplicación es un prototipo académico y no ofrece diagnóstico ni prescripción.
