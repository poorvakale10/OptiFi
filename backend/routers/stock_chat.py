import os
import re
import uuid
import numpy as np
import requests
from typing import Dict, List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from dotenv import load_dotenv

# Try importing google.genai or google.generativeai
GEMINI_SDK_TYPE = None
try:
    from google import genai
    GEMINI_SDK_TYPE = "genai"
except ImportError:
    try:
        import google.generativeai as genai_legacy
        GEMINI_SDK_TYPE = "legacy"
    except ImportError:
        GEMINI_SDK_TYPE = None

try:
    import yfinance as yf
    YFINANCE_AVAILABLE = True
except ImportError:
    YFINANCE_AVAILABLE = False

# Load environment variables from backend or frontend env files
load_dotenv()
load_dotenv("../frontend/.env.local")
load_dotenv(".env.local")

router = APIRouter()

session_store: Dict[str, List[Dict[str, str]]] = {}

# Pydantic Schemas
class StockChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None

class StockChatResponse(BaseModel):
    reply: str
    session_id: str

class ClearSessionRequest(BaseModel):
    session_id: str


# Comprehensive Mapping of Indian & Global Companies / Tickers
COMPANY_TICKER_MAP = {
    # Jio Financial Services / JFS
    "JFS": "JIOFIN.NS",
    "JIOFIN": "JIOFIN.NS",
    "JIO FINANCIAL": "JIOFIN.NS",
    "JIO FINANCIAL SERVICES": "JIOFIN.NS",
    
    # IT & Tech
    "TCS": "TCS.NS",
    "TATA CONSULTANCY": "TCS.NS",
    "TATA CONSULTANCY SERVICES": "TCS.NS",
    "INFY": "INFY.NS",
    "INFOSYS": "INFY.NS",
    "WIPRO": "WIPRO.NS",
    "HCLTECH": "HCLTECH.NS",
    "HCL": "HCLTECH.NS",
    "TECHM": "TECHM.NS",
    "TECH MAHINDRA": "TECHM.NS",
    "LTIM": "LTIM.NS",
    
    # Conglomerates & Energy
    "RELIANCE": "RELIANCE.NS",
    "RIL": "RELIANCE.NS",
    "TATAMOTORS": "TATAMOTORS.NS",
    "TATA MOTORS": "TATAMOTORS.NS",
    "TATASTEEL": "TATASTEEL.NS",
    "TATA STEEL": "TATASTEEL.NS",
    "TATAPOWER": "TATAPOWER.NS",
    "TATA POWER": "TATAPOWER.NS",
    "ADANIENT": "ADANIENT.NS",
    "ADANI": "ADANIENT.NS",
    "SUZLON": "SUZLON.NS",

    # Banking & Financials
    "HDFC": "HDFCBANK.NS",
    "HDFC BANK": "HDFCBANK.NS",
    "HDFCBANK": "HDFCBANK.NS",
    "ICICI": "ICICIBANK.NS",
    "ICICI BANK": "ICICIBANK.NS",
    "ICICIBANK": "ICICIBANK.NS",
    "SBIN": "SBIN.NS",
    "SBI": "SBIN.NS",
    "STATE BANK OF INDIA": "SBIN.NS",
    "AXISBANK": "AXISBANK.NS",
    "AXIS BANK": "AXISBANK.NS",
    "KOTAKBANK": "KOTAKBANK.NS",
    "KOTAK": "KOTAKBANK.NS",
    "BAJFINANCE": "BAJFINANCE.NS",
    "BAJAJ FINANCE": "BAJFINANCE.NS",
    "PAYTM": "PAYTM.NS",
    "ONE97": "PAYTM.NS",
    "BSE": "BSE.NS",
    "IRFC": "IRFC.NS",

    # Consumer, Auto & Industrial
    "BHARTIARTL": "BHARTIARTL.NS",
    "AIRTEL": "BHARTIARTL.NS",
    "LT": "LT.NS",
    "L&T": "LT.NS",
    "ITC": "ITC.NS",
    "HINDUNILVR": "HINDUNILVR.NS",
    "HUL": "HINDUNILVR.NS",
    "ZOMATO": "ZOMATO.NS",
    "HAL": "HAL.NS",
    "BEL": "BEL.NS",
    "MARUTI": "MARUTI.NS",
    "SUNPHARMA": "SUNPHARMA.NS",
    "TITAN": "TITAN.NS",

    # Global US Stocks
    "AAPL": "AAPL",
    "APPLE": "AAPL",
    "TSLA": "TSLA",
    "TESLA": "TSLA",
    "NVDA": "NVDA",
    "NVIDIA": "NVDA",
    "MSFT": "MSFT",
    "MICROSOFT": "MSFT",
    "GOOGL": "GOOGL",
    "GOOGLE": "GOOGL",
    "AMZN": "AMZN",
    "AMAZON": "AMAZON",
    "META": "META",
}


def extract_stock_tickers(text: str) -> List[str]:
    """
    Extract stock tickers or company mentions from user query.
    Returns a list of unique normalized tickers (e.g. ['JIOFIN.NS', 'TCS.NS']).
    """
    found_tickers = []
    text_upper = text.upper()

    # 1. Check known company mappings
    for name, ticker in COMPANY_TICKER_MAP.items():
        pattern = r'\b' + re.escape(name) + r'\b'
        if re.search(pattern, text_upper):
            if ticker not in found_tickers:
                found_tickers.append(ticker)

    # 2. Extract explicit ticker symbols with .NS / .BO suffixes (e.g. RELIANCE.NS)
    explicit_matches = re.findall(r'\b[A-Z0-9]{2,10}\.(?:NS|BO)\b', text_upper)
    for t in explicit_matches:
        if t not in found_tickers:
            found_tickers.append(t)

    # 3. Extract uppercase 2-8 letter tokens (e.g., JFS, ZOMATO, SUZLON)
    word_tokens = re.findall(r'\b[A-Z]{2,8}\b', text_upper)
    stop_words = {"STOCK", "PRICE", "TODAY", "WEEK", "MONTH", "YEAR", "INDIAN", "MARKET", "WHAT", "HOW", "ABOUT", "THIS", "FROM", "WITH", "THAT", "THEY", "HAVE", "CHAT", "WANT", "SHOW", "TELL", "WILL", "GOOD", "BEST", "FOR"}
    
    for token in word_tokens:
        if token in stop_words:
            continue
        
        # Check mapping
        if token in COMPANY_TICKER_MAP:
            tkr = COMPANY_TICKER_MAP[token]
            if tkr not in found_tickers:
                found_tickers.append(tkr)
        else:
            # Try dynamic candidate suffix .NS
            candidate_ns = f"{token}.NS"
            if candidate_ns not in found_tickers and len(token) >= 3:
                # Test dynamic yfinance lookup if not found yet
                found_tickers.append(candidate_ns)

    return found_tickers[:3]


def fetch_live_stock_data(ticker_symbol: str) -> Dict:
    """
    Fetch price, 5-day history, volume, moving averages & RSI for a given ticker.
    """
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"}
    
    # Try Direct Yahoo Chart API Endpoint
    try:
        url = f"https://query2.finance.yahoo.com/v8/finance/chart/{ticker_symbol}?range=1mo&interval=1d"
        resp = requests.get(url, headers=headers, timeout=6)
        if resp.status_code == 200:
            data = resp.json()
            chart_res = data.get("chart", {}).get("result", [])
            if chart_res:
                meta = chart_res[0].get("meta", {})
                quote = chart_res[0].get("indicators", {}).get("quote", [{}])[0]
                close_prices = [p for p in quote.get("close", []) if p is not None]
                volumes = [v for v in quote.get("volume", []) if v is not None]

                if close_prices:
                    current_price = meta.get("regularMarketPrice") or close_prices[-1]
                    prev_close = meta.get("previousClose") or (close_prices[-2] if len(close_prices) > 1 else current_price)
                    change = current_price - prev_close
                    pct_change = (change / prev_close) * 100 if prev_close else 0.0

                    arr_prices = np.array(close_prices)
                    ma7 = float(np.mean(arr_prices[-7:])) if len(arr_prices) >= 7 else float(current_price)
                    ma30 = float(np.mean(arr_prices[-30:])) if len(arr_prices) >= 30 else float(np.mean(arr_prices))

                    rsi = 50.0
                    if len(arr_prices) >= 15:
                        deltas = np.diff(arr_prices[-15:])
                        gains = np.where(deltas > 0, deltas, 0)
                        losses = np.where(deltas < 0, -deltas, 0)
                        avg_gain = np.mean(gains) if np.mean(gains) > 0 else 1e-9
                        avg_loss = np.mean(losses) if np.mean(losses) > 0 else 1e-9
                        rs = avg_gain / avg_loss
                        rsi = float(100 - (100 / (1 + rs)))

                    latest_vol = volumes[-1] if volumes else meta.get("regularMarketVolume", "N/A")
                    avg_vol = int(np.mean(volumes[-10:])) if len(volumes) >= 10 else "N/A"
                    currency = meta.get("currency", "INR" if ".NS" in ticker_symbol else "USD")

                    # Friendly display name for known tickers (e.g., JIOFIN.NS -> Jio Financial Services)
                    display_name = meta.get("shortName") or meta.get("longName") or ticker_symbol
                    if "JIOFIN" in ticker_symbol:
                        display_name = "Jio Financial Services (JFS)"

                    return {
                        "status": "success",
                        "ticker": ticker_symbol,
                        "display_name": display_name,
                        "currency": currency,
                        "current_price": round(current_price, 2),
                        "prev_close": round(prev_close, 2),
                        "change": round(change, 2),
                        "pct_change": round(pct_change, 2),
                        "fiftyTwoWeekHigh": meta.get("fiftyTwoWeekHigh", "N/A"),
                        "fiftyTwoWeekLow": meta.get("fiftyTwoWeekLow", "N/A"),
                        "latest_volume": latest_vol,
                        "avg_volume_10d": avg_vol,
                        "ma7": round(ma7, 2),
                        "ma30": round(ma30, 2),
                        "rsi14": round(rsi, 1),
                    }
    except Exception as e:
        print(f"Direct Yahoo API error for {ticker_symbol}: {e}")

    if YFINANCE_AVAILABLE:
        try:
            tkr = yf.Ticker(ticker_symbol)
            hist = tkr.history(period="1mo")
            if not hist.empty:
                close_prices = hist["Close"].values
                current_price = float(close_prices[-1])
                prev_close = float(close_prices[-2]) if len(close_prices) > 1 else current_price
                change = current_price - prev_close
                pct_change = (change / prev_close) * 100 if prev_close else 0.0

                ma7 = float(np.mean(close_prices[-7:])) if len(close_prices) >= 7 else current_price
                ma30 = float(np.mean(close_prices[-30:])) if len(close_prices) >= 30 else float(np.mean(close_prices))

                deltas = np.diff(close_prices[-15:]) if len(close_prices) >= 15 else np.array([])
                if len(deltas) > 0:
                    gains = np.where(deltas > 0, deltas, 0)
                    losses = np.where(deltas < 0, -deltas, 0)
                    avg_gain = np.mean(gains) if np.mean(gains) > 0 else 1e-9
                    avg_loss = np.mean(losses) if np.mean(losses) > 0 else 1e-9
                    rs = avg_gain / avg_loss
                    rsi = float(100 - (100 / (1 + rs)))
                else:
                    rsi = 50.0

                return {
                    "status": "success",
                    "ticker": ticker_symbol,
                    "display_name": "Jio Financial Services (JFS)" if "JIOFIN" in ticker_symbol else ticker_symbol,
                    "currency": "INR" if ".NS" in ticker_symbol else "USD",
                    "current_price": round(current_price, 2),
                    "prev_close": round(prev_close, 2),
                    "change": round(change, 2),
                    "pct_change": round(pct_change, 2),
                    "latest_volume": int(hist["Volume"].values[-1]),
                    "ma7": round(ma7, 2),
                    "ma30": round(ma30, 2),
                    "rsi14": round(rsi, 1),
                }
        except Exception as e:
            print(f"yfinance SDK error for {ticker_symbol}: {e}")

    return {
        "status": "failed",
        "ticker": ticker_symbol,
        "note": f"Could not fetch real-time market data for {ticker_symbol}."
    }


def generate_quantitative_analysis_report(stocks_data: List[Dict], user_msg: str) -> str:
    """
    Generates a structured, data-backed stock analysis report using live Yahoo Finance data.
    """
    valid_stocks = [s for s in stocks_data if s.get("status") == "success"]

    if not valid_stocks:
        return (
            "### 📈 OptiFi Stock Assistant\n\n"
            "I am ready to help you analyze any equity or market trend! Ask me about specific stock tickers such as:\n\n"
            "- **Indian Stocks**: `JFS` (Jio Financial), `TCS`, `INFY`, `RELIANCE`, `TATAMOTORS`, `HDFCBANK`, `WIPRO`, `ZOMATO`\n"
            "- **US Stocks**: `AAPL`, `TSLA`, `NVDA`, `MSFT`, `GOOGL`, `AMZN`, `META`\n\n"
            "*Try asking*: **'How is JFS doing today?'** or **'What is the RSI of RELIANCE?'**"
        )

    reports = []
    for info in valid_stocks:
        curr_sym = "₹" if info['currency'] == "INR" else "$"
        tkr = info['ticker']
        name = info.get('display_name', tkr)
        price = info['current_price']
        pct = info['pct_change']
        prev = info['prev_close']
        high = info.get('fiftyTwoWeekHigh', 'N/A')
        low = info.get('fiftyTwoWeekLow', 'N/A')
        ma7 = info['ma7']
        ma30 = info['ma30']
        rsi = info['rsi14']
        vol = info.get('latest_volume', 'N/A')

        if rsi >= 70:
            rsi_desc = f"**{rsi} (Overbought Territory)** — Strong recent buying momentum; monitor for short-term pullback."
        elif rsi <= 30:
            rsi_desc = f"**{rsi} (Oversold Territory)** — Selling pressure heavy; potential bounce area."
        else:
            rsi_desc = f"**{rsi} (Neutral Momentum)** — Balanced buying and selling activity."

        if ma7 > ma30:
            trend_signal = f"**Bullish Trend Crossover** — Short-term MA ({curr_sym}{ma7}) is above 30-Day MA ({curr_sym}{ma30})."
            rec = "ACCUMULATE / BUY"
        else:
            trend_signal = f"**Consolidation / Bearish Signal** — 7-Day MA ({curr_sym}{ma7}) is below 30-Day MA ({curr_sym}{ma30})."
            rec = "HOLD / WATCH"

        report = (
            f"### 📊 Real-Time Market Analysis: `{name}` (`{tkr}`)\n\n"
            f"| Financial Metric | Live Value |\n"
            f"| :--- | :--- |\n"
            f"| **Current Price** | **{curr_sym}{price}** ({'+' if pct >= 0 else ''}{pct}%) |\n"
            f"| **Previous Close** | {curr_sym}{prev} |\n"
            f"| **52-Week Range** | Low {curr_sym}{low} — High {curr_sym}{high} |\n"
            f"| **Latest Volume** | {vol:,} |\n"
            f"| **7-Day Moving Avg** | {curr_sym}{ma7} |\n"
            f"| **30-Day Moving Avg** | {curr_sym}{ma30} |\n"
            f"| **14-Day RSI** | {rsi} |\n\n"
            f"#### 🔍 Key Technical Takeaways:\n"
            f"- **RSI Momentum**: {rsi_desc}\n"
            f"- **Trend Direction**: {trend_signal}\n"
            f"- **Quantitative Signal**: **{rec}**\n\n"
            f"*Data Source: Real-time Yahoo Finance market feed.*"
        )
        reports.append(report)

    return "\n\n---\n\n".join(reports)


def call_gemini(system_prompt: str, messages_history: List[Dict[str, str]], current_message: str) -> Optional[str]:
    """
    Wrapper for calling Google Gemini API using GEMINI_API_KEY / GOOGLE_GENERATIVE_AI_API_KEY.
    """
    api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_GENERATIVE_AI_API_KEY") or ""
    if not api_key:
        return None

    if GEMINI_SDK_TYPE == "genai":
        try:
            client = genai.Client(api_key=api_key)
            formatted_contents = []
            formatted_contents.append({"role": "user", "parts": [{"text": system_prompt}]})
            formatted_contents.append({"role": "model", "parts": [{"text": "Understood. I am ready to act as OptiFi's Stock Chat Assistant grounded in live market data."}]})

            for msg in messages_history:
                role = "user" if msg["role"] == "user" else "model"
                formatted_contents.append({"role": role, "parts": [{"text": msg["content"]}]})
            
            formatted_contents.append({"role": "user", "parts": [{"text": current_message}]})

            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=formatted_contents,
            )
            if response and response.text:
                return response.text
        except Exception as e:
            print(f"Gemini SDK call error: {e}")

    try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"
        contents_payload = []
        contents_payload.append({"role": "user", "parts": [{"text": system_prompt}]})
        contents_payload.append({"role": "model", "parts": [{"text": "Understood. I will answer as OptiFi's Stock Chat Assistant."}]})

        for msg in messages_history:
            role = "user" if msg["role"] == "user" else "model"
            contents_payload.append({"role": role, "parts": [{"text": msg["content"]}]})

        contents_payload.append({"role": "user", "parts": [{"text": current_message}]})

        res = requests.post(url, json={"contents": contents_payload}, headers={"Content-Type": "application/json"}, timeout=10)
        if res.status_code == 200:
            res_json = res.json()
            candidates = res_json.get("candidates", [])
            if candidates:
                text_part = candidates[0].get("content", {}).get("parts", [{}])[0].get("text", "")
                if text_part:
                    return text_part
    except Exception as http_err:
        print(f"HTTP Gemini fallback error: {http_err}")

    return None


@router.post("")
@router.post("/")
def chat_with_stock_agent(req: StockChatRequest):
    session_id = req.session_id if req.session_id and req.session_id.strip() else str(uuid.uuid4())
    
    if session_id not in session_store:
        session_store[session_id] = []

    history = session_store[session_id]
    user_msg = req.message.strip()

    if not user_msg:
        return StockChatResponse(reply="Please enter a valid stock question.", session_id=session_id)

    detected_tickers = extract_stock_tickers(user_msg)
    live_data_snippets = []
    fetched_stocks_list = []

    for tkr in detected_tickers:
        stock_info = fetch_live_stock_data(tkr)
        if stock_info.get("status") == "success":
            fetched_stocks_list.append(stock_info)
            curr_sym = "₹" if stock_info['currency'] == "INR" else "$"
            name = stock_info.get('display_name', tkr)
            snippet = (
                f"### LIVE MARKET DATA FOR {name} ({stock_info['ticker']})\n"
                f"- **Current Price**: {curr_sym}{stock_info['current_price']} ({'+' if stock_info['pct_change'] >= 0 else ''}{stock_info['pct_change']}% change vs prev close {curr_sym}{stock_info['prev_close']})\n"
                f"- **52-Week Range**: Low {curr_sym}{stock_info.get('fiftyTwoWeekLow', 'N/A')} — High {curr_sym}{stock_info.get('fiftyTwoWeekHigh', 'N/A')}\n"
                f"- **Volume**: {stock_info.get('latest_volume', 'N/A')}\n"
                f"- **Technical Indicators**: 7-Day MA: {curr_sym}{stock_info['ma7']} | 30-Day MA: {curr_sym}{stock_info['ma30']} | RSI (14-Day): {stock_info['rsi14']}\n"
            )
            live_data_snippets.append(snippet)

    market_context_str = "\n".join(live_data_snippets) if live_data_snippets else "No specific stock ticker detected in user's query."

    system_instruction = f"""
You are OptiFi's Stock Chat Assistant, an expert AI equity analyst and financial guide.
Your goal is to answer user questions about stocks, market trends, technical indicators (RSI, Moving Averages), fundamental metrics, stock comparisons, and general financial concepts.

STRICT CONTEXT GROUNDING RULES:
1. Below is real-time market data fetched for the user's query:
{market_context_str}

2. If live market data is provided above, ALWAYS cite the exact numbers (price, % change, RSI, MA) in your explanation so the user receives factual, data-backed insights.
3. Keep your responses well-structured with Markdown headings, bullet points, and bold text.
4. Provide actionable insights and technical commentary, with a standard educational disclaimer.
"""

    recent_history = history[-20:]
    reply_text = call_gemini(system_instruction, recent_history, user_msg)

    # Fall back to Quantitative Analysis Report if Gemini API is rate-limited
    if not reply_text:
        reply_text = generate_quantitative_analysis_report(fetched_stocks_list, user_msg)

    history.append({"role": "user", "content": user_msg})
    history.append({"role": "assistant", "content": reply_text})
    session_store[session_id] = history[-20:]

    return StockChatResponse(reply=reply_text, session_id=session_id)


@router.post("/clear")
def clear_session(req: ClearSessionRequest):
    if req.session_id in session_store:
        session_store[req.session_id] = []
    return {"status": "success", "message": f"Session {req.session_id} cleared."}
