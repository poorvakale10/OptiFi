from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from routers import auth, fraud, forecast, invest, stock_chat

load_dotenv()
load_dotenv("../frontend/.env.local")

app = FastAPI(title="OptiFi Backend & ML Services")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth")
app.include_router(fraud.router, prefix="/api/fraud")
app.include_router(forecast.router, prefix="/api/forecast")
app.include_router(invest.router, prefix="/api/invest")
app.include_router(stock_chat.router, prefix="/api/stock-chat")

@app.get("/")
def health_check():
    return {"status": "ok", "service": "OptiFi Backend & ML Services"}
