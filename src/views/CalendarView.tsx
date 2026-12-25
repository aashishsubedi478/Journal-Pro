import React, { useState, useMemo } from "react";
import { Trade, PropAccount } from "../types";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Eye,
  Clock,
  Layers,
} from "lucide-react";

interface CalendarViewProps {
  trades: Trade[];
  accounts: PropAccount[];
  selectedAccountId: string;
  onOpenTradeDetail: (trade: Trade) => void;
  theme: "dark" | "light";
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  trades,
  accounts,
  selectedAccountId,
  onOpenTradeDetail,
  theme,
}) => {
  // Current calendar month view state
  const [currentDate, setCurrentDate] = useState(() => {
    // Default to the month of the latest trade or current date
    if (trades.length > 0) {
      const latest = trades[0].date;
      return new Date(latest);
    }
    return new Date();
  });

  const [selectedDayTrades, setSelectedDayTrades] = useState<{
    dateStr: string;
    trades: Trade[];
  } | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  // Month navigation handlers
  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };
  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Group trades by date YYYY-MM-DD
  const tradesByDate = useMemo(() => {
    const map: Record<string, { trades: Trade[]; netPnL: number }> = {};
    trades.forEach((t) => {
      if (selectedAccountId !== "all" && t.accountId !== selectedAccountId) return;
      if (!map[t.date]) {
        map[t.date] = { trades: [], netPnL: 0 };
      }
      map[t.date].trades.push(t);
      map[t.date].netPnL += t.pnl - (t.commission || 0);
    });
    return map;
  }, [trades, selectedAccountId]);

  // Generate calendar grid days
  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay(); // 0 = Sun, 1 = Mon, ...

    const weeks: Array<Array<{
      dateNumber: number;
      dateStr: string;
      isCurrentMonth: boolean;
      data?: { trades: Trade[]; netPnL: number };
    }>> = [];

    let currentWeek: Array<{
      dateNumber: number;
      dateStr: string;
      isCurrentMonth: boolean;
      data?: { trades: Trade[]; netPnL: number };
    }> = [];

    // Fill preceding empty/prev month days
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const prevDateNum = prevMonthLastDay - i;
      const prevMonthStr = String(month === 0 ? 12 : month).padStart(2, "0");
      const prevYearStr = month === 0 ? year - 1 : year;
      const dateStr = `${prevYearStr}-${prevMonthStr}-${String(prevDateNum).padStart(2, "0")}`;

      currentWeek.push({
        dateNumber: prevDateNum,
        dateStr,
        isCurrentMonth: false,
        data: tradesByDate[dateStr],
      });
    }

    // Fill current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const monthStr = String(month + 1).padStart(2, "0");
      const dateStr = `${year}-${monthStr}-${String(d).padStart(2, "0")}`;

      currentWeek.push({
        dateNumber: d,
        dateStr,
        isCurrentMonth: true,
        data: tradesByDate[dateStr],
      });

      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    }

    // Fill next month days to complete last week
    if (currentWeek.length > 0) {
      let nextDateNum = 1;
      while (currentWeek.length < 7) {
        const nextMonthStr = String(month + 2 > 12 ? 1 : month + 2).padStart(2, "0");
        const nextYearStr = month + 2 > 12 ? year + 1 : year;
        const dateStr = `${nextYearStr}-${nextMonthStr}-${String(nextDateNum).padStart(2, "0")}`;

        currentWeek.push({
          dateNumber: nextDateNum,
          dateStr,
          isCurrentMonth: false,
          data: tradesByDate[dateStr],
        });
        nextDateNum++;
      }
      weeks.push(currentWeek);
    }

    return weeks;
  }, [year, month, tradesByDate]);

  // Compute month totals
  const monthStats = useMemo(() => {
    let totalPnL = 0;
    let greenDays = 0;
    let redDays = 0;
    let totalTrades = 0;

    (Object.entries(tradesByDate) as [string, { trades: Trade[]; netPnL: number }][]).forEach(([dateStr, d]) => {
      const [y, m] = dateStr.split("-").map(Number);
      if (y === year && m === month + 1) {
        totalPnL += d.netPnL;
        totalTrades += d.trades.length;
        if (d.netPnL > 0) greenDays += 1;
        else if (d.netPnL < 0) redDays += 1;
      }
    });

    return { totalPnL, greenDays, redDays, totalTrades };
  }, [tradesByDate, year, month]);

  const monthName = currentDate.toLocaleString("default", { month: "long" });

  return (
    <div className="space-y-5 pb-16 animate-in fade-in duration-200">
      {/* Top Banner & Month Selector */}
      <div
        className={`p-4 sm:p-5 rounded-lg border transition-colors ${
          theme === "dark"
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900 shadow-sm"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded flex items-center justify-center border ${
              theme === "dark"
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                : "bg-emerald-100 text-emerald-700 border-emerald-300"
            }`}>
              <CalendarIcon className="w-4 h-4" />
            </div>
            <div>
              <h1 className={`text-base sm:text-lg font-bold tracking-tight ${
                theme === "dark" ? "text-white" : "text-slate-900"
              }`}>
                P&L Performance Calendar
              </h1>
              <p className={`text-xs font-mono ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
                Daily heatmaps, consistency tracking, and execution breakdown
              </p>
            </div>
          </div>

          {/* Month Navigation & Controls */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={handlePrevMonth}
              className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                theme === "dark"
                  ? "bg-[#181818] hover:bg-slate-800 text-slate-300 border-slate-800"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className={`px-3 py-1.5 rounded-md border font-bold text-xs min-w-[130px] text-center font-mono ${
              theme === "dark"
                ? "bg-[#181818] border-slate-800 text-slate-200"
                : "bg-slate-100 border-slate-300 text-slate-800 font-bold"
            }`}>
              {monthName} {year}
            </div>
            <button
              onClick={handleNextMonth}
              className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                theme === "dark"
                  ? "bg-[#181818] hover:bg-slate-800 text-slate-300 border-slate-800"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
              }`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Month Stats Bar */}
        <div className={`grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4 pt-4 border-t text-xs ${
          theme === "dark" ? "border-slate-800" : "border-slate-200"
        }`}>
          <div className={`p-2.5 rounded-md border ${
            theme === "dark" ? "bg-[#0D0D0D] border-slate-800" : "bg-slate-50 border-slate-200"
          }`}>
            <div className={`text-[10px] font-semibold font-mono uppercase ${
              theme === "dark" ? "text-slate-400" : "text-slate-600"
            }`}>Month Net P&L</div>
            <div
              className={`text-base font-bold font-mono mt-0.5 ${
                monthStats.totalPnL >= 0
                  ? theme === "dark" ? "text-emerald-400" : "text-emerald-600 font-bold"
                  : theme === "dark" ? "text-rose-400" : "text-rose-600 font-bold"
              }`}
            >
              {monthStats.totalPnL >= 0 ? "+" : ""}${monthStats.totalPnL.toLocaleString()}
            </div>
          </div>

          <div className={`p-2.5 rounded-md border ${
            theme === "dark" ? "bg-[#0D0D0D] border-slate-800" : "bg-slate-50 border-slate-200"
          }`}>
            <div className={`text-[10px] font-semibold font-mono uppercase ${
              theme === "dark" ? "text-slate-400" : "text-slate-600"
            }`}>Green vs Red Days</div>
            <div className={`text-base font-bold font-mono mt-0.5 ${
              theme === "dark" ? "text-slate-200" : "text-slate-900"
            }`}>
              <span className={theme === "dark" ? "text-emerald-400" : "text-emerald-600 font-bold"}>{monthStats.greenDays}W</span> /{" "}
              <span className={theme === "dark" ? "text-rose-400" : "text-rose-600 font-bold"}>{monthStats.redDays}L</span>
            </div>
          </div>

          <div className={`p-2.5 rounded-md border ${
            theme === "dark" ? "bg-[#0D0D0D] border-slate-800" : "bg-slate-50 border-slate-200"
          }`}>
            <div className={`text-[10px] font-semibold font-mono uppercase ${
              theme === "dark" ? "text-slate-400" : "text-slate-600"
            }`}>Day Win Rate</div>
            <div className={`text-base font-bold font-mono mt-0.5 ${
              theme === "dark" ? "text-amber-400" : "text-amber-700 font-bold"
            }`}>
              {monthStats.greenDays + monthStats.redDays > 0
                ? Math.round(
                    (monthStats.greenDays / (monthStats.greenDays + monthStats.redDays)) * 100
                  )
                : 0}
              %
            </div>
          </div>

          <div className={`p-2.5 rounded-md border ${
            theme === "dark" ? "bg-[#0D0D0D] border-slate-800" : "bg-slate-50 border-slate-200"
          }`}>
            <div className={`text-[10px] font-semibold font-mono uppercase ${
              theme === "dark" ? "text-slate-400" : "text-slate-600"
            }`}>Total Month Executions</div>
            <div className={`text-base font-bold font-mono mt-0.5 ${
              theme === "dark" ? "text-cyan-400" : "text-cyan-700 font-bold"
            }`}>
              {monthStats.totalTrades} Trades
            </div>
          </div>
        </div>
      </div>

      {/* Calendar Grid Container */}
      <div
        className={`p-4 sm:p-5 rounded-lg border transition-colors ${
          theme === "dark"
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900 shadow-sm"
        }`}
      >
        {/* Days of week header */}
        <div className={`grid grid-cols-7 gap-1.5 sm:gap-2 mb-2 text-center text-[10px] font-bold uppercase tracking-wider font-mono ${
          theme === "dark" ? "text-slate-400" : "text-slate-600"
        }`}>
          <div>Sun</div>
          <div>Mon</div>
          <div>Tue</div>
          <div>Wed</div>
          <div>Thu</div>
          <div>Fri</div>
          <div>Sat</div>
        </div>

        {/* Calendar weeks */}
        <div className="space-y-1.5 sm:space-y-2">
          {calendarDays.map((week, wIdx) => {
            return (
              <div key={wIdx} className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {week.map((day, dIdx) => {
                  const hasTrades = day.data && day.data.trades.length > 0;
                  const allNoTrade =
                    hasTrades &&
                    day.data!.trades.every((t) => t.isNoTradeDay || t.entryType === "no_trade");
                  const isGreen = hasTrades && !allNoTrade && day.data!.netPnL > 0;
                  const isRed = hasTrades && !allNoTrade && day.data!.netPnL < 0;

                  return (
                    <div
                      key={dIdx}
                      onClick={() => {
                        if (hasTrades) {
                          setSelectedDayTrades({
                            dateStr: day.dateStr,
                            trades: day.data!.trades,
                          });
                        }
                      }}
                      className={`min-h-[80px] sm:min-h-[95px] p-2 rounded-md border transition-all flex flex-col justify-between ${
                        !day.isCurrentMonth
                          ? theme === "dark"
                            ? "opacity-25 bg-[#0A0A0A] border-slate-900"
                            : "opacity-30 bg-slate-100 border-slate-200"
                          : hasTrades
                          ? isGreen
                            ? theme === "dark"
                              ? "bg-emerald-950/20 border-emerald-500/30 hover:border-emerald-400 cursor-pointer"
                              : "bg-emerald-50 border-emerald-300 hover:border-emerald-500 cursor-pointer"
                            : isRed
                            ? theme === "dark"
                              ? "bg-rose-950/20 border-rose-500/30 hover:border-rose-400 cursor-pointer"
                              : "bg-rose-50 border-rose-300 hover:border-rose-500 cursor-pointer"
                            : theme === "dark"
                            ? "bg-[#181818] border-slate-800 hover:border-slate-700 cursor-pointer"
                            : "bg-slate-100 border-slate-300 hover:border-slate-400 cursor-pointer"
                          : theme === "dark"
                          ? "bg-[#0E0E0E] border-slate-800/80 hover:bg-[#151515]"
                          : "bg-slate-50/80 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-xs font-bold font-mono ${
                            !day.isCurrentMonth
                              ? theme === "dark" ? "text-slate-700" : "text-slate-400"
                              : theme === "dark" ? "text-slate-300" : "text-slate-700"
                          }`}
                        >
                          {day.dateNumber}
                        </span>

                        {hasTrades && (
                          <span className={`text-[9px] px-1 py-0.2 rounded font-mono border ${
                            allNoTrade
                              ? "bg-amber-950/30 text-amber-300 border-amber-500/30 font-bold"
                              : theme === "dark"
                              ? "bg-[#181818] text-slate-300 border-slate-800"
                              : "bg-white text-slate-700 border-slate-300"
                          }`}>
                            {allNoTrade ? "SIT-OUT" : `${day.data!.trades.length}T`}
                          </span>
                        )}
                      </div>

                      {hasTrades ? (
                        <div className="my-auto text-center">
                          <div
                            className={`text-xs sm:text-sm font-bold font-mono ${
                              allNoTrade
                                ? "text-amber-400"
                                : isGreen
                                ? theme === "dark" ? "text-emerald-400" : "text-emerald-700 font-bold"
                                : isRed
                                ? theme === "dark" ? "text-rose-400" : "text-rose-700 font-bold"
                                : theme === "dark" ? "text-slate-300" : "text-slate-800"
                            }`}
                          >
                            {allNoTrade
                              ? "No-Trade Log"
                              : `${day.data!.netPnL >= 0 ? "+" : ""}$${Math.round(day.data!.netPnL).toLocaleString()}`}
                          </div>
                          <div className={`text-[9px] font-mono mt-0.5 truncate ${
                            theme === "dark" ? "text-slate-400" : "text-slate-600 font-medium"
                          }`}>
                            {allNoTrade
                              ? day.data!.trades[0]?.noTradeReason || "Capital Preserved"
                              : day.data!.trades.map((t) => t.symbol).slice(0, 2).join(", ")}
                          </div>
                        </div>
                      ) : (
                        <div className={`text-center text-[10px] py-2 ${
                          theme === "dark" ? "text-slate-700" : "text-slate-400"
                        }`}>-</div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Day Trades Popup Drawer */}
      {selectedDayTrades && (
        <div className={`p-4 sm:p-5 rounded-lg border space-y-3 animate-in fade-in duration-150 ${
          theme === "dark"
            ? "border-slate-800 bg-[#111111] text-slate-100"
            : "border-slate-200 bg-white text-slate-900 shadow-sm"
        }`}>
          <div className={`flex items-center justify-between pb-2 border-b ${
            theme === "dark" ? "border-slate-800" : "border-slate-200"
          }`}>
            <div className="flex items-center gap-2">
              <CalendarIcon className={`w-4 h-4 ${theme === "dark" ? "text-emerald-400" : "text-emerald-600"}`} />
              <span className={`font-bold text-xs sm:text-sm font-mono ${
                theme === "dark" ? "text-slate-100" : "text-slate-900"
              }`}>
                Trades Executed on {selectedDayTrades.dateStr} ({selectedDayTrades.trades.length})
              </span>
            </div>
            <button
              onClick={() => setSelectedDayTrades(null)}
              className={`text-xs cursor-pointer ${
                theme === "dark" ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {selectedDayTrades.trades.map((t) => (
              <div
                key={t.id}
                onClick={() => onOpenTradeDetail(t)}
                className={`p-2.5 rounded-md border cursor-pointer space-y-1.5 transition-all text-xs ${
                  theme === "dark"
                    ? "bg-[#181818] border-slate-800 hover:border-emerald-500/50"
                    : "bg-slate-50 border-slate-200 hover:border-emerald-500 shadow-2xs"
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className={`font-bold font-mono ${
                    theme === "dark" ? "text-slate-200" : "text-slate-900"
                  }`}>
                    {t.symbol} ({t.direction})
                  </span>
                  <span
                    className={`font-mono font-bold ${
                      t.pnl >= 0
                        ? theme === "dark" ? "text-emerald-400" : "text-emerald-600"
                        : theme === "dark" ? "text-rose-400" : "text-rose-600"
                    }`}
                  >
                    {t.pnl >= 0 ? "+" : ""}${t.pnl.toLocaleString()}
                  </span>
                </div>
                <div className={`text-[11px] flex justify-between font-mono ${
                  theme === "dark" ? "text-slate-400" : "text-slate-600"
                }`}>
                  <span>
                    {t.session} • {t.entryTime}
                  </span>
                  <span className={`font-mono ${
                    theme === "dark" ? "text-amber-400" : "text-amber-700 font-bold"
                  }`}>{t.rMultiple}R</span>
                </div>
                <div className={`text-[10px] truncate ${
                  theme === "dark" ? "text-emerald-400" : "text-emerald-700 font-medium"
                }`}>{t.strategyName}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
