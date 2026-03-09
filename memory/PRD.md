# SMI (Supreme Market Intelligence) V4.5 "Institutional War Room" — PRD

## Project Overview
Professional quantitative trading terminal with FastAPI backend + React frontend. Real-time market intelligence for BTC, ETH, SOL, BNB, ARB with walk-forward optimization, paper trading, and multi-timeframe analysis.

## Architecture
- **Backend**: FastAPI (Python), MongoDB, Binance API, yFinance, BLS, Alternative.me F&G
- **Frontend**: React, TailwindCSS, TradingView widgets, WebSockets (dual channels)
- **Data Sources**: Binance US (real-time), yFinance (historical), BLS (macro), Alternative.me (sentiment)
- **Database**: MongoDB (signals, paper positions, alerts, trade history)

## User Personas
1. **Quantitative Trader**: Needs robust walk-forward optimization, PF > 1.7
2. **Signal Follower**: Needs real-time signal alerts with confidence scores
3. **Risk Manager**: Needs reliability scores, position sizing, execution gates

## Core Requirements (Static)
- 3-Window Robustness Engine (180 days, 3x60 windows)
- 5 Assets: BTC, ETH, SOL, BNB, ARB
- Strategy Leaderboard with Reliability Score
- Telegram Discovery and Alert History
- Paper Trading with Auto-Trade on Verdict
- ML Signal Filter (activates after 20+ trades)
- Economic Protection Layer (CPI, Unemployment)

## V4.4 "Sniper" — Implemented (March 9, 2026)
- Trend-Intensity Filter (ADX/EMA) with sniper/sniper_elite configs (ADX >= 28/30)
- Liquidity Sweep Entry with VPVR POC-ATR dynamic proximity
- Real-Time WebSocket /ws/signals for signal broadcasts
- Performance Sparklines with backtest P/L fallback
- Robustness 2.0 with dynamic reliability adjustment

## V4.5 "Institutional War Room" — Implemented (March 9, 2026)

### 1. BTC Correlation Gate — IMPLEMENTED
- Dual 1H+4H EMA 50/200 trend detection
- Regime classification: STRONG_UPTREND, BULLISH_MACRO, RECOVERY, NEUTRAL, BEARISH_MACRO, STRONG_DOWNTREND
- BLOCKS all altcoin LONG signals when BTC in STRONG_DOWNTREND (both 1H and 4H bearish)
- REDUCES altcoin confidence by 1.0 when 4H bearish but 1H neutral/bullish
- ADX normalization fixed (Wilder smoothing -> proper 0-100 scale)
- Cached for 60 seconds to avoid excessive API calls
- API: GET /api/analytics/btc-regime

### 2. Sentiment/Macro Hard-Gate — IMPLEMENTED
- Alternative.me Fear & Greed API integration (crypto-focused)
- F&G < 20 (Extreme Fear) → ALL trades BLOCKED
- F&G < 30 → Confidence reduced by 0.5 (warning level)
- Hardcoded FOMC 2026 schedule (8 meetings) → BLOCKS on meeting days
- Hardcoded CPI 2026 release schedule → BLOCKS within 1h of release (13:00-14:30 UTC)
- API: GET /api/analytics/sentiment-gate

### 3. Liquidation Proxy — IMPLEMENTED
- Swing level liquidity sweep detection (wick below/above → reclaim)
- +20% Signal Confidence boost for confirmed sweep zones
- Also checks proximity to detected liquidity pools (+10% boost)
- Integrated into auto_trade_on_verdict decision loop

### 4. Smart Position Sizer — IMPLEMENTED
- Formula: Position Size = (Equity * Risk%) / (Entry - StopLoss)
- Default: 1% risk per trade (institutional standard for Paper Trade trial)
- Adjustments: consecutive loss reduction (0.5x after 3 losses), volatility scaling, confidence scaling
- Caps: never exceed 3% risk, never below 0.2%, max 15% equity per position
- API: included in /api/war-room response

### 5. War Room UI (/war-room) — IMPLEMENTED
- Dedicated page accessible via sidebar navigation (orange accent)
- Shows ONLY assets meeting ROBUST 3/3 + PF > 1.7 criteria
- Signal Strength meters per asset: Trend Alignment, POC Proximity, Liquidity Status
- Composite score (weighted: 40% trend + 35% volume + 25% liquidity)
- Execution Gates panel: BTC Regime, Fear & Greed, FOMC/CPI warnings
- Risk config bar: Risk %, Max Open, F&G, GATES status indicator
- Live Signal Feed via /ws/signals WebSocket
- Sound chime for new sniper entries

### 6. Backend Stability — IMPROVED
- Optimizer yield frequency increased (every 5 configs with 10ms sleep)
- API endpoints responsive during optimization

## API Endpoints
- `GET /api/` — Health check
- `GET /api/analytics/strategy-leaderboard` — Full leaderboard with V4.4/V4.5 fields
- `GET /api/analytics/btc-regime` — BTC Correlation Gate status (V4.5)
- `GET /api/analytics/sentiment-gate` — Sentiment/Macro Hard-Gate status (V4.5)
- `GET /api/war-room` — War Room data (V4.5)
- `WS /ws/optimization` — Optimization progress
- `WS /ws/signals` — Real-time signal broadcasts

## Prioritized Backlog

### P0 (Critical)
- Monitor 30-day Paper Trading results — track PF improvements with sniper configs
- Verify execution gates actually prevent losses during adverse conditions

### P1 (High)
- Add War Room historical performance chart (equity curve)
- Add per-trade risk/reward visualization
- Implement trailing stop improvements for higher PF

### P2 (Medium)
- Multi-exchange fallback (Bybit, OKX)
- Custom alert thresholds per asset
- Automated daily/weekly performance reports

### Future/Backlog
- Full ML model ensemble (after 20+ trades accumulated)
- Strategy builder UI for custom configs
- Mobile-responsive War Room
- Risk parity portfolio allocation
