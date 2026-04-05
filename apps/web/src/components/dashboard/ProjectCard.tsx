interface ProjectCardProps {
  title: string
  description: string
  category: string
  progress: number
  icon: string
  color: 'primary' | 'tertiary'
}

const colorMap = {
  primary: 'bg-primary/10 text-primary',
  tertiary: 'bg-tertiary/10 text-tertiary',
}

export default function ProjectCard({
  title,
  description,
  category,
  progress,
  icon,
  color,
}: ProjectCardProps) {
  return (
    <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm hover:bg-surface-bright transition-colors">
      <div className="flex justify-between items-start mb-6">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorMap[color]}`}>
          <span className="material-symbols-outlined">{icon}</span>
        </div>
        <span className="px-3 py-1 rounded-full bg-surface-container text-[10px] font-bold text-on-surface-variant">
          {category}
        </span>
      </div>
      <h4 className="text-lg font-bold text-on-surface mb-2">{title}</h4>
      <p className="text-sm text-on-surface-variant mb-6 line-clamp-2">{description}</p>
      <div className="space-y-4">
        <div className="flex justify-between text-xs font-semibold mb-1">
          <span className="text-on-surface-variant">Progress</span>
          <span className="text-on-surface">{progress}%</span>
        </div>
        <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full ${color === 'primary' ? 'bg-primary' : 'bg-tertiary'}`}
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        <div className="flex items-center justify-between pt-2">
          <div className="flex -space-x-2">
            <img
              className="w-6 h-6 rounded-full border-2 border-white"
              alt="Team member"
              src="https://api.dicebear.com/7.x/avataaars/svg?seed=member1"
            />
            <img
              className="w-6 h-6 rounded-full border-2 border-white"
              alt="Team member"
              src="https://api.dicebear.com/7.x/avataaars/svg?seed=member2"
            />
          </div>
          <span className="text-[10px] text-on-surface-variant font-medium">Modified 2h ago</span>
        </div>
      </div>
    </div>
  )
}
