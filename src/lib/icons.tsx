/**
 * Catálogo de ícones do app. Metas, áreas, recompensas e avisos guardam o NOME
 * de um ícone (ex.: "dumbbell") em vez de um emoji. Dados antigos que ainda
 * trazem emoji são convertidos na hora de exibir (ver `resolveIcon`).
 */
import {
  AlarmClock,
  Angry,
  Apple,
  Archive,
  Bath,
  Bed,
  BicepsFlexed,
  Bike,
  BookOpen,
  Brain,
  Briefcase,
  Brush,
  CakeSlice,
  Calendar,
  CalendarDays,
  Camera,
  Check,
  CigaretteOff,
  CircleCheck,
  Clapperboard,
  Code,
  Coffee,
  Compass,
  Crown,
  Dog,
  Droplet,
  Dumbbell,
  Feather,
  FlaskConical,
  Flame,
  Flower2,
  Footprints,
  Frown,
  Gamepad2,
  Gem,
  Gift,
  GraduationCap,
  Guitar,
  HandHeart,
  Headphones,
  Heart,
  House,
  IceCreamCone,
  Languages,
  Laptop,
  Laugh,
  Leaf,
  Medal,
  Meh,
  MessageCircle,
  Mic,
  Moon,
  Mountain,
  Music,
  Palette,
  PawPrint,
  PenLine,
  PersonStanding,
  PhoneOff,
  PiggyBank,
  Pill,
  Pizza,
  Plane,
  Popcorn,
  Receipt,
  Rocket,
  Salad,
  Save,
  ShoppingBag,
  Smile,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Sunrise,
  Target,
  Trash2,
  TreePine,
  TrendingUp,
  TriangleAlert,
  Trophy,
  Tv,
  Umbrella,
  Users,
  Volleyball,
  Wallet,
  Waves,
  Zap,
  Shield,
  type LucideIcon,
} from 'lucide-react'
import { cn } from './utils'

export const ICONS = {
  target: Target,
  dumbbell: Dumbbell,
  biceps: BicepsFlexed,
  run: Footprints,
  bike: Bike,
  yoga: PersonStanding,
  ball: Volleyball,
  swim: Waves,
  water: Droplet,
  salad: Salad,
  apple: Apple,
  sleep: Bed,
  pill: Pill,
  'no-smoke': CigaretteOff,
  brain: Brain,
  book: BookOpen,
  study: GraduationCap,
  write: PenLine,
  laptop: Laptop,
  code: Code,
  talk: MessageCircle,
  language: Languages,
  guitar: Guitar,
  music: Music,
  mic: Mic,
  palette: Palette,
  camera: Camera,
  money: PiggyBank,
  wallet: Wallet,
  trending: TrendingUp,
  receipt: Receipt,
  house: House,
  clean: Brush,
  bath: Bath,
  sprout: Sprout,
  leaf: Leaf,
  tree: TreePine,
  mountain: Mountain,
  pet: Dog,
  paw: PawPrint,
  heart: Heart,
  gratitude: HandHeart,
  people: Users,
  smile: Smile,
  'no-phone': PhoneOff,
  sunrise: Sunrise,
  sun: Sun,
  moon: Moon,
  alarm: AlarmClock,
  check: CircleCheck,
  star: Star,
  flame: Flame,
  rocket: Rocket,
  trophy: Trophy,
  crown: Crown,
  medal: Medal,
  zap: Zap,
  gem: Gem,
  compass: Compass,
  feather: Feather,
  sparkles: Sparkles,
  briefcase: Briefcase,
  calendar: Calendar,
  'calendar-days': CalendarDays,
  // recompensas
  gift: Gift,
  game: Gamepad2,
  tv: Tv,
  cake: CakeSlice,
  pizza: Pizza,
  coffee: Coffee,
  'ice-cream': IceCreamCone,
  popcorn: Popcorn,
  shopping: ShoppingBag,
  movie: Clapperboard,
  headphones: Headphones,
  flower: Flower2,
  beach: Umbrella,
  travel: Plane,
  // avisos
  shield: Shield,
  trash: Trash2,
  archive: Archive,
  save: Save,
  alert: TriangleAlert,
  flask: FlaskConical,
  done: Check,
  // humor
  'mood-1': Angry,
  'mood-2': Frown,
  'mood-3': Meh,
  'mood-4': Smile,
  'mood-5': Laugh,
} satisfies Record<string, LucideIcon>

export type IconName = keyof typeof ICONS

/** Emojis usados nas versões anteriores → ícone equivalente. */
const EMOJI_TO_ICON: Record<string, IconName> = {
  '🎯': 'target', '🏋️': 'dumbbell', '🏋': 'dumbbell', '💪': 'biceps', '🏃': 'run', '🚴': 'bike', '🧘': 'yoga', '🤸': 'yoga',
  '⚽': 'ball', '🏊': 'swim', '💧': 'water', '🥗': 'salad', '🍎': 'apple', '😴': 'sleep', '🦷': 'sparkles', '💊': 'pill',
  '🚭': 'no-smoke', '🧠': 'brain', '📚': 'book', '🎓': 'study', '✍️': 'write', '✍': 'write', '💻': 'laptop', '🗣️': 'talk',
  '🗣': 'talk', '🎸': 'guitar', '🎨': 'palette', '💰': 'money', '📈': 'trending', '🧾': 'receipt', '🏠': 'house', '🧹': 'clean',
  '🌱': 'sprout', '🐶': 'pet', '❤️': 'heart', '❤': 'heart', '🙏': 'gratitude', '😊': 'smile', '📵': 'no-phone', '🌅': 'sunrise',
  '☀️': 'sun', '☀': 'sun', '🌙': 'moon', '⏰': 'alarm', '✅': 'check', '⭐': 'star', '🔥': 'flame', '🚀': 'rocket',
  '🏆': 'trophy', '🎮': 'game', '📺': 'tv', '🍰': 'cake', '🏖️': 'beach', '🏖': 'beach', '✨': 'sparkles', '💼': 'briefcase',
  '🎁': 'gift', '🍕': 'pizza', '☕': 'coffee', '🛍️': 'shopping', '🛍': 'shopping', '🎬': 'movie', '💆': 'flower', '🎧': 'headphones',
  '🛡️': 'shield', '🛡': 'shield', '🗑️': 'trash', '🗑': 'trash', '📦': 'archive', '💾': 'save', '⚠️': 'alert', '⚠': 'alert',
  '🧪': 'flask', '📅': 'calendar', '🗓️': 'calendar-days', '🗓': 'calendar-days', '✓': 'done',
}

export function isIconName(value: string): value is IconName {
  return Object.prototype.hasOwnProperty.call(ICONS, value)
}

/** Nome de ícone válido para um valor salvo (nome novo ou emoji antigo). */
export function resolveIcon(value: string | null | undefined, fallback: IconName = 'target'): IconName {
  if (!value) return fallback
  if (isIconName(value)) return value
  return EMOJI_TO_ICON[value] ?? EMOJI_TO_ICON[value.replace(/️/g, '')] ?? fallback
}

export function AppIcon({
  name,
  fallback,
  className,
  strokeWidth,
}: {
  name: string | null | undefined
  fallback?: IconName
  className?: string
  strokeWidth?: number
}) {
  const Icon = ICONS[resolveIcon(name, fallback)]
  return <Icon className={cn('size-[1em] shrink-0', className)} strokeWidth={strokeWidth} aria-hidden />
}

export const GOAL_ICON_CHOICES: IconName[] = [
  'target', 'dumbbell', 'biceps', 'run', 'bike', 'yoga', 'ball', 'swim',
  'water', 'salad', 'apple', 'sleep', 'pill', 'no-smoke', 'brain', 'book',
  'study', 'write', 'laptop', 'code', 'talk', 'language', 'guitar', 'music',
  'palette', 'camera', 'money', 'wallet', 'trending', 'receipt', 'house', 'clean',
  'sprout', 'tree', 'pet', 'heart', 'gratitude', 'people', 'smile', 'no-phone',
  'sunrise', 'sun', 'moon', 'alarm', 'check', 'star', 'flame', 'rocket',
]

export const REWARD_ICON_CHOICES: IconName[] = [
  'gift', 'tv', 'game', 'cake', 'pizza', 'coffee', 'ice-cream', 'popcorn',
  'shopping', 'movie', 'book', 'beach', 'flower', 'headphones', 'travel', 'gem',
]

export const AREA_ICON_CHOICES: IconName[] = [
  'sparkles', 'heart', 'biceps', 'brain', 'briefcase', 'money', 'people', 'house',
  'sprout', 'palette', 'study', 'gratitude', 'compass', 'sun', 'pet', 'star',
]

export function IconGrid({
  choices,
  value,
  onChange,
  columns = 8,
  label,
}: {
  choices: IconName[]
  value: string
  onChange: (name: IconName) => void
  columns?: number
  label: string
}) {
  const current = resolveIcon(value)
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }} role="radiogroup" aria-label={label}>
      {choices.map((name) => {
        const Icon = ICONS[name]
        const on = current === name
        return (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={name}
            onClick={() => onChange(name)}
            className={cn(
              'press grid aspect-square min-h-8 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-fg',
              on && 'bg-surface-3 text-fg',
            )}
          >
            <Icon className="size-[18px]" aria-hidden />
          </button>
        )
      })}
    </div>
  )
}
