"""
backend/models/lstm_predictor.py
Bidirectional LSTM + Self-Attention model for price direction forecasting.
Architecture: 3-layer BiLSTM → Self-Attention → Dense → Softmax(3)
Output: [P(BUY), P(HOLD), P(SELL)]
"""
import logging
import numpy as np
from pathlib import Path

logger = logging.getLogger(__name__)

try:
    import torch
    import torch.nn as nn
    TORCH_AVAILABLE = True
except ImportError:
    TORCH_AVAILABLE = False
    logger.warning("PyTorch not installed. LSTM will use mock predictions.")


# ── Model Definition ────────────────────────────────────────────
if TORCH_AVAILABLE:
    class SelfAttention(nn.Module):
        def __init__(self, hidden_dim: int):
            super().__init__()
            self.attn = nn.Linear(hidden_dim * 2, 1)

        def forward(self, lstm_output):
            # lstm_output: (batch, seq, hidden*2)
            scores  = self.attn(lstm_output).squeeze(-1)          # (batch, seq)
            weights = torch.softmax(scores, dim=1).unsqueeze(-1)  # (batch, seq, 1)
            context = (lstm_output * weights).sum(dim=1)          # (batch, hidden*2)
            return context

    class AttentionLSTM(nn.Module):
        """
        3-layer Bidirectional LSTM with self-attention.
        Input:  (batch, seq_len, n_features)
        Output: (batch, 3)  →  [P_buy, P_hold, P_sell]
        """
        def __init__(self, n_features: int = 80, hidden_dim: int = 256,
                     n_layers: int = 3, dropout: float = 0.3, n_classes: int = 3):
            super().__init__()
            self.lstm = nn.LSTM(
                input_size=n_features, hidden_size=hidden_dim,
                num_layers=n_layers, batch_first=True,
                bidirectional=True, dropout=dropout if n_layers > 1 else 0,
            )
            self.attention = SelfAttention(hidden_dim)
            self.bn        = nn.BatchNorm1d(hidden_dim * 2)
            self.dropout   = nn.Dropout(dropout)
            self.classifier = nn.Sequential(
                nn.Linear(hidden_dim * 2, 128),
                nn.GELU(),
                nn.Dropout(0.2),
                nn.Linear(128, n_classes),
            )

        def forward(self, x):
            out, _ = self.lstm(x)        # (batch, seq, hidden*2)
            ctx    = self.attention(out) # (batch, hidden*2)
            ctx    = self.bn(ctx)
            ctx    = self.dropout(ctx)
            return self.classifier(ctx)  # (batch, 3) — raw logits


# ── Predictor wrapper ────────────────────────────────────────────
class LSTMPredictor:
    """
    High-level wrapper around AttentionLSTM.
    Handles model loading, inference, and mock fallback.
    """
    def __init__(self, model_path: str = None, n_features: int = 80, seq_len: int = 60):
        self.n_features = n_features
        self.seq_len    = seq_len
        self.model      = None
        self.device     = "cuda" if (TORCH_AVAILABLE and torch.cuda.is_available()) else "cpu"

        if TORCH_AVAILABLE and model_path and Path(model_path).exists():
            self._load(model_path)

    def _load(self, path: str):
        self.model = AttentionLSTM(n_features=self.n_features)
        self.model.load_state_dict(torch.load(path, map_location=self.device))
        self.model.eval()
        self.model.to(self.device)
        logger.info(f"LSTM model loaded from {path}")

    def predict(self, feature_window: np.ndarray) -> dict:
        """
        Args:
            feature_window: shape (seq_len, n_features)
        Returns:
            {"action": "BUY"|"HOLD"|"SELL", "confidence": float, "probs": [p_buy, p_hold, p_sell]}
        """
        if not TORCH_AVAILABLE or self.model is None:
            return self._mock_predict()

        with torch.no_grad():
            x      = torch.FloatTensor(feature_window).unsqueeze(0).to(self.device)  # (1, seq, feat)
            logits = self.model(x)                          # (1, 3)
            probs  = torch.softmax(logits, dim=-1).cpu().numpy()[0]

        actions = ["BUY", "HOLD", "SELL"]
        idx     = int(probs.argmax())
        return {
            "action":     actions[idx],
            "confidence": float(probs[idx]),
            "probs":      {"buy": float(probs[0]), "hold": float(probs[1]), "sell": float(probs[2])},
            "model":      "lstm",
        }

    def _mock_predict(self) -> dict:
        """Simulated prediction when model not loaded."""
        import random
        probs = np.random.dirichlet([2, 1, 1])  # slight BUY bias
        idx   = int(probs.argmax())
        actions = ["BUY", "HOLD", "SELL"]
        return {
            "action":     actions[idx],
            "confidence": float(probs[idx]),
            "probs":      {"buy": float(probs[0]), "hold": float(probs[1]), "sell": float(probs[2])},
            "model":      "lstm_mock",
        }

    def train(self, X_train, y_train, epochs: int = 50, lr: float = 1e-3):
        """
        Training loop skeleton.
        X_train: (N, seq_len, n_features)
        y_train: (N,) — class indices 0=BUY, 1=HOLD, 2=SELL
        """
        if not TORCH_AVAILABLE:
            raise RuntimeError("PyTorch required for training")

        if self.model is None:
            self.model = AttentionLSTM(n_features=self.n_features)
            self.model.to(self.device)

        optimizer = torch.optim.AdamW(self.model.parameters(), lr=lr, weight_decay=1e-4)
        scheduler = torch.optim.lr_scheduler.OneCycleLR(optimizer, max_lr=lr, total_steps=epochs)
        criterion = nn.CrossEntropyLoss()

        self.model.train()
        X = torch.FloatTensor(X_train).to(self.device)
        y = torch.LongTensor(y_train).to(self.device)

        for epoch in range(epochs):
            optimizer.zero_grad()
            logits = self.model(X)
            loss   = criterion(logits, y)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(self.model.parameters(), 1.0)
            optimizer.step()
            scheduler.step()

            if epoch % 10 == 0:
                acc = (logits.argmax(1) == y).float().mean()
                logger.info(f"Epoch {epoch}: loss={loss.item():.4f} acc={acc:.4f}")

        return self.model


# Singleton
lstm_predictor = LSTMPredictor()
