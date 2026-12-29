import {
  ArrowLeftRight,
  Building2,
  CopyCheck,
  Dices,
  ArrowDownWideNarrow,
  Blocks,
  Route,
  Thermometer,
  Fence,
  Puzzle,
  Scale,
  SearchCheck,
  Shapes,
  CaseSensitive,
  Flag,
  Heart,
  Landmark,
  Lightbulb,
  ListChecks,
  MapPinned,
  Tag,
  Star,
  Timer,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { HintKind } from '../lib/game'
import type { Quiz, Rules } from '../lib/setup'

export const RULE_ICONS: Record<Rules, LucideIcon> = {
  classic: Star,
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
  half: CopyCheck,
  one: Puzzle,
}

export const QUIZ_ICONS: Record<Quiz, LucideIcon> = {
  flags: Flag,
  capitals: Landmark,
  lookalikes: ArrowLeftRight,
  pick: SearchCheck,
  reveal: Blocks,
  shapes: Shapes,
  neighbours: Fence,
  bigger: Scale,
  order: ArrowDownWideNarrow,
  distance: Thermometer,
  route: Route,
  mixed: Dices,
}
