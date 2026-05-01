"""
backend/models/ensemble.py
Weighted ensemble voting across LSTM, TFT, and PPO models.
Weights are calibrated monthly via Bayesian optimization.
"""
import numpy as np
import logging
from dataclasses import dataclass

logger = logging.getLogger(__name__)


@dataclass
class ModelPrediction:
    action:     str    # BUY | HOLD | SELL
    confidence: float  # 0.0–1.0
    probs:      dict   # {"buy": float, "hold": float, "sell": float}
    model:      str


class EnsembleVoter:
    """
    Combine predictions from LSTM, TFT, and PPO using weighted voting.

    Default weights (re-calibrate with Bayesian opt after each month):
      LSTM : 0.25
      TFT  : 0.45  ← highest weight (best F1 on validation)
      PPO  : 0.30
    """

    DEFAULT_WEIGHTS = {"lstm": 0.25, "tft": 0.45, "ppo": 0.30}
    MIN_CONFIDENCE  = 0.60  # Reject signals below this threshold

    def __init__(self, weights: dict = None):
        self.weights = weights or self.DEFAULT_WEIGHTS

    def vote(self, predictions: list[ModelPrediction]) -> dict:
        """
        Combine model predictions into a single ensemble signal.

        Args:
            predictions: list of ModelPrediction from LSTM, TFT, PPO

        Returns:
            {action, confidence, agreement, individual_votes}
        """
        if not predictions:
            return self._no_signal("No predictions received")

        # Build weighted probability vector
        weighted_probs = {"buy": 0.0, "hold": 0.0, "sell": 0.0}
        total_weight   = 0.0

        for pred in predictions:
            model_key = pred.model.replace("_mock", "")
            w = self.weights.get(model_key, 1.0 / len(predictions))
            for action_key in ["buy", "hold", "sell"]:
                weighted_probs[action_key] += pred.probs.get(action_key, 0.0) * w
            total_weight += w

        # Normalize
        if total_weight > 0:
            for k in weighted_probs:
                weighted_probs[k] /= total_weight

        # Determine action
        best_action = max(weighted_probs, key=weighted_probs.get)
        confidence  = weighted_probs[best_action]

        # Count agreement
        votes = [p.action for p in predictions]
        agreement = votes.count(best_action.upper()) / len(votes)

        # Require minimum confidence
        if confidence < self.MIN_CONFIDENCE:
            return self._no_signal(f"Confidence {confidence:.2f} below threshold {self.MIN_CONFIDENCE}")

        return {
            "action":      best_action.upper(),
            "confidence":  round(confidence, 4),
            "agreement":   round(agreement,  4),  # fraction of models that agree
            "probs":       {k: round(v, 4) for k, v in weighted_probs.items()},
            "individual":  {p.model: p.action for p in predictions},
            "weights":     self.weights,
            "filtered":    False,
        }

    def _no_signal(self, reason: str) -> dict:
        return {
            "action":    "HOLD",
            "confidence": 0.0,
            "agreement":  0.0,
            "probs":      {"buy": 0.0, "hold": 1.0, "sell": 0.0},
            "individual": {},
            "filtered":   True,
            "filter_reason": reason,
        }

    def update_weights(self, new_weights: dict):
        """Update model weights (call after monthly calibration)."""
        total = sum(new_weights.values())
        self.weights = {k: v / total for k, v in new_weights.items()}
        logger.info(f"Ensemble weights updated: {self.weights}")

    def calibrate_weights(self, backtest_metrics: dict) -> dict:
        """
        Simple performance-proportional weight calibration.
        backtest_metrics: {"lstm": sharpe, "tft": sharpe, "ppo": sharpe}
        """
        sharpes = {k: max(v, 0.01) for k, v in backtest_metrics.items()}
        total   = sum(sharpes.values())
        new_weights = {k: v / total for k, v in sharpes.items()}
        self.update_weights(new_weights)
        return new_weights


# Singleton
ensemble = EnsembleVoter()
