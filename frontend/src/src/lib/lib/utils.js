import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price, decimals = 2) {
  if (price === null || price === undefined) return "—";
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(price);
}

export function formatLargeNumber(num) {
  if (num === null || num === undefined) return "—";
  if (num >= 1e12) return (num / 1e12).toFixed(2) + "T";
  if (num >= 1e9) return (num / 1e9).toFixed(2) + "B";
  if (num >= 1e6) return (num / 1e6).toFixed(2) + "M";
  if (num >= 1e3) return (num / 1e3).toFixed(2) + "K";
  return num.toFixed(2);
}

export function formatPercentage(value, decimals = 2) {
  if (value === null || value === undefined) return "—";
  const sign = value >= 0 ? "+" : "";
  return sign + value.toFixed(decimals) + "%";
}

export function getPriceChangeClass(change) {
  if (change > 0) return "text-[#00FF94]";
  if (change < 0) return "text-[#FF0055]";
  return "text-[#A1A1AA]";
}

export function getSentimentClass(sentiment) {
  switch (sentiment?.toUpperCase()) {
    case "BULLISH":
      return "status-bullish";
    case "BEARISH":
      return "status-bearish";
    default:
      return "status-neutral";
  }
}

export function getIndicatorStatus(name, value) {
  switch (name) {
    case "rsi":
      if (value < 30) return { status: "oversold", sentiment: "bullish" };
      if (value > 70) return { status: "overbought", sentiment: "bearish" };
      return { status: "neutral", sentiment: "neutral" };
    case "macd":
      if (value?.histogram > 0) return { status: "bullish", sentiment: "bullish" };
      return { status: "bearish", sentiment: "bearish" };
    default:
      return { status: "neutral", sentiment: "neutral" };
  }
}
