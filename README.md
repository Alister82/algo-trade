# AlgoTrade AI

![AlgoTrade Dashboard](https://img.shields.io/badge/Status-Active-success) ![License](https://img.shields.io/badge/License-MIT-blue)

AlgoTrade AI is a production-grade, modular Algorithmic Trading System featuring a React frontend and a FastAPI/PyTorch backend. It leverages an ensemble AI architecture (Attention LSTM + PPO Reinforcement Learning) to autonomously execute trades with integrated Kelly-Criterion risk management.

## 🚀 Features

- **Full-Stack Architecture**: React 18 + Vite frontend paired with a high-performance asynchronous FastAPI Python backend.
- **Ensemble AI Core**: Combines an Attention-based BiLSTM (for trend prediction) and a PPO Reinforcement Learning agent (for action policies).
- **Advanced Risk Management**: Built-in Risk Engine implementing Kelly Criterion position sizing, ATR-based dynamic stops, and daily drawdown circuit breakers.
- **Live Telemetry via WebSockets**: Real-time streaming of market prices, AI signals, and portfolio equity updates directly to the UI.
- **Automated Data Pipelines**: Integrates with `yfinance` for free, API-keyless historical data ingestion and features 80+ technical indicators via `pandas-ta`.
- **Multi-Broker Ready**: Built-in `PaperBroker` for local simulation, with a routing architecture ready to connect to Alpaca, OANDA, or MT5.

## 📁 Project Structure

```text
algo-trade/
├── backend/                  # FastAPI Application
│   ├── api/                  # REST Routes & WebSocket manager
│   ├── core/                 # Config & Database setup
│   ├── data/                 # Data ingestion (Market, Forex, Macro)
│   ├── execution/            # Broker Router & PaperBroker
│   ├── features/             # Feature Engineering (pandas-ta)
│   ├── models/               # PyTorch LSTM & SB3 PPO Agent
│   ├── orchestration/        # Main Trading Loop
│   ├── risk/                 # Risk Engine & Position Sizing
│   ├── scripts/              # Model Training & Data Utils
│   └── requirements.txt
├── src/                      # React Frontend
│   ├── components/           # UI Components (Charts, Panels, Cards)
│   ├── hooks/                # Custom React Hooks (useWebSocket)
│   ├── services/             # API & WebSocket connection handling
│   ├── utils/                # Design tokens & formatting utilities
│   ├── App.jsx
│   └── index.css             # Core Design System
├── package.json
└── vite.config.js
```

## 🛠️ Installation & Setup

### 1. Backend Setup (Python)

Ensure you have Python 3.10+ installed.

```bash
cd backend

# Create and activate a virtual environment
python -m venv .venv
# On Windows: .venv\Scripts\activate
# On Mac/Linux: source .venv/bin/activate

# Install CPU PyTorch (For Windows/CPU-only training)
pip install torch --index-url https://download.pytorch.org/whl/cpu
# (Optional) For NVIDIA GPU Training: 
# pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118

# Install remaining requirements
pip install -r requirements.txt

# Copy the environment file
cp .env.example .env
```

### 2. Frontend Setup (React)

Open a new terminal window at the root directory.

```bash
# Install dependencies
npm install

# Start the Vite development server
npm run dev
```

## 🧠 Training the AI Models

Before the system can trade autonomously, you must train the models. The backend includes a script that automatically downloads 10 years of historical data and trains the ensemble.

```bash
cd backend
python ../scripts/train_models.py
```
*Note: This will save `lstm_model.pt` and `ppo_agent.zip` into `backend/models/saved/`.*

## ⚙️ Running the Autonomous Trading Loop

By default, the backend runs in a "safe" mode with the autonomous trading loop disabled. Once your models are trained, you can enable it:

1. Open `backend/.env`
2. Change `TRADING_LOOP_ENABLED=False` to `TRADING_LOOP_ENABLED=True`
3. Start the backend server:
   ```bash
   cd backend
   python main.py
   ```

The system will now autonomously pull market data every 5 minutes, pass it through the ML ensemble, validate the risk, and execute paper trades, broadcasting all actions live to your React frontend!

## 📄 License
This project is licensed under the MIT License.
