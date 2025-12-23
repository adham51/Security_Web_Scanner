interface SeverityBadgeProps {
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
}

export default function SeverityBadge({ severity }: SeverityBadgeProps) {
  const colors = {
    Critical: 'bg-red-100 text-red-800 border-red-300',
    High: 'bg-orange-100 text-orange-800 border-orange-300',
    Medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    Low: 'bg-blue-100 text-blue-800 border-blue-300',
  };

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${colors[severity]}`}>
      {severity}
    </span>
  );
}

