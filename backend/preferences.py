"""Aprendizaje opcional por perfil. No usa NHANES ni etiquetas clínicas."""
import json
import numpy as np
from sklearn.linear_model import LogisticRegression
from .data import ROOT
from .service import atlas, labels, z, food

recipes=json.loads((ROOT/'frontend'/'src'/'recetas.json').read_text(encoding='utf8'))
titles=[r['title'] for r in recipes]
vocabulary=sorted({i for r in recipes for i in r['ids']})
positions={int(key):i for i,key in enumerate(atlas.id_atlas)}

def features(recipe):
    ids=recipe['ids']
    indices=[positions[key] for key in ids]
    # Presencia de alimentos, grupo y composición media, más textura.
    present=[int(key in ids) for key in vocabulary]
    groups=np.bincount(labels[indices],minlength=8)/len(indices)
    return np.r_[present,groups,z[indices].mean(axis=0)*.25,int(recipe['soft'])]

X=np.stack([features(r) for r in recipes])

def learn(votes):
    indices=[i for i,t in enumerate(titles) if t in votes]
    y=[int(votes[titles[i]]) for i in indices]
    if len(indices)<4 or len(set(y))<2:
        return dict(aprendido=False,orden=[],ejemplos=len(indices))
    model=LogisticRegression(random_state=42,class_weight='balanced',max_iter=500)
    model.fit(X[indices],y)
    score=model.decision_function(X)
    return dict(aprendido=True,orden=[titles[i] for i in np.argsort(-score,kind='stable')],ejemplos=len(indices))
