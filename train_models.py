import json, joblib, numpy as np, pandas as pd
from sklearn import metrics as m
from sklearn.model_selection import StratifiedKFold, KFold, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, FunctionTransformer
from sklearn.cluster import KMeans
from sklearn.linear_model import LinearRegression
from sklearn.utils.class_weight import compute_sample_weight
from xgboost import XGBClassifier
from threadpoolctl import threadpool_limits
from backend.data import nh, atlas, grouped, ROOT, OUT, versions, fingerprint

C = """edad sexo imc cintura_cm sodio_mg potasio_mg energia_kcal proteina_g
carbohidratos_g grasa_g saturadas_g fibra_g colesterol_mg numero_alimentos
frecuencia_sal_mesa frecuencia_sal_cocina sal_mesa_ayer relacion_k_na
porcentaje_referencia_na densidad_sodio densidad_fibra
porcentaje_energia_saturadas relacion_cintura_talla""".split()
R = [k for k in C if k not in ('sodio_mg','relacion_k_na','porcentaje_referencia_na','densidad_sodio')]
K = [k+'_100g' for k in 'sodio_mg potasio_mg fibra_g saturadas_g colesterol_mg energia_kcal calcio_mg'.split()]
PARAM = dict(n_estimators=120,max_depth=3,learning_rate=.05,subsample=.85,colsample_bytree=.85,eval_metric='logloss',random_state=42,n_jobs=2)
T = .425
y=nh.hipertension_alta
target=nh.sodio_mg
def split():
    return train_test_split(nh.index.to_numpy(),test_size=.2,random_state=42,stratify=y)

def fit_classifier(i):
    return make_pipeline(SimpleImputer(strategy='median'),XGBClassifier(**PARAM)).fit(
        nh.loc[i,C], y.loc[i], xgbclassifier__sample_weight=compute_sample_weight('balanced',y.loc[i]))

def fit_regressor(i):
    return make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),LinearRegression()).fit(nh.loc[i,R],target.loc[i])

def historical():
    def csv(name):
        return pd.read_csv(ROOT/'data'/'metricas'/('evaluacion_'+name+'.csv'),index_col=0)
    result=csv('clasificacion_test').loc['XGBoost',['F1','Recall','AUC','Especificidad']].to_dict()
    result.update(csv('regresion_test').iloc[0].to_dict())
    result['Silueta']=csv('kmeans').loc[8,'silueta']
    return result


def train():
    v=versions()
    train,test=split()
    folds=[]
    for a,b in StratifiedKFold(5,shuffle=True,random_state=42).split(train,y.loc[train]):
        p=fit_classifier(train[a]).predict_proba(nh.loc[train[b],C])[:,1]
        folds.append({'F1 a 0.5':m.f1_score(y.loc[train[b]],p>=.5)})
    for row,(a,b) in zip(folds,KFold(5,shuffle=True,random_state=42).split(train)):
        row['MAE']=m.mean_absolute_error(target.loc[train[b]],fit_regressor(train[a]).predict(nh.loc[train[b],R]))
    clf,reg=fit_classifier(train),fit_regressor(train)
    truth=y.loc[test]
    p=clf.predict_proba(nh.loc[test,C])[:,1]
    pred=p>=T
    real=target.loc[test]
    est=np.maximum(0,reg.predict(nh.loc[test,R]))
    km=make_pipeline(SimpleImputer(strategy='median'),FunctionTransformer(np.log1p),StandardScaler(),KMeans(n_clusters=8,n_init=30,random_state=42))
    with threadpool_limits(limits=1):
        labels=km.fit_predict(atlas[K])
    z=km[:-1].transform(atlas[K])
    ari=m.adjusted_rand_score(grouped.cluster,labels)
    current={'F1':m.f1_score(truth,pred),'Recall':m.recall_score(truth,pred),'AUC':m.roc_auc_score(truth,p),
        'Especificidad':m.recall_score(truth,pred,pos_label=0),'MAE (mg)':m.mean_absolute_error(real,est),
        'RMSE (mg)':m.root_mean_squared_error(real,est),'R2':m.r2_score(real,est),'Silueta':m.silhouette_score(z,labels)}
    meta=dict(historicas=historical(),locales=current,pliegues=folds,ARI=ari,versiones=v,sha256=fingerprint(),
        columnas=[C,R,K],umbral=T,parametros=PARAM,semilla=42,entrenamiento=len(train),prueba=len(test))
    OUT.mkdir(exist_ok=True)
    joblib.dump((clf,reg,km,test),OUT/'local.joblib')
    (OUT/'resultados.json').write_text(json.dumps(meta,indent=2,allow_nan=False))
    print(current,ari)

if __name__=='__main__':
    train()

