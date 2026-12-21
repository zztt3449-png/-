import { Lightbulb, ToggleLeft, Plug, Wind, Flame, Droplets, Tv, Zap, Layers } from 'lucide-react'

const MAP = {
  bulb: Lightbulb,
  toggle: ToggleLeft,
  plug: Plug,
  wind: Wind,
  flame: Flame,
  droplet: Droplets,
  tv: Tv,
  zap: Zap,
  layers: Layers,
}

export const ICON_KEYS = ['bulb', 'toggle', 'plug', 'wind', 'flame', 'droplet', 'tv', 'zap']

export default function TypeIcon({ name, size = 19, className = '' }) {
  const Icon = MAP[name] || Zap
  return <Icon size={size} strokeWidth={1.9} className={className} />
}
