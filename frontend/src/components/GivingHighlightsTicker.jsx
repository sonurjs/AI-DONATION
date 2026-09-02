import { useEffect, useState } from "react";
import api from "../services/api";
import { Sparkles, Trophy } from "lucide-react";

export default function GivingHighlightsTicker() {
  const [highlights, setHighlights] = useState([
    "🚀 Complete your deliveries to earn reward points and level up your rank!",
    "✨ High-urgency NGO requests award a +5 bonus points boost!",
    "🌱 Turn unused items into verified community impact today."
  ]);

  useEffect(() => {
    const fetchHighlights = async () => {
      try {
        const res = await api.get("rewards/highlights/");
        if (res.data?.highlights && res.data.highlights.length > 0) {
          setHighlights(res.data.highlights);
        }
      } catch (err) {
        // Fallback gracefully to default motivational highlights
      }
    };
    fetchHighlights();
  }, []);

  return (
    <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-[#1b263b] to-slate-900 text-white p-1 border border-slate-800 shadow-md relative overflow-hidden flex items-center">
      {/* Static Label Badge */}
      <div className="z-10 flex items-center gap-1.5 bg-[#e2b96f] text-slate-900 px-3.5 py-1.5 rounded-xl font-black text-xs uppercase tracking-wider shrink-0 shadow-sm">
        <Trophy size={14} className="text-slate-900 animate-bounce" />
        <span>Giving Highlights</span>
      </div>

      {/* Marquee Content */}
      <div className="relative overflow-hidden flex-1 py-1 group">
        <div className="flex w-max space-x-12 animate-marquee group-hover:[animation-play-state:paused]">
          {[...highlights, ...highlights].map((item, idx) => (
            <div key={idx} className="flex items-center space-x-3 text-xs font-semibold text-slate-200">
              <span>{item}</span>
              <span className="text-[#e2b96f]">✦</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
