import joblib
import pandas as pd
from pathlib import Path
from typing import Literal
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field, model_validator

BASE_DIR = Path(__file__).parent
model = joblib.load(BASE_DIR / 'Property_Price_Model.pkl')

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

YesNo = Literal['Yes', 'No']


# Input Pydantic Model
class PropertyData(BaseModel):
    city             : Literal['Bengaluru', 'Chennai', 'Hyderabad', 'Kolkata', 'Mumbai', 'New Delhi', 'Pune']
    locality         : str
    property_type    : Literal['Apartment', 'Builder Floor', 'Bungalow', 'Duplex', 'Flat', 'Independent House', 'Penthouse', 'Row House', 'Studio Apartment', 'Villa']
    area_sqft        : float = Field(..., gt=0)
    carpet_area_sqft : float = Field(..., gt=0)
    bedrooms         : int = Field(..., ge=0)
    bathrooms        : int = Field(..., ge=0)
    property_age     : Literal['New', '0-1 Years', '1-3 Years', '3-5 Years', '5-10 Years', '10+ Years']
    parking          : Literal['Basement', 'Covered', 'Open']
    furnishing       : Literal['Fully Furnished', 'Semi-Furnished', 'Unfurnished']
    balconies        : int = Field(..., ge=0)
    floor_number     : int = Field(..., ge=0)
    total_floors     : int = Field(..., gt=0)
    lift             : YesNo
    power_backup     : YesNo
    gym              : YesNo
    swimming_pool    : YesNo
    clubhouse        : YesNo
    security         : YesNo
    garden           : YesNo
    gated_community  : YesNo

    @model_validator(mode='after')
    def check_values(self):
        if self.carpet_area_sqft > self.area_sqft:
            raise ValueError('carpet_area_sqft cannot be more than area_sqft')
        if self.floor_number > self.total_floors:
            raise ValueError('floor_number cannot be more than total_floors')
        return self


# Describe what we send back
class PredictionResponse(BaseModel):
    predicted_price_inr   : float
    predicted_price_crore : float


@app.get('/')
def home():
    return FileResponse(BASE_DIR / 'index.html')


@app.get('/style.css')
def style():
    return FileResponse(BASE_DIR / 'style.css')


@app.get('/script.js')
def script():
    return FileResponse(BASE_DIR / 'script.js')


@app.post('/predict')
def predict(data: PropertyData):

    input_row = pd.DataFrame([{
        'City'              : data.city,
        'Locality'          : data.locality,
        'Property_Type'     : data.property_type,
        'Area_sqft'         : data.area_sqft,
        'Carpet_Area_sqft'  : data.carpet_area_sqft,
        'Bedrooms'          : data.bedrooms,
        'Bathrooms'         : data.bathrooms,
        'Property_Age'      : data.property_age,
        'Parking'           : data.parking,
        'Furnishing'        : data.furnishing,
        'Balconies'         : data.balconies,
        'Floor_Number'      : data.floor_number,
        'Total_Floors'      : data.total_floors,
        'Lift'              : data.lift,
        'Power_Backup'      : data.power_backup,
        'Gym'               : data.gym,
        'Swimming_Pool'     : data.swimming_pool,
        'Clubhouse'         : data.clubhouse,
        'Security'          : data.security,
        'Garden'            : data.garden,
        'Gated_Community'   : data.gated_community,
    }])

    prediction = float(model.predict(input_row)[0])
    return PredictionResponse(
        predicted_price_inr=round(prediction, 2),
        predicted_price_crore=round(prediction / 1e7, 2),
    )
