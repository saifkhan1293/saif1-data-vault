export function SampleBadge({ compact = false }: { compact?: boolean }) {
  return <span className="sample-badge">{compact ? "SAMPLE" : "SAMPLE DATA"}</span>;
}
