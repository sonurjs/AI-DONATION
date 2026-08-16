import { CheckCircle2, Clock3, ShoppingCart } from "lucide-react";

const STATUS_STYLES = {
  Delivered: "bg-[#e3efe6] text-[#1f7a45]",
  "In transit": "bg-[#fdf1dc] text-[#93650f]",
  Matched: "bg-[#eef1f7] text-[#1b263b]",
};

export function LineItem({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-slate-500">{label}</span>
      <span className="max-w-44 text-right font-semibold text-[#1b263b]">{value}</span>
    </div>
  );
}

export function MiniStat({ label, value }) {
  return (
    <div className="rounded-2xl bg-white px-2 py-2">
      <div className="text-[10px] text-slate-400">{label}</div>
      <div className="truncate text-[11px] font-bold text-[#1b263b]">{value}</div>
    </div>
  );
}

export function DonationsTable({ rows }) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-slate-400">
            <th className="pb-3">ID</th>
            <th className="pb-3">Item</th>
            <th className="pb-3">NGO</th>
            <th className="pb-3">Date</th>
            <th className="pb-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((donation) => (
            <tr key={donation.id} className="border-t border-slate-100">
              <td className="py-3 font-mono text-xs text-slate-400">{donation.id}</td>
              <td className="py-3 font-medium text-[#1b263b]">{donation.item}</td>
              <td className="py-3 text-[#1b263b]">{donation.ngo}</td>
              <td className="py-3 text-slate-500">{donation.date}</td>
              <td className="py-3">
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_STYLES[donation.status]}`}>
                  {donation.status === "Delivered" ? <CheckCircle2 size={12} /> : <Clock3 size={12} />}
                  {donation.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProfileCard({ label, value }) {
  return (
    <div className="rounded-2xl bg-[#f7f9fc] p-4">
      <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-1 text-sm font-semibold text-[#1b263b]">{value}</div>
    </div>
  );
}

export function Metric({ label, value }) {
  return (
    <div className="rounded-2xl bg-[#f7f9fc] p-4 text-center">
      <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-1 text-xl font-black text-[#1b263b]">{value}</div>
    </div>
  );
}

export function StatCard({ title, value, icon }) {
  return (
    <div className="rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">{title}</p>
          <h3 className="mt-3 text-3xl font-black text-[#1b263b]">{value}</h3>
        </div>
        <div className="rounded-2xl bg-[#e2b96f]/15 p-3 text-[#1b263b]">{icon}</div>
      </div>
    </div>
  );
}

export function InputField({ label, value, onChange, placeholder }) {
  return (
    <label className="block">
      <span className="text-xs font-bold text-slate-500">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full rounded-2xl border border-slate-200 bg-[#f7f9fc] px-4 py-3 text-sm text-[#1b263b] outline-none focus:border-[#e2b96f] focus:ring-2 focus:ring-[#e2b96f]/30"
      />
    </label>
  );
}

export function EmptyState({ title, text }) {
  return (
    <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-[#f8fafc] p-10 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#1b263b] shadow-lg shadow-black/5">
        <ShoppingCart size={22} />
      </div>
      <h3 className="mt-4 text-lg font-bold text-[#1b263b]">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{text}</p>
    </div>
  );
}
