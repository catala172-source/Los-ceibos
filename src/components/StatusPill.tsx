const STYLES: Record<string, string> = {
  active: "bg-olive-soft text-olive",
  renovation: "bg-gold-soft text-[#7a5a2d]",
  owner: "bg-[#ece7f3] text-[#4d4460]",
  inactive: "bg-[#eee] text-[#666]",
  pending: "bg-gold-soft text-[#7a5a2d]",
  confirmed: "bg-olive-soft text-olive",
  checked_in: "bg-[#f6e4dc] text-terracotta",
  completed: "bg-[#eceae6] text-[#5c564e]",
  canceled: "bg-[#f3e0e0] text-[#8d2f2f]",
  todo: "bg-gold-soft text-[#7a5a2d]",
  in_progress: "bg-[#f6e4dc] text-terracotta",
  done: "bg-olive-soft text-olive",
  blocked: "bg-[#eceae6] text-[#5c564e]",
  approved: "bg-olive-soft text-olive",
  paused: "bg-gold-soft text-[#7a5a2d]",
  declined: "bg-[#f3e0e0] text-[#8d2f2f]",
  referred: "bg-[#f6e4dc] text-terracotta",
  continuous: "bg-olive-soft text-olive",
  queued: "bg-gold-soft text-[#7a5a2d]",
  delivered_simulated: "bg-olive-soft text-olive",
};

export function StatusPill({ value }: { value: string }) {
  const label = value.replaceAll("_", " ");
  return <span className={`pill ${STYLES[value] ?? "bg-[#eee] text-[#555]"}`}>{label}</span>;
}
