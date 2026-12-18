import os,sqlite3
from contextlib import closing
from fastapi import FastAPI, HTTPException,Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from . import service as s
from .data import ROOT
from .domain import Profile, Meals, Portion, Case, Ratings
from .preferences import learn

app=FastAPI(title='NutriAndes',version='1.0')
origins=['http://127.0.0.1:5173','http://localhost:5173']
app.add_middleware(CORSMiddleware,allow_origins=origins,allow_methods=['GET','POST','PUT','DELETE'],allow_headers=['Content-Type','X-Local'])
DB=os.environ.get('NUTRI_DB',ROOT/'local.sqlite')

@app.exception_handler(RequestValidationError)
async def invalid(request,exc):
    key=str(exc.errors()[0]['loc'][-1])
    msg='Ingrese gramos mayores que cero y hasta 1 000 000.' if key=='gramos' else 'Revise el formato y los valores enviados.'
    return JSONResponse({'detail':msg},422)

@app.post('/api/ideas/aprender')
def preferences(body:Ratings):
    return learn(body.votos)

@app.get('/api/health')
def health():
    return dict(atlas=len(s.foods),nhanes=len(s.nh),modelos=3,estado='Listo')

@app.get('/api/alimentos')
def catalog(q:str=Query('',max_length=120),categoria:str='',page:int=Query(1,ge=1)):
    categories=sorted(set(s.atlas.categoria))
    if categoria and categoria not in categories:
        raise HTTPException(400,'Elija una categoría del Atlas.')
    rows=[f for f in s.foods.values() if (not categoria or categoria==f['categoria']) and s.normalize(q) in s.normalize(f['nombre'])]
    return dict(items=rows[(page-1)*12:page*12],total=len(rows),categorias=categories,page=page)

@app.get('/api/alimentos/{id}')
def detail(id:int):
    return s.food(id)

@app.post('/api/alimentos/{id}/porcion')
def portion(id:int,p:Portion):
    return s.portion(id,p.gramos)

@app.post('/api/alimentos/{id}/alternativas')
def alternatives(id:int,p:Portion):
    return s.compare(id,p.gramos)

@app.post('/api/comidas/total')
def total(body:Meals):
    rows=[s.portion(x.id,x.gramos) for x in body.comidas]
    values=[r['nutrientes']['sodio_mg'] for r in rows]
    known=[v for v in values if v is not None]
    return dict(sodio_mg=sum(known) if known or not rows else None,faltantes=values.count(None),
        items=[dict(alimento=s.food(x.id),gramos=x.gramos,sodio_mg=v) for x,v in zip(body.comidas,values)],fuente=s.source)

@app.get('/api/modelos/metricas')
def metrics():
    return s.meta

@app.get('/api/demo/casos')
def cases():
    return list(s.cases)

@app.post('/api/demo/evaluar')
def demo(case:Case):
    return s.evaluate(case.id)

def local(request):
    # En la versión publicada (NUTRI_PUBLICO=1) el perfil se guarda en el navegador de cada persona,
    # porque el perfil del servidor es único y lo compartirían todos los visitantes.
    if os.environ.get('NUTRI_PUBLICO')=='1':
        raise HTTPException(404,'En la versión publicada el perfil se guarda en el navegador.')
    if request.headers.get('origin') not in [None,*origins,str(request.base_url).rstrip('/')] or request.headers.get('x-local')!='1':
        raise HTTPException(403,'Acceso solo desde la aplicación local.')

@app.get('/api/perfil',response_model=Profile|None,response_model_exclude_none=True)
def load(request:Request):
    local(request)
    if not os.path.exists(DB):
        return None
    with closing(sqlite3.connect(DB)) as db:
        row=db.execute('SELECT contenido FROM perfil WHERE id=1').fetchone()
        return Profile.model_validate_json(row[0]) if row else None

@app.put('/api/perfil',response_model=Profile,response_model_exclude_none=True)
def save(request:Request,body:Profile):
    local(request)
    total(body)
    with closing(sqlite3.connect(DB)) as db,db:
        db.execute('CREATE TABLE IF NOT EXISTS perfil(id INTEGER PRIMARY KEY, contenido TEXT)')
        db.execute('INSERT OR REPLACE INTO perfil VALUES (1,?)',(body.model_dump_json(),))
    return body

@app.delete('/api/perfil')
def delete(request:Request):
    local(request)
    if os.path.exists(DB):
        with closing(sqlite3.connect(DB)) as db,db:
            db.execute('PRAGMA secure_delete=ON')
            db.execute('DELETE FROM perfil')
    return {'borrado':True}

