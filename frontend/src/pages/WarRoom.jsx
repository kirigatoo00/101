import { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import { cn } from "@/lib/utils";
import {
  Crosshair, Shield, ShieldCheck, TrendingUp, TrendingDown, Volume2,
  VolumeX, Zap, Wifi, WifiOff, RefreshCw, AlertTriangle, Lock,
  Activity, BarChart3, Target, ArrowUp, ArrowDown, Minus, Crown
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const WS_URL = process.env.REACT_APP_BACKEND_URL?.replace("https://", "wss://").replace("http://", "ws://");

function SignalMeter({ label, score, icon: Icon, detail }) {
  const color = score >= 75 ? "#00FF94" : score >= 50 ? "#FFD600" : score >= 25 ? "#FF8C00" : "#FF0055";
  return (
    <div className="flex items-center gap-2 py-1.5" data-testid={`meter-${label.toLowerCase().replace(/\s/g,'-')}`}>
      <Icon className="h-3.5 w-3.5 flex-shrink-0" style={{ color }} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5">
          <span className="text-[10px] font-mono text-[#A1A1AA] uppercase tracking-wider">{label}</span>
          <span className="text-[10px] font-mono font-bold" style={{ color }}>{score}%</span>
        </div>
        <div className="h-1 bg-[#1c1c1e] rounded-full overflow-hidden">
          <div
            className="h-full rounded-full"
            style={{
              width: `${Math.min(score, 100)}%`,
              backgroundColor: color,
              transition: "width 0.8s ease-out"
            }}
          />
        </div>
        {detail && <p className="text-[8px] text-[#555] mt-0.5 truncate">{detail}</p>}
      </div>
    </div>
  );
}

function EliteAssetCard({ asset }) {
  const ss = asset.signal_strength || {};
  const trend = ss.trend || {};
  const vpoc = ss.volume_poc || {};
  const liq = ss.liquidity || {};
  const composite = ss.composite || 0;

  const compositeColor = composite >= 75 ? "#00FF94" : composite >= 50 ? "#FFD600" : composite >= 25 ? "#FF8C00" : "#FF0055";
  const dirIcon = trend.direction === "BULL" ? ArrowUp : trend.direction === "BEAR" ? ArrowDown : Minus;
  const dirColor = trend.direction === "BULL" ? "#00FF94" : trend.direction === "BEAR" ? "#FF0055" : "#555";

  return (
    <div
      className="p-4 bg-[#0a0a0a] border border-[#1c1c1e] rounded-lg hover:border-[#00FF94]/20 transition-all duration-300"
      style={{ animation: "fadeSlideIn 0.5s ease-out both" }}
      data-testid={`elite-card-${asset.symbol}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Crown className="h-4 w-4 text-[#FFD600]" />
          <span className="font-mono font-bold text-white text-lg">{asset.symbol.replace("USDT","")}</span>
          <span className="text-[#555] text-xs">/USD</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-[#00FF94]/15 text-[#00FF94] border-[#00FF94]/30 text-[10px]">
            <ShieldCheck className="h-2.5 w-2.5 mr-0.5" /> ROBUST 3/3
          </Badge>
          <span className="font-mono text-sm font-bold" style={{ color: compositeColor }}>
            {composite}
          </span>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-4 gap-2 mb-3 text-center">
        <div>
          <p className="text-[8px] text-[#555] font-mono uppercase">WR</p>
          <p className={cn("text-sm font-bold font-mono", asset.win_rate >= 55 ? "text-[#00FF94]" : "text-[#FFD600]")}>
            {asset.win_rate}%
          </p>
        </div>
        <div>
          <p className="text-[8px] text-[#555] font-mono uppercase">PF</p>
          <p className={cn("text-sm font-bold font-mono", asset.profit_factor >= 1.7 ? "text-[#00FF94]" : "text-[#FFD600]")}>
            {asset.profit_factor?.toFixed(2)}
          </p>
        </div>
        <div>
          <p className="text-[8px] text-[#555] font-mono uppercase">P/L</p>
          <p className={cn("text-sm font-bold font-mono", asset.total_pl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]")}>
            ${asset.total_pl?.toFixed(0)}
          </p>
        </div>
        <div>
          <p className="text-[8px] text-[#555] font-mono uppercase">Trades</p>
          <p className="text-sm font-bold font-mono text-white">{asset.total_trades}</p>
        </div>
      </div>

      {/* Signal Strength Meters */}
      <div className="space-y-0.5">
        <SignalMeter
          label="Trend Alignment"
          score={trend.score || 0}
          icon={dirIcon}
          detail={`ADX ${trend.adx || 0} | EMA50/200 ${trend.aligned ? "Aligned" : "Divergent"}`}
        />
        <SignalMeter
          label="POC Proximity"
          score={vpoc.score || 0}
          icon={BarChart3}
          detail={vpoc.poc_price ? `POC $${vpoc.poc_price} | ${vpoc.distance_atr?.toFixed(1)} ATR` : "No POC data"}
        />
        <SignalMeter
          label="Liquidity Status"
          score={liq.score || 0}
          icon={Activity}
          detail={liq.is_hunt_zone ? liq.reasons?.[0] || "Hunt zone detected" : "No sweep detected"}
        />
      </div>

      {/* Config */}
      <p className="text-[8px] text-[#555] mt-2 font-mono truncate" title={asset.config_name}>
        {asset.config_name}
      </p>
    </div>
  );
}

function GateStatusPanel({ btcRegime, sentimentGate }) {
  const btc = btcRegime || {};
  const sent = sentimentGate || {};
  const fgValue = sent.fear_greed_value ?? 50;
  const fgColor = fgValue >= 60 ? "#00FF94" : fgValue >= 40 ? "#FFD600" : fgValue >= 20 ? "#FF8C00" : "#FF0055";

  const btcRegimeColor = {
    STRONG_UPTREND: "#00FF94", BULLISH_MACRO: "#00FF94",
    RECOVERY: "#FFD600", NEUTRAL: "#A1A1AA",
    BEARISH_MACRO: "#FF8C00", STRONG_DOWNTREND: "#FF0055",
  }[btc.regime] || "#555";

  return (
    <div className="p-4 bg-[#0a0a0a] border border-[#1c1c1e] rounded-lg" data-testid="gate-status-panel">
      <h3 className="text-[10px] font-mono text-[#A1A1AA] uppercase tracking-wider mb-3 flex items-center gap-1.5">
        <Shield className="h-3 w-3" /> Execution Gates
      </h3>

      {/* BTC Correlation Gate */}
      <div className="mb-3 pb-3 border-b border-[#1c1c1e]">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-mono text-[#555]">BTC REGIME</span>
          <span className="text-xs font-mono font-bold" style={{ color: btcRegimeColor }}>
            {btc.regime || "LOADING"}
          </span>
        </div>
        <div className="flex items-center justify-between text-[9px] font-mono text-[#555]">
          <span>1H: {btc.details?.["1h_trend"] || "-"}</span>
          <span>4H: {btc.details?.["4h_trend"] || "-"}</span>
          <span>ADX: {btc.adx_1h || "-"}</span>
        </div>
        {btc.block_altcoin_longs && (
          <div className="mt-1 flex items-center gap-1 text-[9px] font-mono text-[#FF0055]">
            <Lock className="h-3 w-3" /> ALTCOIN LONGS BLOCKED
          </div>
        )}
        {btc.btc_price > 0 && (
          <p className="text-[9px] font-mono text-[#555] mt-1">BTC: ${btc.btc_price?.toLocaleString()}</p>
        )}
      </div>

      {/* Sentiment Gate */}
      <div className="mb-3 pb-3 border-b border-[#1c1c1e]">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-mono text-[#555]">FEAR & GREED</span>
          <div className="flex items-center gap-1.5">
            <div className="w-8 h-2 bg-[#1c1c1e] rounded-full overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${fgValue}%`, backgroundColor: fgColor }} />
            </div>
            <span className="text-xs font-mono font-bold" style={{ color: fgColor }}>{fgValue}</span>
          </div>
        </div>
        <p className="text-[9px] font-mono text-[#555]">{sent.fear_greed_class || "Loading"}</p>
        {sent.block && (
          <div className="mt-1 flex items-center gap-1 text-[9px] font-mono text-[#FF0055]">
            <Lock className="h-3 w-3" /> ALL TRADING BLOCKED (Extreme Fear)
          </div>
        )}
      </div>

      {/* Gate Reasons */}
      {sent.reasons?.length > 0 && (
        <div>
          <p className="text-[9px] font-mono text-[#555] mb-1">ACTIVE WARNINGS:</p>
          {sent.reasons.map((r, i) => (
            <p key={i} className="text-[8px] font-mono text-[#FF8C00] mb-0.5">{r}</p>
          ))}
        </div>
      )}
    </div>
  );
}

function LiveSignalFeed({ signals, wsConnected }) {
  if (!signals || signals.length === 0) {
    return (
      <div className="p-4 bg-[#0a0a0a] border border-[#1c1c1e] rounded-lg" data-testid="war-room-signal-feed">
        <div className="flex items-center gap-1.5 mb-2">
          <Zap className="h-3 w-3 text-[#FF6B00]" />
          <span className="text-[10px] font-mono text-[#FF6B00] uppercase tracking-wider">Sniper Entries</span>
          <span className={cn("ml-auto text-[9px] font-mono", wsConnected ? "text-[#00FF94]" : "text-[#555]")}>
            {wsConnected ? "LIVE" : "OFFLINE"}
          </span>
        </div>
        <p className="text-[10px] text-[#555] text-center py-4 font-mono">Waiting for signals...</p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-[#0a0a0a] border border-[#1c1c1e] rounded-lg" data-testid="war-room-signal-feed">
      <div className="flex items-center gap-1.5 mb-2">
        <Zap className="h-3 w-3 text-[#FF6B00]" />
        <span className="text-[10px] font-mono text-[#FF6B00] uppercase tracking-wider">Sniper Entries</span>
        <span className={cn("ml-auto text-[9px] font-mono flex items-center gap-1",
          wsConnected ? "text-[#00FF94]" : "text-[#555]"
        )}>
          {wsConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
          {wsConnected ? "LIVE" : "OFFLINE"}
        </span>
      </div>
      <div className="space-y-1.5">
        {signals.slice(0, 5).map((sig, idx) => (
          <div
            key={idx}
            className="flex items-center gap-2 text-[10px] font-mono p-1.5 bg-[#111] rounded"
            style={{ animation: `signalSlideIn 0.3s ease-out ${idx * 0.1}s both` }}
          >
            <span className={cn(
              "w-12 text-center px-1 py-0.5 rounded-[2px] font-bold text-[9px]",
              sig.direction === "LONG" ? "bg-[#00FF94]/10 text-[#00FF94]" :
              sig.direction === "SHORT" ? "bg-[#FF0055]/10 text-[#FF0055]" :
              "bg-[#555]/10 text-[#555]"
            )}>
              {sig.direction || sig.verdict || "SIG"}
            </span>
            <span className="text-white font-bold">{(sig.symbol || "").replace("USDT", "")}</span>
            {sig.entry_price && <span className="text-[#555]">${typeof sig.entry_price === 'number' ? sig.entry_price.toFixed(2) : sig.entry_price}</span>}
            {sig.confidence && <span className="text-[#FFD600]">{sig.confidence}/10</span>}
            {sig.timestamp && (
              <span className="text-[#333] ml-auto">{new Date(sig.timestamp).toLocaleTimeString()}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function WarRoom() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);
  const [liveSignals, setLiveSignals] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem("smi-sound-enabled") === "true");
  const wsRef = useRef(null);
  const audioRef = useRef(null);

  const fetchWarRoom = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/war-room`);
      setData(res.data);
    } catch (e) { /* silent */ }
    finally { setLoading(false); }
  }, []);

  const playChime = useCallback(() => {
    try {
      if (!audioRef.current) audioRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audioRef.current;
      const now = ctx.currentTime;
      [880, 1108.73, 1318.51].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, now + i * 0.12);
        gain.gain.linearRampToValueAtTime(0.25, now + i * 0.12 + 0.04);
        gain.gain.linearRampToValueAtTime(0, now + i * 0.12 + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.12);
        osc.stop(now + i * 0.12 + 0.4);
      });
    } catch (e) { /* audio not available */ }
  }, []);

  // WebSocket for /ws/signals
  useEffect(() => {
    if (!WS_URL) return;
    let reconnectTimeout;
    const connect = () => {
      try {
        const ws = new WebSocket(`${WS_URL}/ws/signals`);
        wsRef.current = ws;
        ws.onopen = () => {
          setWsConnected(true);
          const ping = setInterval(() => { if (ws.readyState === WebSocket.OPEN) ws.send("ping"); }, 15000);
          ws._ping = ping;
        };
        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === "new_signal") {
              setLiveSignals(prev => [msg.data, ...prev].slice(0, 10));
              if (soundEnabled) {
                playChime();
                toast(`SNIPER: ${msg.data.direction} ${(msg.data.symbol||"").replace("USDT","")} @ $${msg.data.entry_price}`, {
                  description: `Confidence: ${msg.data.confidence}/10`,
                  duration: 8000,
                });
              }
            }
            if (msg.type === "trade_opened" || msg.type === "trade_closed") {
              setLiveSignals(prev => [{ ...msg.data, _event: msg.type }, ...prev].slice(0, 10));
            }
            if (msg.type === "signal_history" && Array.isArray(msg.data)) {
              setLiveSignals(msg.data.slice(0, 10));
            }
          } catch (e) { /* parse error */ }
        };
        ws.onclose = () => {
          setWsConnected(false);
          if (ws._ping) clearInterval(ws._ping);
          reconnectTimeout = setTimeout(connect, 5000);
        };
        ws.onerror = () => ws.close();
      } catch (e) { /* connection error */ }
    };
    connect();
    return () => {
      clearTimeout(reconnectTimeout);
      if (wsRef.current) {
        if (wsRef.current._ping) clearInterval(wsRef.current._ping);
        wsRef.current.close();
      }
    };
  }, [soundEnabled, playChime]);

  useEffect(() => {
    fetchWarRoom();
    const interval = setInterval(fetchWarRoom, 15000);
    return () => clearInterval(interval);
  }, [fetchWarRoom]);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    localStorage.setItem("smi-sound-enabled", String(next));
  };

  const elite = data?.elite_assets || [];
  const monitoring = data?.monitoring_assets || [];
  const account = data?.account || {};

  return (
    <div className="space-y-4" data-testid="war-room-page">
      {/* Animations */}
      <style>{`
        @keyframes fadeSlideIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes signalSlideIn { from { opacity: 0; transform: translateX(-12px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes pulseBorder { 0%, 100% { border-color: rgba(0,255,148,0.1); } 50% { border-color: rgba(0,255,148,0.3); } }
      `}</style>

      {/* Header */}
      <div className="smi-card p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#FF6B00]/10 rounded">
              <Crosshair className="h-5 w-5 text-[#FF6B00]" />
            </div>
            <div>
              <h1 className="font-mono text-base font-bold text-white uppercase tracking-wider flex items-center gap-2">
                War Room
                <span className="text-[10px] text-[#FF6B00] font-normal">V4.5</span>
              </h1>
              <p className="text-[10px] text-[#555] font-mono">Institutional Execution Center — ROBUST 3/3 + PF &gt; 1.7 Only</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[9px] font-mono text-[#555]">ACCOUNT</p>
              <p className="text-sm font-mono font-bold text-white">${account.balance?.toLocaleString() || "0"}</p>
              <p className={cn("text-[9px] font-mono", (account.total_pnl || 0) >= 0 ? "text-[#00FF94]" : "text-[#FF0055]")}>
                {(account.total_pnl || 0) >= 0 ? "+" : ""}${(account.total_pnl || 0).toFixed(2)} | WR: {account.win_rate || 0}%
              </p>
            </div>
            <Button variant="ghost" size="icon" onClick={toggleSound}
              className={cn("h-8 w-8", soundEnabled ? "text-[#00FF94]" : "text-[#555]")}
              data-testid="war-room-sound-toggle"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </Button>
            <Button variant="ghost" size="icon" onClick={fetchWarRoom}
              className="h-8 w-8 text-[#A1A1AA] hover:text-[#00FF94]"
              data-testid="war-room-refresh"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </Button>
          </div>
        </div>
      </div>

      {/* Risk Config Bar */}
      <div className="flex items-center gap-4 px-4 py-2 bg-[#0a0a0a] border border-[#1c1c1e] rounded text-[9px] font-mono text-[#555]">
        <span>Risk: <span className="text-white">{data?.risk_config?.risk_per_trade || 1}%</span>/trade</span>
        <span>Max Open: <span className="text-white">{data?.risk_config?.max_open_trades || 3}</span></span>
        <span>Open Now: <span className="text-white">{data?.open_positions || 0}</span></span>
        <span>F&G: <span style={{ color: (data?.sentiment_gate?.fear_greed_value || 50) < 20 ? "#FF0055" : "#FFD600" }}>
          {data?.sentiment_gate?.fear_greed_value || "-"}</span>
        </span>
        <span className="ml-auto">
          {data?.sentiment_gate?.block ? (
            <span className="text-[#FF0055] flex items-center gap-1"><Lock className="h-3 w-3" /> GATES LOCKED</span>
          ) : data?.btc_regime?.block_altcoin_longs ? (
            <span className="text-[#FF8C00] flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> ALT LONGS BLOCKED</span>
          ) : (
            <span className="text-[#00FF94] flex items-center gap-1"><ShieldCheck className="h-3 w-3" /> GATES CLEAR</span>
          )}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Elite Assets */}
        <div className="lg:col-span-2 space-y-4">
          {/* Elite Section */}
          <div className="smi-card p-4">
            <div className="flex items-center gap-2 mb-3">
              <Target className="h-4 w-4 text-[#00FF94]" />
              <h2 className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                Elite Setups ({elite.length})
              </h2>
              <span className="text-[8px] text-[#555] font-mono">ROBUST 3/3 + PF &gt; 1.7</span>
            </div>

            {elite.length === 0 ? (
              <div className="text-center py-8 text-[#555]" data-testid="no-elite-assets">
                <Crosshair className="h-8 w-8 mx-auto mb-2 text-[#333]" />
                <p className="text-xs font-mono">No assets meet elite criteria yet</p>
                <p className="text-[10px] font-mono text-[#333] mt-1">Waiting for ROBUST 3/3 with PF &gt; 1.7</p>
                <p className="text-[9px] font-mono text-[#333] mt-1">Optimizer is scanning 1242+ configurations...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="elite-assets-grid">
                {elite.map(asset => (
                  <EliteAssetCard key={asset.symbol} asset={asset} />
                ))}
              </div>
            )}
          </div>

          {/* Monitoring Section */}
          {monitoring.length > 0 && (
            <div className="smi-card p-4">
              <div className="flex items-center gap-2 mb-3">
                <Activity className="h-4 w-4 text-[#FFD600]" />
                <h2 className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                  Monitoring ({monitoring.length})
                </h2>
                <span className="text-[8px] text-[#555] font-mono">2/3+ or PF &gt; 1.5</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[10px] font-mono">
                  <thead>
                    <tr className="border-b border-[#1c1c1e] text-[#555]">
                      <th className="py-1.5 text-left">Asset</th>
                      <th className="py-1.5 text-center">Status</th>
                      <th className="py-1.5 text-right">WR%</th>
                      <th className="py-1.5 text-right">PF</th>
                      <th className="py-1.5 text-right">P/L</th>
                      <th className="py-1.5 text-right">Reliability</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monitoring.map(a => (
                      <tr key={a.symbol} className="border-b border-[#1c1c1e]/50 hover:bg-[#111]" data-testid={`monitoring-row-${a.symbol}`}>
                        <td className="py-1.5 font-bold text-white">{a.symbol.replace("USDT","")}/USD</td>
                        <td className="py-1.5 text-center">
                          <span className={cn("px-1.5 py-0.5 rounded-[2px] text-[8px]",
                            a.is_robust ? "bg-[#00FF94]/10 text-[#00FF94]" : "bg-[#FFD600]/10 text-[#FFD600]"
                          )}>
                            {a.status}
                          </span>
                        </td>
                        <td className="py-1.5 text-right">{a.win_rate}%</td>
                        <td className={cn("py-1.5 text-right", a.profit_factor >= 1.5 ? "text-[#00FF94]" : "text-[#FFD600]")}>
                          {a.profit_factor?.toFixed(2)}
                        </td>
                        <td className={cn("py-1.5 text-right", a.total_pl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]")}>
                          ${a.total_pl?.toFixed(0)}
                        </td>
                        <td className="py-1.5 text-right">{a.reliability_score}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="space-y-4">
          <GateStatusPanel btcRegime={data?.btc_regime} sentimentGate={data?.sentiment_gate} />
          <LiveSignalFeed signals={liveSignals} wsConnected={wsConnected} />
        </div>
      </div>
    </div>
  );
}
