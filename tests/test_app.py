import numpy as np
import pytest
from fastapi.testclient import TestClient
from backend import main,service as s
from backend.data import bit
from train_models import split,fit_classifier,fit_regressor

client=TestClient(main.app)
def test_data():
    assert (len(bit),len(s.nh),len(s.foods))==(8,4246,130)
    assert client.get('/api/health').json()['modelos']==3
    assert client.get('/api/alimentos?q=AZUCAR').json()['items'][0]['id']==56
    assert client.get('/api/alimentos?categoria=otra').status_code==400
    assert client.get('/api/alimentos/131').status_code==404
    assert len({x['id'] for p in range(1,12) for x in client.get('/api/alimentos',params={'page':p}).json()['items']})==130

def test_quantity():
    assert client.post('/api/alimentos/1/porcion',json={'gramos':40}).json()['nutrientes']['sodio_mg']==412
    assert s.portion(57,20)['nutrientes']['sodio_mg'] is None
    assert s.portion(56,20)['nutrientes']['sodio_mg']==0
    for ids,total in [([57],None),([56],0),([1,57],412)]:
        data=client.post('/api/comidas/total',json={'comidas':[dict(id=i,gramos=40) for i in ids]}).json()
        assert data['sodio_mg']==total and data['faltantes']==ids.count(57)

@pytest.mark.parametrize('g',[0,-1,None,True,'3',1000001])
def test_bad(g):
    assert client.post('/api/alimentos/1/porcion',json={'gramos':g}).status_code==422

def test_clusters():
    assert s.meta['ARI']==1
    for i,f in s.foods.items():
        rows=s.compare(i,50)['alternativas']
        distances=[]
        for row in rows:
            a=row['alimento']
            j=a['id']
            assert a['categoria']==f['categoria'] and s.labels[i-1]==s.labels[j-1]
            assert f['sodio_mg']>a['sodio_mg']
            assert row['diferencia_mg']==pytest.approx((f['sodio_mg']-a['sodio_mg'])/2)
            distances.append(np.linalg.norm(s.z[i-1]-s.z[j-1]))
        assert distances==sorted(distances)
        if f['categoria'] in ('Bebidas','Condimentos','Dulces y postres') or f['sodio_mg'] is None:
            assert not rows
    assert s.compare(6,100)['alternativas'] and not s.compare(4,100)['alternativas']

def test_demo():
    ids=client.get('/api/demo/casos').json()
    assert len(ids)==850
    assert set(client.post('/api/demo/evaluar',json={'id':ids[0]}).json())=={'id','puntuacion','clase','umbral','sodio_mg_dia','fuente'}
    assert client.post('/api/demo/evaluar',json={'id':'D001','edad':70}).status_code==422
    assert client.post('/api/demo/evaluar',json={'id':'D999'}).status_code==404

def test_reproduction():
    tr,te=split()
    assert len(tr)==3396 and not set(tr)&set(te) and np.array_equal(te,s.test)
    assert (len(s.C),len(s.R),len(s.K))==(23,19,7)
    assert not set(s.R)&{'sodio_mg','relacion_k_na','porcentaje_referencia_na','densidad_sodio'}
    x=s.nh.loc[te]
    np.testing.assert_allclose(fit_classifier(tr).predict_proba(x[s.C]),s.clf.predict_proba(x[s.C]))
    np.testing.assert_allclose(fit_regressor(tr).predict(x[s.R]),s.reg.predict(x[s.R]))
    np.testing.assert_array_equal(s.km.predict(s.atlas[s.K]),s.labels)

def test_db(tmp_path,monkeypatch):
    monkeypatch.setattr(main,'DB',tmp_path/'test.sqlite')
    h={'X-Local':'1'}
    url='/api/perfil'
    assert client.get(url,headers=h).json() is None and not main.DB.exists()
    body={'grande':True,'comidas':[{'id':1,'gramos':40}]}
    assert client.put(url,json=body).status_code==403
    assert client.put(url,json=body,headers=h).json()==body
    assert client.get(url,headers=h).json()==body
    client.delete(url,headers=h)
    assert client.get(url,headers=h).json() is None

def test_public_profile_disabled(tmp_path,monkeypatch):
    monkeypatch.setattr(main,'DB',tmp_path/'public.sqlite')
    monkeypatch.setenv('NUTRI_PUBLICO','1')
    h={'X-Local':'1'}
    body={'grande':False,'comidas':[]}
    assert client.get('/api/perfil',headers=h).status_code==404
    assert client.put('/api/perfil',headers=h,json=body).status_code==404
    assert client.delete('/api/perfil',headers=h).status_code==404
    assert not main.DB.exists()

def test_tastes(tmp_path,monkeypatch):
    monkeypatch.setattr(main,'DB',tmp_path/'one.sqlite')
    h={'X-Local':'1'}
    tastes=dict(nombre='Luz',edad=74,preferencias=[1,2],favoritos=[18],evitar=[8])
    profile=dict(grande=False,comidas=[],gustos=tastes)
    assert client.put('/api/perfil',headers=h,json=profile).json()==profile
    assert client.get('/api/perfil',headers=h).json()==profile
    for change in [dict(edad=29),dict(edad=200),dict(evitar=[18]),dict(favoritos=[999]),dict(diagnostico=True)]:
        assert client.put('/api/perfil',headers=h,json=dict(profile,gustos=dict(tastes,**change))).status_code==422
    client.delete('/api/perfil',headers=h)
    assert client.get('/api/perfil',headers=h).json() is None

def test_ranking():
    from backend.preferences import titles,recipes,learn
    assert len(titles)==len(set(titles))==36
    assert all(s.food(i)['sodio_mg'] is not None for r in recipes for i in r['ids'])
    assert not learn(dict.fromkeys(titles[:5],True))['aprendido']
    votes=dict(zip(titles[:4],[True,True,False,False]))
    result=client.post('/api/ideas/aprender',json={'votos':votes}).json()
    assert result==learn(votes) and result['aprendido'] and set(result['orden'])==set(titles)
    assert learn({k:not v for k,v in votes.items()})['orden']!=result['orden']
    assert client.post('/api/ideas/aprender',json={'votos':{'desconocido':True}}).status_code==422
