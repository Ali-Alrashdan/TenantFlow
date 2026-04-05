interface StatCardProps {
  icon: string
  label: string
  value: number
  trend: string
  color: 'primary' | 'secondary' | 'tertiary' | 'blue'
}

const colorMap = {
  primary: 'border-primary bg-primary/10 text-primary',
  secondary: 'border-secondary bg-secondary/10 text-secondary',
  tertiary: 'border-tertiary bg-tertiary/10 text-tertiary',
  blue: 'border-blue-400 bg-blue-50 text-blue-400',
}

export default function StatCard({
  icon,
  label,
  value,
  trend,
  color,
}: StatCardProps) {
  return (
    <div className="bg-surface-container-lowest p-6 rounded-xl border-l-4 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group"
      style={{ borderLeftColor: color === 'primary' ? '#004ac6' : color === 'secondary' ? '#495c95' : color === 'tertiary' ? '#943700' : '#60a5fa' }}
    >
      <div className="flex justify-between items-start mb-4">
        <span className={`material-symbols-outlined p-2 rounded-lg ${colorMap[color]}`}>
          {icon}
        </span>
        <span className={`text-xs font-bold ${color === 'primary' ? 'text-green-600' : 'text-slate-400'}`}>
          {trend}
        </span>
      </div>
      <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wider">{label}</h3>
      <p className="text-4xl font-extrabold font-headline text-slate-900 mt-2">{value}</p>
      <div className="absolute -right-4 -bottom-4 opacity-[0.03] group-hover:opacity-[0.07] transition-opacity">
        <span className="material-symbols-outlined text-9xl">{icon}</span>
      </div>
    </div>
  )
}
