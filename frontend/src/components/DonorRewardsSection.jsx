import { useEffect, useState } from "react";
import api from "../services/api";
import {
  Trophy,
  Award,
  Sparkles,
  CheckCircle2,
  TrendingUp,
  Flame,
  ArrowRight,
  ShieldCheck,
  Star
} from "lucide-react";

export default function DonorRewardsSection({ onOpenLeaderboard }) {
  const [rewardData, setRewardData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchRewardStatus = async () => {
    try {
      const res = await api.get("rewards/my-status/");
      setRewardData(res.data);
    } catch (err) {
      console.error("Failed to load reward status:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRewardStatus();
  }, []);

  if (loading) {
    return (
      <div className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5 border border-slate-100 animate-pulse">
        <div className="h-6 w-48 bg-slate-200 rounded-lg mb-4" />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="h-24 bg-slate-100 rounded-2xl" />
          <div className="h-24 bg-slate-100 rounded-2xl" />
          <div className="h-24 bg-slate-100 rounded-2xl" />
        </div>
      </div>
    );
  }

  const {
    reward_points = 0,
    completed_deliveries = 0,
    overall_rank = 1,
    rank_tier = "Bronze",
    rank_icon = "🥉",
    tagline = "Just Getting Started!",
    next_rank = "Silver",
    points_to_next_rank = 100,
    progress_percentage = 0
  } = rewardData || {};

  const getTierGradient = (tier) => {
    switch (tier) {
      case "Legend":
        return "from-amber-600 via-rose-500 to-indigo-600 text-white shadow-amber-500/20";
      case "Diamond":
        return "from-cyan-500 via-blue-600 to-indigo-700 text-white shadow-cyan-500/20";
      case "Platinum":
        return "from-teal-500 via-emerald-600 to-slate-800 text-white shadow-teal-500/20";
      case "Gold":
        return "from-amber-400 via-amber-500 to-yellow-600 text-slate-900 shadow-amber-500/20";
      case "Silver":
        return "from-slate-300 via-slate-400 to-zinc-500 text-slate-900 shadow-slate-400/20";
      default:
        return "from-amber-700 via-amber-800 to-amber-900 text-white shadow-amber-800/20";
    }
  };

  return (
    <section className="rounded-3xl bg-white p-6 md:p-8 shadow-xl shadow-black/5 border border-slate-100 relative overflow-hidden transition-all duration-300">
      {/* Background ambient accent */}
      <div className="absolute top-0 right-0 h-64 w-64 bg-gradient-to-bl from-amber-400/10 via-rose-400/5 to-transparent rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 shadow-xs">
            <Trophy size={22} className="animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg md:text-xl font-extrabold text-[#1b263b] tracking-tight">
                Your Impact & Rewards
              </h2>
              <span className="rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                <ShieldCheck size={12} /> Verified Deliveries
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Reward points are awarded exclusively after physical handover is confirmed by NGOs
            </p>
          </div>
        </div>

        {onOpenLeaderboard && (
          <button
            onClick={onOpenLeaderboard}
            className="flex items-center gap-1.5 self-start sm:self-auto rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 text-xs font-bold transition hover:-translate-y-0.5 duration-200 shadow-sm cursor-pointer"
          >
            <Award size={14} className="text-[#e2b96f]" />
            <span>View Leaderboard</span>
            <ArrowRight size={13} />
          </button>
        )}
      </div>

      {/* Primary Highlights Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 my-6">
        {/* Tier Card */}
        <div className={`rounded-2xl bg-gradient-to-br ${getTierGradient(rank_tier)} p-5 shadow-lg relative overflow-hidden flex flex-col justify-between`}>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider opacity-90">Current Rank Tier</span>
            <span className="text-2xl">{rank_icon}</span>
          </div>
          <div className="my-2">
            <h3 className="text-2xl font-black tracking-tight uppercase">{rank_tier}</h3>
            <p className="text-xs font-bold mt-1 opacity-95 flex items-center gap-1">
              <span>{tagline}</span>
            </p>
          </div>
          <div className="text-[10px] font-semibold opacity-80">
            {next_rank ? `Next target: ${next_rank}` : "Top tier reached!"}
          </div>
        </div>

        {/* Total Points Card */}
        <div className="rounded-2xl border border-slate-100 bg-[#f8fafc] p-5 flex flex-col justify-between hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Total Points</span>
            <div className="h-8 w-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
              <Star size={16} />
            </div>
          </div>
          <div className="my-2">
            <div className="text-3xl font-black text-slate-800 tabular-nums">{reward_points}</div>
            <p className="text-[11px] text-slate-500 font-semibold mt-0.5">⭐ Lifetime Reward Points</p>
          </div>
          <div className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
            <Sparkles size={11} /> +10 pts/delivery (+15 High Urgency)
          </div>
        </div>

        {/* Overall Rank Card */}
        <div className="rounded-2xl border border-slate-100 bg-[#f8fafc] p-5 flex flex-col justify-between hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Overall Rank</span>
            <div className="h-8 w-8 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center font-bold">
              <TrendingUp size={16} />
            </div>
          </div>
          <div className="my-2">
            <div className="text-3xl font-black text-indigo-600 tabular-nums">#{overall_rank}</div>
            <p className="text-[11px] text-slate-500 font-semibold mt-0.5">Among active verified donors</p>
          </div>
          <div className="text-[10px] text-slate-400 font-bold">
            Rank updates dynamically on delivery
          </div>
        </div>

        {/* Completed Deliveries Card */}
        <div className="rounded-2xl border border-slate-100 bg-[#f8fafc] p-5 flex flex-col justify-between hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Deliveries</span>
            <div className="h-8 w-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
              <CheckCircle2 size={16} />
            </div>
          </div>
          <div className="my-2">
            <div className="text-3xl font-black text-emerald-600 tabular-nums">{completed_deliveries}</div>
            <p className="text-[11px] text-slate-500 font-semibold mt-0.5">Completed Handover Events</p>
          </div>
          <div className="text-[10px] text-slate-400 font-bold">
            0 points for uncompleted uploads
          </div>
        </div>
      </div>

      {/* Next Tier Progress Bar */}
      <div className="rounded-2xl border border-slate-100 bg-[#f8fafc] p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <Flame size={16} className="text-amber-500" />
            <span className="text-xs font-black text-slate-800">
              {next_rank ? (
                <>Next Tier: <span className="text-amber-600">{next_rank}</span></>
              ) : (
                <span className="text-emerald-600">Max Tier Achieved: Legend 🏆</span>
              )}
            </span>
          </div>
          <div className="text-xs font-bold text-slate-500">
            {next_rank ? (
              <><span className="font-extrabold text-slate-800">{points_to_next_rank}</span> points needed to reach {next_rank}</>
            ) : (
              "You are at the pinnacle of community giving!"
            )}
          </div>
        </div>

        <div className="h-3 w-full rounded-full bg-slate-200 overflow-hidden relative shadow-inner">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 via-rose-500 to-indigo-600 transition-all duration-1000 ease-out"
            style={{ width: `${progress_percentage}%` }}
          />
        </div>

        <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 mt-2">
          <span>{rank_icon} {rank_tier}</span>
          <span className="text-slate-600 font-extrabold">{progress_percentage}% Completed</span>
          <span>{next_rank ? `💎 ${next_rank}` : "👑 Max"}</span>
        </div>
      </div>
    </section>
  );
}
