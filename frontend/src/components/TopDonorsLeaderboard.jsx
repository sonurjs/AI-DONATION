import { useEffect, useState } from "react";
import api from "../services/api";
import {
  Trophy,
  Award,
  Medal,
  Calendar,
  Sparkles,
  Users,
  ShieldCheck,
  CheckCircle2,
  Crown,
  Flame,
  Star
} from "lucide-react";

export default function TopDonorsLeaderboard() {
  const [activeTab, setActiveTab] = useState("all_time"); // "all_time" | "monthly"
  const [allTimeDonors, setAllTimeDonors] = useState([]);
  const [monthlyData, setMonthlyData] = useState({ month_name: "", donors: [] });
  const [loading, setLoading] = useState(true);

  const fetchLeaderboards = async () => {
    setLoading(true);
    try {
      const [allTimeRes, monthlyRes] = await Promise.all([
        api.get("rewards/top-donors/"),
        api.get("rewards/monthly-top-donors/")
      ]);
      setAllTimeDonors(allTimeRes.data || []);
      setMonthlyData(monthlyRes.data || { month_name: "", donors: [] });
    } catch (err) {
      console.error("Failed to load leaderboards:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboards();
  }, []);

  const currentList = activeTab === "all_time" ? allTimeDonors : monthlyData.donors;

  const getRankBadge = (rank) => {
    if (rank === 1) {
      return (
        <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-1 rounded-xl text-xs font-black shadow-xs">
          🥇 <span className="font-extrabold">#1 Gold</span>
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-800 border border-slate-300 px-2.5 py-1 rounded-xl text-xs font-black shadow-xs">
          🥈 <span className="font-extrabold">#2 Silver</span>
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-xl text-xs font-black shadow-xs">
          🥉 <span className="font-extrabold">#3 Bronze</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center h-7 w-7 rounded-xl bg-slate-100 text-slate-700 text-xs font-black">
        #{rank}
      </span>
    );
  };

  const getTierStyle = (tier) => {
    switch (tier) {
      case "Legend":
        return "bg-gradient-to-r from-amber-500 to-rose-500 text-white";
      case "Diamond":
        return "bg-cyan-50 text-cyan-700 border-cyan-200";
      case "Platinum":
        return "bg-teal-50 text-teal-700 border-teal-200";
      case "Gold":
        return "bg-amber-50 text-amber-800 border-amber-200";
      case "Silver":
        return "bg-slate-100 text-slate-700 border-slate-200";
      default:
        return "bg-amber-50 text-amber-700 border-amber-100";
    }
  };

  return (
    <div className="rounded-3xl bg-white p-6 md:p-8 shadow-xl shadow-black/5 border border-slate-100 space-y-6 animate-fadeIn">
      {/* Header with Title and Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl md:text-2xl font-black text-[#1b263b] tracking-tight flex items-center gap-2">
              <Trophy className="text-amber-500" size={26} /> Top 10 Donors Leaderboard
            </h2>
            <span className="rounded-full bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
              Live Standings
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            "Donate with Heart. Deliver Impact. Rise on the Leaderboard."
          </p>
        </div>

        {/* Tab Toggle */}
        <div className="flex items-center bg-slate-100 p-1 rounded-2xl self-start sm:self-auto">
          <button
            onClick={() => setActiveTab("all_time")}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === "all_time"
                ? "bg-white text-[#1b263b] shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Trophy size={14} className={activeTab === "all_time" ? "text-amber-500" : ""} />
            <span>All-Time Top 10</span>
          </button>
          <button
            onClick={() => setActiveTab("monthly")}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === "monthly"
                ? "bg-white text-[#1b263b] shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Calendar size={14} className={activeTab === "monthly" ? "text-indigo-500" : ""} />
            <span>{monthlyData.month_name || "Monthly"}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-slate-400 font-medium animate-pulse">
          Loading verified community standings...
        </div>
      ) : currentList.length === 0 ? (
        <div className="py-16 text-center flex flex-col items-center justify-center">
          <div className="h-14 w-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
            <Trophy size={28} />
          </div>
          <h4 className="text-sm font-black text-slate-700">No donor points recorded yet</h4>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">
            Complete your scheduled donation pickups to earn points and be the first on the leaderboard!
          </p>
        </div>
      ) : (
        /* Full Structured List-Wise View */
        <div className="bg-[#f8fafc] rounded-2xl border border-slate-100 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/90 text-[10px] uppercase font-black tracking-wider text-slate-500 border-b border-slate-200/80">
                  <th className="py-4 px-5 w-24 text-center">Rank</th>
                  <th className="py-4 px-5">Donor</th>
                  <th className="py-4 px-5">Rank Tier</th>
                  <th className="py-4 px-5">Fun Tagline</th>
                  <th className="py-4 px-5 text-center">Completed Deliveries</th>
                  <th className="py-4 px-5 text-right">Total Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150 text-xs">
                {currentList.map((d) => (
                  <tr
                    key={d.rank}
                    className={`hover:bg-white transition duration-150 ${
                      d.rank === 1
                        ? "bg-amber-50/40 font-bold"
                        : d.rank === 2
                        ? "bg-slate-50/70"
                        : d.rank === 3
                        ? "bg-amber-50/20"
                        : ""
                    }`}
                  >
                    {/* Rank Badge */}
                    <td className="py-4 px-5 text-center font-black">
                      {getRankBadge(d.rank)}
                    </td>

                    {/* Donor Username & Avatar */}
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`h-9 w-9 rounded-xl flex items-center justify-center font-black text-xs shadow-xs ${
                            d.rank === 1
                              ? "bg-gradient-to-tr from-amber-400 to-yellow-300 text-amber-950 ring-2 ring-amber-300"
                              : d.rank === 2
                              ? "bg-slate-200 text-slate-800 ring-2 ring-slate-300"
                              : d.rank === 3
                              ? "bg-amber-100 text-amber-800 ring-2 ring-amber-200"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {d.username.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <span className="font-extrabold text-slate-900 text-sm block">
                            {d.username}
                          </span>
                          {d.rank === 1 && (
                            <span className="text-[10px] text-amber-700 font-bold flex items-center gap-1">
                              👑 Leaderboard Leader
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Rank Tier Chip */}
                    <td className="py-4 px-5">
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-xl text-xs font-black border ${getTierStyle(
                          d.rank_tier
                        )}`}
                      >
                        <span>{d.icon}</span>
                        <span>{d.rank_tier}</span>
                      </span>
                    </td>

                    {/* Fun Tagline */}
                    <td className="py-4 px-5">
                      <span className="text-xs font-semibold text-slate-600 italic">
                        "{d.tagline}"
                      </span>
                    </td>

                    {/* Completed Deliveries */}
                    <td className="py-4 px-5 text-center">
                      <span className="inline-flex items-center gap-1 font-extrabold text-emerald-600 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg">
                        <CheckCircle2 size={13} />
                        <span>{d.completed_deliveries}</span>
                      </span>
                    </td>

                    {/* Reward Points */}
                    <td className="py-4 px-5 text-right">
                      <span className="text-sm font-black text-amber-600 tabular-nums">
                        ⭐ {d.reward_points}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
