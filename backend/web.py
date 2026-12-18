"""Servidor local de la aplicación compilada."""
from fastapi.staticfiles import StaticFiles
from .main import app,origins
from .data import ROOT

app.mount('/',StaticFiles(directory=ROOT/'frontend'/'dist',html=True),name='sitio')
