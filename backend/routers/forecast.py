import pandas as pd
from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
import datetime

try:
    from prophet import Prophet
    PROPHET_AVAILABLE = True
except ImportError:
    PROPHET_AVAILABLE = False

router = APIRouter()

class Transaction(BaseModel):
    id: str
    amount: float
    category: str
    date: str

class ForecastRequest(BaseModel):
    transactions: List[Transaction]
    days: int = 30

@router.post("/")
def make_forecast(req: ForecastRequest):
    if not req.transactions:
        return {"forecast": []}
        
    df = pd.DataFrame([t.dict() for t in req.transactions])
    df['ds'] = pd.to_datetime(df['date'])
    df['y'] = df['amount']
    
    # Needs at least a few samples across different dates
    if len(df['ds'].unique()) < 3:
        return {"forecast": []}
        
    daily_spend = df.groupby('ds')['y'].sum().reset_index()
    last_date = daily_spend['ds'].max()
    
    if not PROPHET_AVAILABLE:
        # Provide a simplistic statistical moving average mock if Prophet failed to install
        results = []
        avg_spend = daily_spend['y'].mean()
        for i in range(1, req.days + 1):
            next_date = last_date + datetime.timedelta(days=i)
            results.append({
                'ds': next_date.strftime('%Y-%m-%d'),
                'yhat': avg_spend * (1 + 0.05 * (i % 3)), # Slight noise
                'yhat_lower': avg_spend * 0.8,
                'yhat_upper': avg_spend * 1.2
            })
        return {"forecast": results}
    
    m = Prophet(daily_seasonality=True, yearly_seasonality=False)
    m.fit(daily_spend)
    
    future = m.make_future_dataframe(periods=req.days)
    forecast = m.predict(future)
    
    future_forecast = forecast[forecast['ds'] > last_date]
    
    results = future_forecast[['ds', 'yhat', 'yhat_lower', 'yhat_upper']].tail(req.days)
    results['ds'] = results['ds'].dt.strftime('%Y-%m-%d')
    
    return {"forecast": results.to_dict(orient='records')}
