import {
  Building2,
  CaseSensitive,
  Flag,
  Heart,
  Landmark,
  Lightbulb,
  ListChecks,
  MapPinned,
  Tag,
  Target,
  Timer,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { HintKind } from '../lib/game'
import type { Rules } from '../lib/setup'

export const RULE_ICONS: Record<Rules, LucideIcon> = {
  classic: Target,
  time: Timer,
  survival: Heart,
  versus: Users,
}

export const HINT_ICONS: Record<HintKind, LucideIcon> = {
  fact: Lightbulb,
  city: Building2,
  neighbours: MapPinned,
  capital: Landmark,
  flag: Flag,
  letters: CaseSensitive,
  options: ListChecks,
  name: Tag,
}
