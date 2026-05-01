"""
backend/models/rl_agent.py
PPO agent training and inference using Stable-Baselines3.
"""
import numpy as np
import logging
from pathlib import Path

logger = logging.getLogger(__name__)

try:
    from stable_baselines3 import PPO
    from stable_baselines3.common.vec_env import DummyVecEnv
    from stable_baselines3.common.callbacks import EvalCallback, CheckpointCallback
    SB3_AVAILABLE = True
except ImportError:
    SB3_AVAILABLE = False
    logger.warning("stable-baselines3 not installed. PPO agent will use mock predictions.")


class PPOAgent:
    """
    PPO trading agent using Stable-Baselines3.

    Architecture:
      - Actor:  CNN feature extractor (price patterns) + MLP head
      - Critic: Shared CNN + separate MLP value head
    """

    POLICY_KWARGS = dict(
        net_arch=[dict(pi=[256, 128, 64], vf=[256, 128, 64])],
    )

    def __init__(self, env=None, model_path: str = None):
        self.model  = None
        self.env    = env

        if SB3_AVAILABLE and model_path and Path(model_path).exists():
            self._load(model_path)

    def _load(self, path: str):
        self.model = PPO.load(path)
        logger.info(f"PPO agent loaded from {path}")

    def train(self, env, total_timesteps: int = 1_000_000, save_path: str = None):
        """Train PPO agent from scratch."""
        if not SB3_AVAILABLE:
            raise RuntimeError("Install stable-baselines3 to train PPO")

        vec_env = DummyVecEnv([lambda: env])
        self.model = PPO(
            policy="MlpPolicy",
            env=vec_env,
            learning_rate=3e-4,
            n_steps=2048,
            batch_size=64,
            n_epochs=10,
            gamma=0.99,
            gae_lambda=0.95,
            clip_range=0.2,
            ent_coef=0.01,          # encourages exploration
            vf_coef=0.5,
            max_grad_norm=0.5,
            policy_kwargs=self.POLICY_KWARGS,
            verbose=1,
        )

        callbacks = []
        if save_path:
            callbacks.append(CheckpointCallback(save_freq=50_000, save_path=save_path))

        self.model.learn(total_timesteps=total_timesteps, callback=callbacks or None)

        if save_path:
            self.model.save(f"{save_path}/ppo_final")
            logger.info(f"PPO model saved to {save_path}/ppo_final")

        return self.model

    def predict(self, observation: np.ndarray) -> dict:
        """
        Predict action for a given observation vector.
        Returns action dict compatible with the ensemble.
        """
        if not SB3_AVAILABLE or self.model is None:
            return self._mock_predict()

        action, _state = self.model.predict(observation, deterministic=True)
        action_map = {0: "HOLD", 1: "BUY", 2: "SELL"}

        # Get action probabilities if available
        import torch
        obs_tensor = torch.FloatTensor(observation).unsqueeze(0)
        with torch.no_grad():
            dist = self.model.policy.get_distribution(obs_tensor)
            probs = dist.distribution.probs.numpy()[0]

        return {
            "action":     action_map.get(int(action), "HOLD"),
            "confidence": float(probs.max()),
            "probs":      {"buy": float(probs[1]), "hold": float(probs[0]), "sell": float(probs[2])},
            "model":      "ppo",
        }

    def _mock_predict(self) -> dict:
        probs = np.random.dirichlet([1.5, 2, 1])  # slight HOLD bias
        idx   = int(probs.argmax())
        actions = ["BUY", "HOLD", "SELL"]
        return {
            "action":     actions[idx],
            "confidence": float(probs[idx]),
            "probs":      {"buy": float(probs[0]), "hold": float(probs[1]), "sell": float(probs[2])},
            "model":      "ppo_mock",
        }


# Singleton
ppo_agent = PPOAgent()
