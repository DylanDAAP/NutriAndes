from pathlib import Path
import pandas as pd
import hashlib
from importlib.metadata import version

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT/'data'/'datos'
OUT = ROOT/'modelos'
def read(name):
    return pd.read_csv(DATA/(name+'.csv'))

atlas = read('alimentos_atlas_2025')
nh = read('nhanes_adultos_60_mas_procesado')
bit = read('alimentos_bitacora_muestra')
grouped = read('alimentos_agrupados')
pd.testing.assert_frame_equal(atlas, grouped[atlas.columns])
if (atlas.shape, nh.shape, len(bit)) != ((130,17),(4246,35),8) or not atlas.id_atlas.is_unique:
    raise ValueError("Datos de origen inesperados")

def versions():
    result = {}
    for line in (ROOT/'requirements.txt').read_text().splitlines():
        name, expected = line.split('==')
        if version(name)!=expected:
            raise RuntimeError('Instale '+line)
        result[name]=expected
    return result

def fingerprint():
    return hashlib.sha256(b''.join(p.read_bytes() for p in sorted(DATA.glob('*.csv')))).hexdigest()
