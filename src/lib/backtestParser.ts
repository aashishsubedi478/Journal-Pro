import { BacktestImportRow, Trade, TradeDirection, SessionType, TimeFrame } from "../types";

export function parseBacktestText(
  rawText: string,
  targetAccountId: string,
  accountRiskDollar = 1000
): { rows: BacktestImportRow[]; errors: string[] } {
  const errors: string[] = [];
  const rows: BacktestImportRow[] = [];

  if (!rawText || !rawText.trim()) {
    return { rows, errors: ["No data provided to parse."] };
  }

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { rows, errors: ["Content was empty."] };
  }

  // Detect delimiter: comma, tab, pipe, or semicolon
  const firstLine = lines[0];
  let delimiter = ",";
  if (firstLine.includes("\t")) {
    delimiter = "\t";
  } else if (firstLine.includes("|")) {
    delimiter = "|";
  } else if (firstLine.includes(";") && !firstLine.includes(",")) {
    delimiter = ";";
  }

  // Check if first line is a header
  const lowerFirst = firstLine.toLowerCase();
  const hasHeader =
    lowerFirst.includes("date") ||
    lowerFirst.includes("symbol") ||
    lowerFirst.includes("ticker") ||
    lowerFirst.includes("direction") ||
    lowerFirst.includes("type") ||
    lowerFirst.includes("profit") ||
    lowerFirst.includes("r_multiple") ||
    lowerFirst.includes("result") ||
    lowerFirst.includes("strategy");

  let startIndex = hasHeader ? 1 : 0;
  let headerMap: Record<string, number> = {};

  if (hasHeader) {
    const rawHeaders = splitLine(firstLine, delimiter).map((h) =>
      h.toLowerCase().trim().replace(/["'_]/g, "")
    );
    rawHeaders.forEach((h, idx) => {
      if (h.includes("date") || h === "time" || h === "entrytime") headerMap["date"] = idx;
      else if (h.includes("sym") || h === "ticker" || h === "asset" || h === "instrument") headerMap["symbol"] = idx;
      else if (h.includes("dir") || h === "type" || h === "side") headerMap["direction"] = idx;
      else if (h.includes("rmult") || h === "r" || h === "rr" || h.includes("multiple")) headerMap["rMultiple"] = idx;
      else if (h.includes("pnl") || h.includes("profit") || h === "pl") headerMap["pnl"] = idx;
      else if (h.includes("outc") || h.includes("res") || h === "winloss") headerMap["outcome"] = idx;
      else if (h.includes("strat") || h.includes("setup") || h === "playbook") headerMap["strategy"] = idx;
      else if (h.includes("entry") && !h.includes("time") && !h.includes("date")) headerMap["entryPrice"] = idx;
      else if (h.includes("exit") && !h.includes("time") && !h.includes("date")) headerMap["exitPrice"] = idx;
      else if (h === "sl" || h.includes("stop")) headerMap["stopLoss"] = idx;
      else if (h === "tp" || h.includes("target")) headerMap["takeProfit"] = idx;
      else if (h.includes("note") || h.includes("comment") || h.includes("reason")) headerMap["notes"] = idx;
      else if (h.includes("session")) headerMap["session"] = idx;
      else if (h.includes("tf") || h.includes("timeframe")) headerMap["timeframe"] = idx;
    });
  }

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i];
    if (!line || line.startsWith("#")) continue;

    const parts = splitLine(line, delimiter);
    if (parts.length < 2) continue;

    try {
      let date = new Date().toISOString().split("T")[0];
      let symbol = "NQ";
      let direction: TradeDirection = "LONG";
      let rMultiple = 0;
      let pnl: number | undefined = undefined;
      let strategyName = "ICT Price Action";
      let notes = "";
      let entryPrice: number | undefined = undefined;
      let exitPrice: number | undefined = undefined;
      let stopLoss: number | undefined = undefined;
      let takeProfit: number | undefined = undefined;
      let session: SessionType = "NY AM";
      let timeframe: TimeFrame = "5m";

      if (hasHeader && Object.keys(headerMap).length >= 2) {
        if (headerMap["date"] !== undefined && parts[headerMap["date"]]) {
          date = cleanDate(parts[headerMap["date"]]);
        }
        if (headerMap["symbol"] !== undefined && parts[headerMap["symbol"]]) {
          symbol = parts[headerMap["symbol"]].toUpperCase().trim();
        }
        if (headerMap["direction"] !== undefined && parts[headerMap["direction"]]) {
          direction = cleanDirection(parts[headerMap["direction"]]);
        }
        if (headerMap["rMultiple"] !== undefined && parts[headerMap["rMultiple"]]) {
          rMultiple = parseCleanNumber(parts[headerMap["rMultiple"]]);
        }
        if (headerMap["pnl"] !== undefined && parts[headerMap["pnl"]]) {
          pnl = parseCleanNumber(parts[headerMap["pnl"]]);
        }
        if (headerMap["strategy"] !== undefined && parts[headerMap["strategy"]]) {
          strategyName = parts[headerMap["strategy"]].trim();
        }
        if (headerMap["entryPrice"] !== undefined && parts[headerMap["entryPrice"]]) {
          entryPrice = parseCleanNumber(parts[headerMap["entryPrice"]]);
        }
        if (headerMap["exitPrice"] !== undefined && parts[headerMap["exitPrice"]]) {
          exitPrice = parseCleanNumber(parts[headerMap["exitPrice"]]);
        }
        if (headerMap["stopLoss"] !== undefined && parts[headerMap["stopLoss"]]) {
          stopLoss = parseCleanNumber(parts[headerMap["stopLoss"]]);
        }
        if (headerMap["takeProfit"] !== undefined && parts[headerMap["takeProfit"]]) {
          takeProfit = parseCleanNumber(parts[headerMap["takeProfit"]]);
        }
        if (headerMap["notes"] !== undefined && parts[headerMap["notes"]]) {
          notes = parts[headerMap["notes"]].trim();
        }
        if (headerMap["session"] !== undefined && parts[headerMap["session"]]) {
          session = cleanSession(parts[headerMap["session"]]);
        }
      } else {
        // Fallback positional parsing:
        // Case A: Date, Symbol, Direction, R-Multiple, [Strategy], [Notes]
        // Case B: Symbol, Direction, R-Multiple, [Notes]
        // Case C: Date, Symbol, R-Multiple, [Notes]
        const col0 = parts[0]?.trim();
        const col1 = parts[1]?.trim();
        const col2 = parts[2]?.trim();
        const col3 = parts[3]?.trim();
        const col4 = parts[4]?.trim();

        if (isLikelyDate(col0)) {
          date = cleanDate(col0);
          symbol = col1 ? col1.toUpperCase() : "NQ";
          direction = cleanDirection(col2);
          rMultiple = parseCleanNumber(col3);
          if (col4) strategyName = col4;
          if (parts[5]) notes = parts[5].trim();
        } else {
          symbol = col0 ? col0.toUpperCase() : "NQ";
          direction = cleanDirection(col1);
          rMultiple = parseCleanNumber(col2);
          if (col3) strategyName = col3;
          if (col4) notes = col4.trim();
        }
      }

      // If R is 0 but PnL is provided, compute R
      if (rMultiple === 0 && pnl !== undefined && pnl !== 0 && accountRiskDollar > 0) {
        rMultiple = Number((pnl / accountRiskDollar).toFixed(2));
      }

      // If PnL is not set, compute from R
      if (pnl === undefined && rMultiple !== 0) {
        pnl = Number((rMultiple * accountRiskDollar).toFixed(2));
      }

      const outcome: "WIN" | "LOSS" | "BE" =
        rMultiple > 0 ? "WIN" : rMultiple < 0 ? "LOSS" : "BE";

      rows.push({
        date,
        symbol: symbol.replace(/[^A-Z0-9/.-]/gi, ""),
        direction,
        rMultiple,
        pnl,
        outcome,
        strategyName,
        notes,
        entryPrice,
        exitPrice,
        stopLoss,
        takeProfit,
        session,
        timeframe,
      });
    } catch (e: any) {
      errors.push(`Line ${i + 1}: ${e.message || "Parse error"}`);
    }
  }

  return { rows, errors };
}

function splitLine(line: string, delimiter: string): string[] {
  // Respect quotes if CSV
  if (delimiter === ",") {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === delimiter && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  }
  return line.split(delimiter).map((s) => s.trim().replace(/^["']|["']$/g, ""));
}

function parseCleanNumber(str: string): number {
  if (!str) return 0;
  const cleaned = str.replace(/[^0-9.-]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

function cleanDirection(str: string): TradeDirection {
  if (!str) return "LONG";
  const s = str.toUpperCase();
  if (s.includes("SHORT") || s.includes("SELL") || s.startsWith("S") || s.includes("BEAR")) {
    return "SHORT";
  }
  return "LONG";
}

function cleanSession(str: string): SessionType {
  const s = str.toUpperCase();
  if (s.includes("LONDON")) return "London";
  if (s.includes("PM") || s.includes("AFTERNOON")) return "NY PM";
  if (s.includes("ASIA") || s.includes("TOKYO")) return "Asia";
  if (s.includes("PRE")) return "Pre-Market";
  return "NY AM";
}

function isLikelyDate(str: string): boolean {
  if (!str) return false;
  return /\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/.test(str) || /\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}/.test(str);
}

function cleanDate(str: string): string {
  if (!str) return new Date().toISOString().split("T")[0];
  try {
    const d = new Date(str.trim());
    if (!isNaN(d.getTime())) {
      return d.toISOString().split("T")[0];
    }
  } catch {}
  return new Date().toISOString().split("T")[0];
}

export function convertImportRowToTrade(
  row: BacktestImportRow,
  accountId: string,
  accountRiskDollar = 1000
): Partial<Trade> {
  const pnl =
    row.pnl !== undefined
      ? row.pnl
      : Number((row.rMultiple * accountRiskDollar).toFixed(2));

  return {
    accountId,
    symbol: row.symbol || "NQ",
    direction: row.direction || "LONG",
    assetClass: row.symbol.includes("USD") ? "forex" : row.symbol.includes("BTC") ? "crypto" : "futures",
    session: row.session || "NY AM",
    date: row.date || new Date().toISOString().split("T")[0],
    entryTime: "10:15",
    exitTime: "11:00",
    timeframe: row.timeframe || "5m",
    contractsOrLots: 1,
    entryPrice: row.entryPrice || 0,
    exitPrice: row.exitPrice || 0,
    stopLoss: row.stopLoss || 0,
    takeProfit: row.takeProfit || 0,
    pnl,
    pnlPercentage: Number(((pnl / (accountRiskDollar * 100)) * 100).toFixed(2)),
    rMultiple: row.rMultiple,
    commission: 4.5,
    riskedAmount: accountRiskDollar,
    strategyId: "",
    strategyName: row.strategyName || "ICT Silver Bullet",
    confluences: row.confluences || ["Liquidity Sweep", "Fair Value Gap", "Market Structure Shift"],
    marketCondition: "trending",
    preConfidence: 4,
    emotionalState: ["Discipline", "Calm"],
    mentalStateNotes: row.notes || "Backtested execution recorded from historical replay.",
    entryQuality: 4,
    exitQuality: 4,
    planFollowed: true,
    whatWentWell: "Executed cleanly according to backtesting protocol.",
    whatToImprove: "Continue logging sufficient sample sizes.",
    lessonsLearned: row.notes || "",
    screenshots: [],
    tags: ["Backtest", row.symbol, row.direction],
    isBacktest: true,
    createdAt: new Date().toISOString(),
  };
}

export const SAMPLE_BACKTEST_DATA = `Date,Symbol,Direction,R_Multiple,Strategy,Notes
2026-06-01,NQ,LONG,2.8,ICT Silver Bullet,Clean 10:00 AM NY open liquidity sweep into 5m FVG
2026-06-02,NQ,SHORT,-1.0,London Judas Swing,Aggressive entry before structure broke
2026-06-03,ES,LONG,3.2,ICT Silver Bullet,High of day target hit effortlessly (+3.2R)
2026-06-04,EURUSD,SHORT,2.1,London Judas Swing,Clean Asian high raid at 3:15 AM
2026-06-05,NQ,SHORT,-1.0,Opening Range Breakout,NFP choppy whip out
2026-06-08,NQ,LONG,2.5,ICT Silver Bullet,Rejection off 15m order block + VWAP
2026-06-09,ES,LONG,1.5,Opening Range Breakout,Took early partial at prior day high
2026-06-10,EURUSD,LONG,3.0,London Judas Swing,London low sweep reversal
2026-06-11,NQ,SHORT,-1.0,ICT Silver Bullet,False displacement; cut loss quickly
2026-06-12,NQ,LONG,4.0,ICT Silver Bullet,Huge expansion trade after CPI pullback
2026-06-15,ES,LONG,2.4,ICT Silver Bullet,Followed 5m displacement cleanly
2026-06-16,NQ,SHORT,0.0,Opening Range Breakout,Moved stop to breakeven after +1.5R
2026-06-17,EURUSD,SHORT,2.6,London Judas Swing,Clean drop into London close
2026-06-18,NQ,LONG,3.5,ICT Silver Bullet,10am Silver Bullet textbook setup
2026-06-19,NQ,SHORT,-1.0,Opening Range Breakout,Choppy Friday afternoon consolidation`;
