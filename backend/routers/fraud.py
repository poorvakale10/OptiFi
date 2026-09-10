import pandas as pd
import numpy as np
import pickle
import os
from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Optional
from sklearn.ensemble import IsolationForest

router = APIRouter()

MODEL_PATH = "fraud_model.pkl"

class Transaction(BaseModel):
    id: str = "1"
    step: int = 1
    amount: float
    oldbalanceOrg: float = 0.0
    newbalanceOrig: float = 0.0
    oldbalanceDest: float = 0.0
    newbalanceDest: float = 0.0
    type: str = "TRANSFER"  # e.g., 'TRANSFER', 'CASH_OUT'
    # Optional fields for frontend compatibility
    merchant: Optional[str] = "Unknown"
    category: Optional[str] = "Other"
    date: Optional[str] = None

class FraudRequest(BaseModel):
    transactions: List[Transaction]

def explain(txn: pd.Series) -> str:
    reasons = []

    if txn.get('amount', 0) > 500000:
        reasons.append("Unusually high amount")

    if txn.get('balanceDiffOrig', 0) > 300000:
        reasons.append("Sudden balance drop")

    if txn.get('type_TRANSFER', 0) == 1:
        reasons.append("Transfer transaction (higher risk)")

    if not reasons:
        reasons.append("No obvious red flags")

    return ", ".join(reasons)

def get_or_train_model():
    if os.path.exists(MODEL_PATH):
        try:
            return pickle.load(open(MODEL_PATH, "rb"))
        except Exception as e:
            print(f"Error loading model: {e}")
            pass
    
    # Train a baseline model if no pre-trained model exists
    model = IsolationForest(
        n_estimators=100,
        contamination=0.1,
        random_state=42
    )
    # Generate some dummy data representing normal + anomaly behaviour
    np.random.seed(42)
    dummy_data = pd.DataFrame({
        'step': np.random.randint(1, 10, 100),
        'amount': np.random.uniform(10, 10000, 100),
        'oldbalanceOrg': np.random.uniform(100, 20000, 100),
        'newbalanceOrig': np.random.uniform(0, 10000, 100),
        'oldbalanceDest': np.random.uniform(100, 20000, 100),
        'newbalanceDest': np.random.uniform(100, 30000, 100),
        'balanceDiffOrig': np.random.uniform(0, 5000, 100),
        'balanceDiffDest': np.random.uniform(0, 5000, 100),
        'type_CASH_OUT': np.random.randint(0, 2, 100),
        'type_TRANSFER': np.random.randint(0, 2, 100)
    })
    
    # Add an extreme anomaly to calibrate the Isolation Forest
    anomalies = pd.DataFrame([{
        'step': 1, 'amount': 2000000, 'oldbalanceOrg': 2000000, 'newbalanceOrig': 0,
        'oldbalanceDest': 0, 'newbalanceDest': 2000000, 'balanceDiffOrig': 2000000,
        'balanceDiffDest': 2000000, 'type_CASH_OUT': 0, 'type_TRANSFER': 1
    }])
    dummy_data = pd.concat([dummy_data, anomalies], ignore_index=True)
    
    model.fit(dummy_data.values)
    pickle.dump(model, open(MODEL_PATH, "wb"))
    return model

@router.post("/")
def detect_fraud(req: FraudRequest):
    if not req.transactions:
        return {"results": []}

    df = pd.DataFrame([t.dict() for t in req.transactions])

    # --- Feature Engineering for UPI Fraud ---
    df['balanceDiffOrig'] = df['oldbalanceOrg'] - df['newbalanceOrig']
    df['balanceDiffDest'] = df['newbalanceDest'] - df['oldbalanceDest']

    df['type_TRANSFER'] = (df['type'] == 'TRANSFER').astype(int)
    df['type_CASH_OUT'] = (df['type'] == 'CASH_OUT').astype(int)

    features_cols = [
        'step', 'amount', 'oldbalanceOrg', 'newbalanceOrig', 
        'oldbalanceDest', 'newbalanceDest', 'balanceDiffOrig', 
        'balanceDiffDest', 'type_CASH_OUT', 'type_TRANSFER'
    ]

    features = df[features_cols].values

    # Load pre-trained model (or fallback to generated)
    model = get_or_train_model()
    
    raw_scores = model.predict(features)  # -1 = anomaly, 1 = normal
    score_vals = model.decision_function(features)
    
    # Normalise decision scores to 0-1 risk scale
    min_s, max_s = score_vals.min(), score_vals.max()
    span = max_s - min_s if max_s != min_s else 1.0
    risk_scores = 1 - ((score_vals - min_s) / span)
    
    # If there is no variation in score, default to standard risks
    if max_s == min_s:
        risk_scores = [0.9 if s == -1 else 0.1 for s in raw_scores]

    results = []
    flagged = 0
    for i, tx in enumerate(req.transactions):
        is_anomaly = bool(raw_scores[i] == -1)
        risk = float(round(risk_scores[i], 2))

        reason = explain(df.iloc[i]) if is_anomaly else ""
        if is_anomaly:
            flagged += 1

        results.append({
            "id": tx.id,
            "risk_score": risk,
            "is_anomaly": is_anomaly,
            "reason": reason,
            "amount": tx.amount,
            "merchant": tx.merchant,
            "category": tx.category,
        })

    return {
        "results": results,
        "summary": {
            "total": len(results),
            "flagged": flagged,
            "safe": len(results) - flagged,
            "avg_risk_score": round(float(np.mean(risk_scores)), 2),
        }
    }