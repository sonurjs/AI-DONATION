import { useState, useEffect } from "react";
import api from "../services/api";
import { Sparkles, Trophy, CheckCircle, ArrowRight, Star, Flame } from "lucide-react";

export default function RankUpCelebrationModal({ unlockedTier, onDismiss }) {
  const [closing, setClosing] = useState(false);

  if (!unlockedTier) return null;

  const handleAcknowledge = async () => {
    setClosing(true);
    try {
      await api.post("rewards/ack-rank-up/");
    } catch (err) {
      console.error("Failed to acknowledge rank up:", err);
    }
    setTimeout(() => {
      onDismiss();
    }, 200);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fadeIn">
      <div className={`bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 border border-amber-500/30 rounded-3xl max-w-md w-full p-8 text-center text-white shadow-2xl relative overflow-hidden transition-all ${
        closing ? "scale-95 opacity-0 duration-200" : "animate-scaleUp"
      }`}>
        {/* Ambient top light rays */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Floating sparkles animation */}
        <div className="flex justify-center mb-4">
          <div className="h-20 w-20 rounded-3xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-slate-950 flex items-center justify-center shadow-xl shadow-amber-500/20 text-4xl animate-bounce">
            {unlockedTier.icon || "🏆"}
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 bg-amber-500/20 text-[#e2b96f] border border-amber-500/30 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider mb-2">
          <Sparkles size={13} />
          <span>Rank Promotion Unlocked!</span>
        </div>

        <h3 className="text-2xl md:text-3xl font-black text-white tracking-tight uppercase mt-1">
          {unlockedTier.tier} TIER
        </h3>

        <p className="text-sm font-bold text-amber-300 italic mt-1.5 flex items-center justify-center gap-1.5">
          <Flame size={15} />
          <span>"{unlockedTier.tagline}"</span>
        </p>

        <p className="text-xs text-slate-300 font-medium mt-4 leading-relaxed max-w-xs mx-auto">
          Congratulations! Your verified donations have created real community impact and elevated your status on the donor leaderboard.
        </p>

        <div className="mt-7">
          <button
            onClick={handleAcknowledge}
            className="w-full rounded-2xl bg-gradient-to-r from-[#e2b96f] to-amber-500 hover:from-amber-400 hover:to-amber-500 text-slate-950 py-3.5 px-6 font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-500/20 hover:shadow-xl transition duration-200 cursor-pointer flex items-center justify-center gap-2"
          >
            <span>Let's Keep Giving</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
