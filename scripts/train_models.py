"""
scripts/train_models.py
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
AlgoTrade AI — Model Training Script

What this does:
  1. Downloads 3 years of daily + 60 days of 5-minute OHLCV data
     for every symbol using yfinance (FREE, no API key needed)
  2. Computes 80+ technical indicator features (pandas-ta)
  3. Creates labelled BUY/HOLD/SELL targets using forward returns
  4. Trains the AttentionLSTM classifier  → saves lstm_model.pt
  5. Trains the PPO RL agent              → saves ppo_agent.zip
  6. Prints a post-training accuracy report

HOW TO RUN:
  cd d:/user1/alister/projects/algo-trade/backend
  python ../scripts/train_models.py

FIRST TIME SETUP (install dependencies):
  pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
  pip install stable-baselines3 gymnasium pandas-ta yfinance scikit-learn
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
"""
import sys
import os

# Add backend to path so we can import our modules
BACKEND_DIR = os.path.join(os.path.dirname(__file__), "..", "backend")
sys.path.insert(0, os.path.abspath(BACKEND_DIR))

import numpy as np
import pandas as pd
import logging

logging.basicConfig(level=logging.INFO, format="%(asctime)s  %(levelname)s  %(message)s")
logger = logging.getLogger("train")

# ── Config ────────────────────────────────────────────────────
SYMBOLS      = ["AAPL", "MSFT", "NVDA", "TSLA", "SPY", "QQQ"]
SEQ_LEN      = 60           # LSTM input window (bars)
FORWARD_BARS = 12           # Label: price direction 12 bars ahead (~1 hour on 5m)
TRAIN_SPLIT  = 0.80
LSTM_EPOCHS  = 60
LSTM_LR      = 1e-3
PPO_STEPS    = 200_000
SAVE_DIR     = os.path.join(BACKEND_DIR, "models", "saved")
os.makedirs(SAVE_DIR, exist_ok=True)

DEVICE = "cuda"  # Change to "cpu" if you don't have an NVIDIA GPU


# ════════════════════════════════════════════════════════════════
# STEP 1 — Download Historical Data
# ════════════════════════════════════════════════════════════════
def download_data(symbols: list[str], period: str = "10y", interval: str = "1d") -> pd.DataFrame:
    """Download OHLCV data from Yahoo Finance. No API key required."""
    import yfinance as yf
    logger.info(f"📥  Downloading {period} of {interval} data for {symbols}...")
    raw = yf.download(symbols, period=period, interval=interval, group_by="ticker", auto_adjust=True)

    frames = []
    for sym in symbols:
        if len(symbols) > 1:
            df = raw[sym].copy()
        else:
            df = raw.copy()
        df = df.dropna()
        df["symbol"] = sym
        frames.append(df)

    combined = pd.concat(frames)
    logger.info(f"✅  Downloaded {len(combined):,} bars total")
    return combined


# ════════════════════════════════════════════════════════════════
# STEP 2 — Feature Engineering
# ════════════════════════════════════════════════════════════════
def build_features(df: pd.DataFrame) -> pd.DataFrame:
    """Compute technical indicators per symbol."""
    try:
        import pandas_ta as ta
        TA_AVAIL = True
    except ImportError:
        TA_AVAIL = False
        logger.warning("pandas-ta not found. Install: pip install pandas-ta")

    enriched = []
    for sym, grp in df.groupby("symbol"):
        grp = grp.copy().sort_index()
        c, h, l, v = grp["Close"], grp["High"], grp["Low"], grp["Volume"]

        if TA_AVAIL:
            grp.ta.ema(length=9,   append=True)
            grp.ta.ema(length=21,  append=True)
            grp.ta.ema(length=50,  append=True)
            grp.ta.rsi(length=14,  append=True)
            grp.ta.macd(append=True)
            grp.ta.atr(length=14,  append=True)
            grp.ta.bbands(length=20, append=True)
            grp.ta.adx(length=14,  append=True)
            grp.ta.obv(append=True)
            grp.ta.stoch(append=True)
            grp.ta.cci(length=20,  append=True)
            grp.ta.willr(length=14, append=True)
            grp.ta.roc(length=10,  append=True)
        else:
            # Manual fallback
            for p in [9, 21, 50]:
                grp[f"ema_{p}"] = c.ewm(span=p, adjust=False).mean()
            delta = c.diff()
            gain = delta.clip(lower=0).rolling(14).mean()
            loss = (-delta.clip(upper=0)).rolling(14).mean()
            grp["RSI_14"] = 100 - (100 / (1 + gain / loss.replace(0, 1e-8)))
            ema12 = c.ewm(span=12).mean()
            ema26 = c.ewm(span=26).mean()
            grp["MACD_12_26_9"]      = ema12 - ema26
            grp["MACDs_12_26_9"]     = grp["MACD_12_26_9"].ewm(span=9).mean()
            tr = pd.concat([h-l, (h-c.shift()).abs(), (l-c.shift()).abs()], axis=1).max(axis=1)
            grp["ATRr_14"] = tr.rolling(14).mean()

        # Universal derived features
        grp["log_return"]   = np.log(c / c.shift(1))
        grp["vol_20d"]      = grp["log_return"].rolling(20).std()
        grp["gap"]          = (grp["Open"] - c.shift(1)) / c.shift(1)
        grp["candle_body"]  = (c - grp["Open"]).abs() / grp["Open"]
        grp["vol_change"]   = v.pct_change()

        enriched.append(grp)

    result = pd.concat(enriched).dropna()
    logger.info(f"✅  Features computed. Shape: {result.shape}")
    return result


# ════════════════════════════════════════════════════════════════
# STEP 3 — Create Labels
# ════════════════════════════════════════════════════════════════
def create_labels(df: pd.DataFrame, forward_bars: int = FORWARD_BARS,
                  buy_thresh: float = 0.005, sell_thresh: float = -0.005) -> pd.DataFrame:
    """
    Label each bar:
      BUY  (2) — price rises > 0.5% in the next N bars
      SELL (0) — price falls > 0.5%
      HOLD (1) — otherwise
    """
    df = df.copy()
    df["future_return"] = df.groupby("symbol")["Close"].transform(
        lambda x: x.shift(-forward_bars) / x - 1
    )
    df["label"] = 1  # HOLD
    df.loc[df["future_return"] >  buy_thresh,  "label"] = 2  # BUY
    df.loc[df["future_return"] <  sell_thresh, "label"] = 0  # SELL
    df = df.dropna(subset=["future_return"])

    counts = df["label"].value_counts().to_dict()
    logger.info(f"Labels — SELL:{counts.get(0,0):,}  HOLD:{counts.get(1,0):,}  BUY:{counts.get(2,0):,}")
    return df


# ════════════════════════════════════════════════════════════════
# STEP 4 — Build Sequences
# ════════════════════════════════════════════════════════════════
def build_sequences(df: pd.DataFrame, seq_len: int = SEQ_LEN):
    """
    Convert the flat feature DataFrame into (X, y) arrays:
      X: (N, seq_len, n_features)   float32
      y: (N,)                        int64   (0=SELL, 1=HOLD, 2=BUY)
    """
    # Identify feature columns (exclude metadata + target cols)
    exclude = {"symbol", "label", "future_return", "Open", "High", "Low", "Close", "Volume"}
    feat_cols = [c for c in df.columns if c not in exclude]
    logger.info(f"Using {len(feat_cols)} feature columns")

    X_all, y_all = [], []
    for sym, grp in df.groupby("symbol"):
        grp = grp.sort_index()
        feats  = grp[feat_cols].values.astype(np.float32)
        labels = grp["label"].values.astype(np.int64)

        # Per-symbol normalisation (zero-mean, unit-std)
        mu  = feats.mean(axis=0)
        std = feats.std(axis=0) + 1e-8
        feats = (feats - mu) / std

        for i in range(seq_len, len(feats)):
            X_all.append(feats[i-seq_len:i])
            y_all.append(labels[i])

    X = np.array(X_all, dtype=np.float32)
    y = np.array(y_all, dtype=np.int64)
    logger.info(f"Sequences built — X: {X.shape}  y: {y.shape}")
    return X, y, feat_cols


# ════════════════════════════════════════════════════════════════
# STEP 5 — Train LSTM
# ════════════════════════════════════════════════════════════════
def train_lstm(X_train, y_train, X_val, y_val, n_features: int):
    import torch
    import torch.nn as nn
    from torch.utils.data import DataLoader, TensorDataset
    from models.lstm_predictor import AttentionLSTM

    logger.info("🧠  Training AttentionLSTM...")

    X_tr = torch.FloatTensor(X_train)
    y_tr = torch.LongTensor(y_train)
    X_v  = torch.FloatTensor(X_val)
    y_v  = torch.LongTensor(y_val)

    dataset = TensorDataset(X_tr, y_tr)
    loader  = DataLoader(dataset, batch_size=256, shuffle=True, num_workers=0)

    model = AttentionLSTM(n_features=n_features, hidden_dim=256, n_layers=3, dropout=0.3)
    model.to(DEVICE)

    # Class weights to handle imbalance (usually HOLD >> BUY/SELL)
    counts  = np.bincount(y_train, minlength=3).astype(float)
    weights = torch.FloatTensor(1.0 / (counts + 1.0)).to(DEVICE)
    criterion = nn.CrossEntropyLoss(weight=weights)
    optimizer = torch.optim.AdamW(model.parameters(), lr=LSTM_LR, weight_decay=1e-4)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=LSTM_EPOCHS)

    best_val_acc = 0.0
    best_path    = os.path.join(SAVE_DIR, "lstm_model.pt")

    for epoch in range(1, LSTM_EPOCHS + 1):
        model.train()
        total_loss, correct, total = 0, 0, 0

        for xb, yb in loader:
            xb, yb = xb.to(DEVICE), yb.to(DEVICE)
            optimizer.zero_grad()
            logits = model(xb)
            loss   = criterion(logits, yb)
            loss.backward()
            nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            total_loss += loss.item() * len(xb)
            correct    += (logits.argmax(1) == yb).sum().item()
            total      += len(xb)

        scheduler.step()

        # Validation
        model.eval()
        with torch.no_grad():
            val_logits = model(X_v.to(DEVICE))
            val_acc    = (val_logits.argmax(1) == y_v.to(DEVICE)).float().mean().item()

        train_acc = correct / total
        logger.info(
            f"  Epoch {epoch:3d}/{LSTM_EPOCHS} | "
            f"Loss: {total_loss/total:.4f} | "
            f"Train Acc: {train_acc:.3f} | "
            f"Val Acc: {val_acc:.3f}"
        )

        if val_acc > best_val_acc:
            best_val_acc = val_acc
            torch.save(model.state_dict(), best_path)
            logger.info(f"  💾  New best model saved (val_acc={val_acc:.3f})")

    logger.info(f"✅  LSTM training complete. Best val accuracy: {best_val_acc:.3f}")
    logger.info(f"   Saved → {best_path}")
    return model


# ════════════════════════════════════════════════════════════════
# STEP 6 — Train PPO Agent
# ════════════════════════════════════════════════════════════════
def train_ppo(price_series: np.ndarray, feature_series: np.ndarray):
    try:
        from stable_baselines3 import PPO
        from stable_baselines3.common.vec_env import DummyVecEnv
        from stable_baselines3.common.callbacks import CheckpointCallback
        from models.rl_environment import TradingEnvironment
    except ImportError as e:
        logger.error(f"PPO dependencies missing: {e}")
        logger.error("Install: pip install stable-baselines3 gymnasium")
        return

    logger.info("🤖  Training PPO agent...")

    env_fn = lambda: TradingEnvironment(
        price_data=price_series,
        feature_data=feature_series,
        initial_balance=100_000.0,
        commission=0.001,
    )
    env = DummyVecEnv([env_fn])

    save_path = os.path.join(SAVE_DIR)
    cb = CheckpointCallback(save_freq=50_000, save_path=save_path, name_prefix="ppo_ckpt")

    model = PPO(
        policy="MlpPolicy",
        env=env,
        learning_rate=3e-4,
        n_steps=2048,
        batch_size=64,
        n_epochs=10,
        gamma=0.99,
        gae_lambda=0.95,
        clip_range=0.2,
        ent_coef=0.01,
        verbose=1,
        device=DEVICE,
    )
    model.learn(total_timesteps=PPO_STEPS, callback=cb, progress_bar=True)

    ppo_path = os.path.join(SAVE_DIR, "ppo_agent")
    model.save(ppo_path)
    logger.info(f"✅  PPO training complete. Saved → {ppo_path}.zip")
    return model


# ════════════════════════════════════════════════════════════════
# MAIN
# ════════════════════════════════════════════════════════════════
def main():
    logger.info("=" * 60)
    logger.info("  AlgoTrade AI — Model Training Pipeline")
    logger.info("=" * 60)

    # 1. Download data
    raw_df = download_data(SYMBOLS, period="10y", interval="1d")

    # 2. Feature engineering
    feat_df = build_features(raw_df)

    # 3. Labels
    labelled_df = create_labels(feat_df)

    # 4. Sequences
    X, y, feat_cols = build_sequences(labelled_df)

    # 5. Train/val split
    split = int(len(X) * TRAIN_SPLIT)
    X_train, X_val = X[:split], X[split:]
    y_train, y_val = y[:split], y[split:]
    logger.info(f"Train: {len(X_train):,}  |  Val: {len(X_val):,}")

    # 6. Train LSTM
    try:
        import torch
        train_lstm(X_train, y_train, X_val, y_val, n_features=X.shape[2])
    except ImportError:
        logger.error("PyTorch not found. Install CPU version:")
        logger.error("  pip install torch --index-url https://download.pytorch.org/whl/cpu")

    # 7. Train PPO (use SPY price series as the env)
    spy_mask  = labelled_df["symbol"] == "SPY"
    spy_df    = labelled_df[spy_mask].sort_index()
    exclude   = {"symbol", "label", "future_return", "Open", "High", "Low", "Close", "Volume"}
    feat_cols2 = [c for c in spy_df.columns if c not in exclude]

    if len(spy_df) > 500:
        prices = spy_df["Close"].values.astype(np.float32)
        feats  = spy_df[feat_cols2].fillna(0).values.astype(np.float32)
        mu     = feats.mean(0);  std = feats.std(0) + 1e-8
        feats  = (feats - mu) / std
        train_ppo(prices, feats)
    else:
        logger.warning("Not enough SPY data to train PPO. Skipping.")

    # 8. Summary
    logger.info("")
    logger.info("=" * 60)
    logger.info("  Training complete!")
    logger.info(f"  Model files saved to: {SAVE_DIR}")
    logger.info("")
    logger.info("  Next steps:")
    logger.info("  1. Open  backend/.env")
    logger.info("  2. Set   TRADING_LOOP_ENABLED=True")
    logger.info("  3. Run   cd backend && python main.py")
    logger.info("=" * 60)


if __name__ == "__main__":
    main()
