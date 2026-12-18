# Especificación técnica y trazabilidad

Este ZIP reutiliza los CSV de la ejecución original del Colab del Grupo 2 ESPE.
Los CSV se conservaron sin modificar, incluidos los valores faltantes. El
notebook es la autoridad para el preprocesamiento y la arquitectura entrenada.

## Archivos y procedencia

- NHANES: 4.246 filas, 35 columnas; adultos >=60 años. Datos públicos
  desidentificados de EE. UU.; no son una cohorte ecuatoriana.
  https://wwwn.cdc.gov/nchs/nhanes/
- Atlas fotográfico y tablas de composición de alimentos del Ecuador (2025):
  130 filas originales, 17 columnas; fuente principal. DOI:
  https://doi.org/10.21071/000039
- CSV agrupado: esas mismas 130 filas con etiquetas K-Means y coordenadas PCA.
- Bitácora Académica USFQ 11 (2021), tabla de composición química de alimentos:
  8 filas de referencia independiente; CC BY-NC 4.0.
  https://revistas.usfq.edu.ec/index.php/bitacora
- MSP Ecuador, STEPS 2018: definición operacional del proyecto.
  https://www.salud.gob.ec/wp-content/uploads/2020/10/RESUMEN-EJECUTIVO-ENCUESTA-STEPS-final.pdf
- OMS: referencia poblacional, no prescripción individual.
  https://www.who.int/es/news-room/fact-sheets/detail/sodium-reduction

La columna pagina_pdf conserva la numeración de los PDF originales.
Los datos de composición se expresan por 100 g salvo campos explícitamente
referidos a otra cantidad. No usar el CSV Bitácora como parte del Atlas.

## Predictores del clasificador, en su orden original
edad, sexo, imc, cintura_cm, sodio_mg, potasio_mg, energia_kcal, proteina_g,
carbohidratos_g, grasa_g, saturadas_g, fibra_g, colesterol_mg, numero_alimentos,
frecuencia_sal_mesa, frecuencia_sal_cocina, sal_mesa_ayer, relacion_k_na,
porcentaje_referencia_na, densidad_sodio, densidad_fibra,
porcentaje_energia_saturadas, relacion_cintura_talla.

Objetivo: hipertension_alta (0/1, definición operativa documentada en notebook).
Sexo registrado: 0 masculino, 1 femenino. Los hábitos están recodificados
según el notebook y el cuestionario CDC. No inferir significados de códigos
sin consultar su documentación. Las variables nutricionales del dataset NHANES
son del recordatorio de 24 h; no usar valores por 100 g como sustitutos.
Nunca incluir SEQN, ciclo, presión sistólica, diastólica, antihipertensivos,
n_lecturas o etiqueta como predictoras. No aplicar dos veces las recodificaciones.

Pipeline XGBoost: mediana, XGBClassifier(n_estimators=120, max_depth=3,
learning_rate=.05, subsample=.85, colsample_bytree=.85, eval_metric='logloss',
random_state=42, n_jobs=2), con compute_sample_weight('balanced', y).
División train/test estratificada, test_size=.20, random_state=42;
3.396 entrenamiento y 850 prueba. Umbral 0,425 original ajustado con
predicciones fuera de pliegue del entrenamiento. Evaluación histórica en
metricas/evaluacion_clasificacion_test.csv; el AUC y la especificidad son bajos.

## Regresión
Mismas predictoras excepto sodio_mg, relacion_k_na, porcentaje_referencia_na,
densidad_sodio. Resultado: sodio_mg (mg/día de recordatorio). Se usa la misma
partición por participante. Mediana, StandardScaler, LinearRegression.
No sustituir el total de comidas por la predicción; son magnitudes obtenidas
por procedimientos distintos.

## K-Means
sodio_mg_100g, potasio_mg_100g, fibra_g_100g, saturadas_g_100g,
colesterol_mg_100g, energia_kcal_100g, calcio_mg_100g.
Mediana, log1p, StandardScaler; 8 grupos, n_init=30, random_state=42.
Las etiquetas del CSV agrupado corresponden al ajuste original y no son
niveles ordenados de riesgo. Para comparación usar el mismo espacio transformado;
filtro de misma categoría y cluster y sodio real inferior. Si hay nulos de sodio,
no estimarlo para mostrarlo como valor de fuente. Mantener ID y página Atlas.
La transformación imputada se usa solo en clustering.

## Alcance
Este paquete es académico. No contiene modelos serializados; se reconstruyen
a partir de los CSV, siguiendo el notebook. Los valores de métricas en esta
carpeta son los históricos de la ejecución original. Las versiones de librerías
pueden cambiar detalles; cualquier nueva ejecución debe informar sus métricas.
La aplicación debe distinguir la orientación nutricional basada en datos
de la demostración experimental del clasificador y regresor, que no están
validados para diagnóstico individual ni población ecuatoriana.
