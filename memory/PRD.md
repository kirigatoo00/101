# SMI (Supreme Market Intelligence) V4.4 "Sniper" — Product Requirements Document

## Project Overview
Professional quantitative trading terminal with FastAPI backend + React frontend. Real-time market intelligence for BTC, ETH, SOL, BNB, ARB with walk-forward optimization, paper trading, and multi-timeframe analysis.

## Architecture
- **Backend**: FastAPI (Python), MongoDB, Binance API, yFinance, BLS economic data
- **Frontend**: React, TailwindCSS, TradingView widgets, WebSockets
- **Data Sources**: Binance US (real-time), yFinance (historical), BLS (macroeconomic)
- **Database**: MongoDB (signals, paper positions, alerts, trade history)

## User Personas
1. **Quantitative Trader**: Needs robust walk-forward optimization results, PF > 1.7
2. **Signal Follower**: Needs real-time signal alerts with confidence scores
3. **Risk Manager**: Needs reliability scores, drawdown metrics, correlation filters

## Core Requirements (Static)
- 3-Window Robustness Engine (180 days, 3x60 windows)
- 5 Assets: BTC, ETH, SOL, BNB, ARB
- Strategy Leaderboard with Reliability Score
- Telegram Discovery and Alert History
- Paper Trading with Auto-Trade on Verdict
- ML Signal Filter (activates after 20+ trades)
- Economic Protection Layer (CPI, Unemployment)

## V4.4 "Sniper" — What's Been Implemented (March 9, 2026)

### 1. Trend-Intensity Filter (ADX/EMA) — IMPLEMENTED
- Added "sniper" and "sniper_elite" filter tiers to backtest configs (ADX >= 28/30)
- Added "Sniper_MTF" config group with higher ADX thresholds and tighter vol multipliers
- Configurable per-asset ADX via config system (default 25, sniper 28/30)
- Total configs expanded from ~677 to 1242 (including sniper variants)

### 2. Liquidity Sweep Entry (VPVR POC-ATR) — IMPLEMENTED
- POC proximity now uses dynamic 1-ATR distance (scales with volatility)
- Added swing level liquidity sweep detection (wick below swing low + close above = sweep & reclaim)
- Enhanced signal confidence: +0.7 for POC dip entry, +0.5 for liquidity sweep, +0.3 for POC-ATR zone

### 3. Real-Time WebSocket /ws/signals — IMPLEMENTED
- Dedicated `/ws/signals` endpoint for high-priority trading signal broadcasts
- Sends `signal_history` (last 5 signals) on connect
- Broadcasts `new_signal`, `trade_opened`, `trade_closed` events in real-time
- Separate from `/ws/optimization` (heavier, secondary priority)

### 4. Performance Sparklines with Backtest Fallback — IMPLEMENTED
- Backtest P/L sparklines generated from window_results when no live trades exist
- Source indicator: "live" / "backtest" / "none"
- Expanded to minimum 5 data points for visual clarity

### 5. Robustness 2.0 — IMPLEMENTED
- Dynamic reliability adjustment based on 30-day trend (live or backtest sparkline)
- Degrading performance reduces reliability by up to -10 points
- Improving performance adds up to +5 points
- Tiered selection now prioritizes sniper_mtf configs with PF >= 1.7

### 6. Frontend V4.4 Polish — IMPLEMENTED
- StrategyLeaderboard V4.4 with Sniper badge
- fadeSlideIn animations for table rows
- Live Signal Feed component (top 3 latest signals)
- WS status indicators (SIG for signals, LIVE/POLL for optimization)
- Sound notifications for robust discoveries and new signals
- Gradient sparkline SVGs with animated pulse dots

## API Endpoints (Key)
- `GET /api/` — Health check
- `GET /api/analytics/strategy-leaderboard` — Full leaderboard with V4.4 fields
- `GET /api/analytics/signals-history` — Signal history
- `GET /api/analytics/composite/{symbol}` — Composite analysis
- `GET /api/trading/positions` — Paper trading positions
- `POST /api/trading/close/{position_id}` — Close position
- `WS /ws/optimization` — Optimization progress + robust discovery
- `WS /ws/signals` — Real-time signal broadcasts (V4.4)

## Prioritized Backlog

### P0 (Critical)
- Monitor optimization results — verify PF > 1.7 for sniper configs after full cycle
- Verify all 5 assets achieve ROBUST status with sniper configs

### P1 (High)
- GSAP animations for leaderboard transitions (currently CSS-only)
- WebSocket reconnection improvements (exponential backoff)
- Optimizer CPU throttling (run_in_executor for heavy backtests)

### P2 (Medium)
- Multi-exchange support (Bybit, OKX fallback)
- Position sizing based on reliability score
- Alert history with P/L tracking per signal

### Future/Backlog
- Machine learning model ensemble (needs 20+ trades to activate)
- Custom strategy builder UI
- Risk parity portfolio allocation
- Mobile-responsive dashboard redesign
