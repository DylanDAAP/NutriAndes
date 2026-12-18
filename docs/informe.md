# Memoria técnica de NutriAndes

## Datos y decisiones

Los insumos de Datos_NutriAndes.zip se conservaron en data/. El notebook ejecutado en data/referencia y su especificación sustentan train_models.py. Consulte los CSV de data/metricas para las comparaciones y metas originales. La aplicación solo publica frontend/dist. El servicio lee NHANES internamente y la demostración solo acepta identificadores D001 a D850, correspondientes al orden de la prueba reservada.

El [Atlas de Ecuador 2025](https://doi.org/10.21071/000039) aporta 130 filas con 17 columnas. Se cotejan todas las celdas contra el CSV agrupado. El campo porcion_referencia_g proporciona los gramos iniciales. Las diez columnas terminadas en _100g se multiplican por gramos / 100. Se conserva la precisión hasta mostrar los resultados. Cuatro fichas carecen de sodio. Si todos los valores faltan, la suma se marca sin dato. Una suma parcial indica el número de registros incompletos. Se aceptan hasta 500 registros y un millón de gramos por entrada como límites técnicos. No son objetivos nutricionales.

Se conservaron por separado los ocho registros de [Bitácora Académica USFQ 11, 2021](https://revistas.usfq.edu.ec/index.php/bitacora), CC BY-NC 4.0. Respetar las licencias de los datos originales antes de redistribuir. El paisaje, logotipo y personaje GLB son diseños originales del proyecto. Iconos de Lucide con su licencia incluida en el paquete npm.

## Ejecución

El experimento usa 4.246 filas procesadas de [NHANES](https://wwwn.cdc.gov/nchs/nhanes/), adultos de 60 años o más de EE. UU., 2015–2016 y 2017–marzo 2020 prepandemia. La prueba independiente estratificada contiene 850 filas. La otra partición tiene 3.396. Las columnas ordenadas, parámetros, hash de datos, versiones verificadas y resultados de los cinco pliegues están en [resultados.json](../modelos/resultados.json). Semilla 42. Sin doble recodificación.

* XGBoost usa las 23 predictoras procesadas, mediana y pesos balanceados recalculados en cada entrenamiento. Validación estratificada con mezcla y F1 a 0,5. Para la prueba se conserva 0,425, seleccionado originalmente con predicciones fuera de pliegue. Los resultados no se usaron para escoger otro umbral.
* LinearRegression usa 19 predictoras tras excluir sodio y tres derivados, las mismas filas por partición, mediana, escalado, KFold con mezcla y MAE por pliegue. En evaluación y demostración las estimaciones se acotan inferiormente a cero como en el notebook. El objetivo es el recordatorio de 24 horas.
* K-Means usa siete variables, mediana, log1p, estandarización, ocho grupos y 30 inicializaciones. Se limita el paralelismo al agrupar. Se comparan particiones mediante el índice de Rand ajustado, que dio 1 en esta ejecución. Se usan exclusivamente las etiquetas y el espacio del ajuste local. No se mezclan etiquetas ni se utiliza PCA como distancia. Se ordenan por distancia euclídea las opciones de la misma categoría y grupo con sodio observado estrictamente inferior. Se excluyen bebidas, dulces y postres y condimentos.

| Indicador | Histórico | Local Windows |
|---|---:|---:|
| F1 | 0,7412 | 0,7453 |
| Recall | 0,7882 | 0,7951 |
| AUC | 0,5841 | 0,5836 |
| Especificidad | 0,2883 | 0,2883 |
| MAE mg/día | 616,58 | 616,58 |
| RMSE mg/día | 869,47 | 869,47 |
| R² | 0,6692 | 0,6692 |
| Silueta | 0,2530 | 0,2530 |

Las metas F1 ≥ 0,75, recall ≥ 0,80 y silueta ≥ 0,40 no se cumplieron. El clasificador presenta poca discriminación y baja especificidad. El histórico de la base mayoritaria incluso tiene F1 de 0,8079 y especificidad cero. Durante la reconstrucción, limitar globalmente los hilos produjo F1 0,7363. Se retiró ese límite del clasificador para respetar n_jobs=2 y repetir las predicciones del ajuste local. La diferencia residual con el Colab puede depender del entorno y precisión de serialización. No se estableció una causa única. No hay calibración ni validación clínica o externa local. Incorporar entradas personales requeriría otro estudio.

## Aplicación

React y TypeScript separan navegación y estado, vistas, cliente HTTP, diálogo y representación 3D. FastAPI expone los nueve recursos solicitados más GET, PUT y DELETE de /api/perfil. Los métodos de perfil usan la cabecera X-Local con valor 1. Pydantic rechaza campos extra. SQLite se crea solo al guardar. El catálogo y las comparaciones se calculan en el servidor. La voz utiliza solicitudes discretas tras cada confirmación, por lo que no se requiere WebSocket.

Ana es una interfaz guiada de búsqueda, comparación y [sugerencias por gustos y disponibilidad](medidas.md). El GLB se carga bajo demanda. React Three Fiber anima torso, ojos, cejas, cabeza, boca y brazo. La apertura de labios sigue los eventos de inicio, palabra y fin de Speech Synthesis con movimiento periódico entre eventos. Es una aproximación, sin análisis de fonemas. Las voces y los eventos dependen del navegador. Se prefiere una voz española local. Algunas implementaciones usan servicios en línea o bloquean el saludo hasta que se pulsa Repetir. Web Speech puede enviar audio al proveedor del navegador con permiso. El servidor no recibe audio. La interfaz sigue disponible sin voz o WebGL. Reducir movimiento detiene la animación expresiva.
