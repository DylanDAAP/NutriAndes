import joblib, json, unicodedata
import numpy as np
from fastapi import HTTPException
from .data import atlas, grouped, nh, OUT, fingerprint, versions

meta=json.loads((OUT/'resultados.json').read_text())
if fingerprint()!=meta['sha256'] or versions()!=meta['versiones']:
    raise RuntimeError("Reconstruya los modelos con train_models.py")
clf,reg,km,test=joblib.load(OUT/'local.joblib')
C,R,K=meta['columnas']
z=km[:-1].transform(atlas[K])
labels=km[-1].labels_
cases={f'D{i:03}':int(j) for i,j in enumerate(test,1)}
source='Atlas Ecuador 2025'
nutrients=[x for x in atlas if x.endswith('_100g')]
foods={}
for i,row in enumerate(atlas.astype(object).where(atlas.notna(),None).to_dict('records')):
    foods[row['id_atlas']]=dict(id=row['id_atlas'],nombre=row['alimento'].capitalize(),
        categoria=row['categoria'],pagina=row['pagina_pdf'],referencia_g=row['porcion_referencia_g'],
        fuente=source,sodio_mg=row['sodio_mg_100g'],base_g=100,
        nutrientes={k[:-5]:row[k] for k in nutrients})

def normalize(s):
    return ''.join(c for c in unicodedata.normalize('NFD',s.casefold().strip()) if not unicodedata.combining(c))

def food(id):
    if id not in foods:
        raise HTTPException(404,'No se encontró ese alimento en el Atlas.')
    return foods[id]

def portion(id,g):
    f=food(id)
    return dict(id=id,gramos=g,fuente=source,pagina=f['pagina'],
        nutrientes={k:None if v is None else v*g/100 for k,v in f['nutrientes'].items()})

def compare(id,g):
    f=food(id)
    i=atlas.index[atlas.id_atlas==id][0]
    result=dict(original=portion(id,g),alternativas=[],motivo='')
    if f['sodio_mg'] is None:
        result['motivo']='Falta el dato de sodio para comparar.'
    elif f['categoria'] in ['Bebidas','Condimentos','Dulces y postres']:
        result['motivo']='No hacemos cambios para este tipo de alimento.'
    else:
        for j in np.argsort(np.linalg.norm(z-z[i],axis=1),kind='stable'):
            other=food(int(atlas.id_atlas.iloc[j]))
            s=other['sodio_mg']
            if labels[j]==labels[i] and other['categoria']==f['categoria'] and s is not None and s<f['sodio_mg']:
                result['alternativas'].append(dict(alimento=other,sodio_mg=s*g/100,diferencia_mg=(f['sodio_mg']-s)*g/100))
        result['motivo']='Estas opciones se parecen a su alimento y tienen menos sodio para el mismo peso.' if result['alternativas'] else 'No encontré un alimento parecido con menos sodio.'
    return result

def evaluate(id):
    if id not in cases:
        raise HTTPException(404,'La muestra no existe.')
    x=nh.loc[[cases[id]]]
    score=float(clf.predict_proba(x[C])[0,1])
    return dict(id=id,puntuacion=score,umbral=meta['umbral'],clase=int(score>=meta['umbral']),
        sodio_mg_dia=max(0.,float(reg.predict(x[R])[0])),fuente='NHANES EE. UU. · prueba')
