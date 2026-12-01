export function MetricCard({ label, value, highlight = false }: { label: string; value: number | string; highlight?: boolean }) {
  return (
    <div className={`rounded-xl p-3 text-center ${highlight ? "bg-brand-500 text-white" : "bg-gray-100 text-gray-900"}`}>
      <div className="text-2xl font-semibold" data-testid={`metric-${label}`}>{value}</div>
      <div className={`text-xs ${highlight ? "text-brand-100" : "text-gray-500"}`}>{label}</div>
    </div>
  );
}
