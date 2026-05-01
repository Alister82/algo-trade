"""
backend/models/rl_environment.py
Custom Gymnasium trading environment for PPO training.
"""
import numpy as np
import logging
from typing import Optional, Tuple

logger = logging.getLogger(__name__)

try:
    import gymnasium as gym
    from gymnasium import spaces
    GYM_AVAILABLE = True
except ImportError:
    GYM_AVAILABLE = False
    logger.warning("gymnasium not installed. RL environment unavailable.")

if GYM_AVAILABLE:
    class TradingEnvironment(gym.Env):
        """
        Custom Gymnasium trading environment.

        Observation space: portfolio state + market features (n_features + 5)
        Action space: Discrete(3) → 0=HOLD, 1=BUY, 2=SELL

        Reward: Risk-adjusted return combining Sharpe, drawdown penalty,
                and trade cost.
        """
        metadata = {"render_modes": ["human"]}

        def __init__(self, price_data: np.ndarray, feature_data: np.ndarray,
                     initial_balance: float = 100_000.0, commission: float = 0.001,
                     max_position_pct: float = 0.02):
            super().__init__()

            self.price_data      = price_data       # (T,)
            self.feature_data    = feature_data     # (T, n_features)
            self.initial_balance = initial_balance
            self.commission      = commission
            self.max_pos_pct     = max_position_pct

            n_features   = feature_data.shape[1]
            portfolio_dim = 5  # balance, equity, position, unrealized_pnl, drawdown

            self.observation_space = spaces.Box(
                low=-np.inf, high=np.inf,
                shape=(n_features + portfolio_dim,),
                dtype=np.float32,
            )
            self.action_space = spaces.Discrete(3)  # HOLD, BUY, SELL

            self.reset()

        def reset(self, *, seed=None, options=None):
            super().reset(seed=seed)
            self.current_step  = 0
            self.balance       = self.initial_balance
            self.position      = 0.0    # shares held
            self.entry_price   = 0.0
            self.peak_equity   = self.initial_balance
            self.trade_count   = 0
            self.returns       = []
            return self._get_obs(), {}

        def step(self, action: int):
            price = self.price_data[self.current_step]
            prev_equity = self._equity(price)

            # Execute action
            reward_bonus = 0.0
            if action == 1 and self.position == 0:   # BUY
                qty = (self.balance * self.max_pos_pct) / price
                cost = qty * price * (1 + self.commission)
                if cost <= self.balance:
                    self.position    = qty
                    self.entry_price = price
                    self.balance    -= cost
                    self.trade_count += 1

            elif action == 2 and self.position > 0:  # SELL
                proceeds = self.position * price * (1 - self.commission)
                self.balance  += proceeds
                reward_bonus   = proceeds - (self.position * self.entry_price)  # realized P&L
                self.position  = 0.0
                self.trade_count += 1

            self.current_step += 1
            done = self.current_step >= len(self.price_data) - 1

            new_equity = self._equity(price)
            step_return = (new_equity - prev_equity) / prev_equity
            self.returns.append(step_return)

            # Update peak for drawdown
            self.peak_equity = max(self.peak_equity, new_equity)
            drawdown = (self.peak_equity - new_equity) / self.peak_equity

            # Reward = step return − drawdown penalty − overtrading penalty
            reward = (step_return * 1000
                      - drawdown * 2
                      - (self.trade_count / max(self.current_step, 1)) * 0.1
                      + reward_bonus * 0.001)

            obs = self._get_obs()
            info = {"equity": new_equity, "drawdown": drawdown, "trades": self.trade_count}
            return obs, float(reward), done, False, info

        def _equity(self, price: float) -> float:
            return self.balance + self.position * price

        def _get_obs(self) -> np.ndarray:
            step = min(self.current_step, len(self.feature_data) - 1)
            price = self.price_data[step]
            equity = self._equity(price)
            drawdown = (self.peak_equity - equity) / max(self.peak_equity, 1)

            portfolio_state = np.array([
                self.balance / self.initial_balance,
                equity       / self.initial_balance,
                float(self.position > 0),
                (price - self.entry_price) / max(self.entry_price, 1) if self.position > 0 else 0.0,
                drawdown,
            ], dtype=np.float32)

            market_features = self.feature_data[step].astype(np.float32)
            return np.concatenate([portfolio_state, market_features])

        def render(self):
            pass

else:
    class TradingEnvironment:
        """Stub when gymnasium not available."""
        def __init__(self, *args, **kwargs):
            raise RuntimeError("Install gymnasium: pip install gymnasium")
