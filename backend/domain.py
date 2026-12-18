from pydantic import BaseModel, ConfigDict, Field, PositiveInt
from typing import Annotated

class Input(BaseModel):
    model_config=ConfigDict(extra='forbid',strict=True,allow_inf_nan=False)

class Portion(Input):
    gramos: float=Field(gt=0,le=1000000)

class Entry(Portion):
    id: PositiveInt

class Meals(Input):
    comidas: list[Entry]=Field(max_length=500)

from pydantic import model_validator

class Ratings(Input):
    votos: dict[str,bool] = Field(max_length=36)

    @model_validator(mode="after")
    def known_recipe(self):
        from .preferences import titles
        if not set(self.votos)<=set(titles):
            raise ValueError("Elija un plato de la lista.")
        return self

class Tastes(Input):
    opiniones: Ratings | None = None
    nombre: str = Field(max_length=35, pattern=r"^[^\r\n]*$")
    edad: int | None = Field(default=None, ge=60, le=125)
    preferencias: list[Annotated[int,Field(ge=0,le=4)]] = Field(max_length=5)
    favoritos: list[PositiveInt] = Field(max_length=17)
    evitar: list[PositiveInt] = Field(max_length=17)

    @model_validator(mode='after')
    def check_foods(self):
        choices={2,4,8,18,19,20,21,22,25,27,28,30,32,33,39,42,44}
        if not set(self.favoritos+self.evitar)<=choices or set(self.favoritos)&set(self.evitar):
            raise ValueError('Revise los alimentos elegidos.')
        return self

class Profile(Meals):
    gustos: Tastes | None = None
    grande: bool

class Case(Input):
    id: str=Field(pattern=r'^D[0-9]{3}$')
