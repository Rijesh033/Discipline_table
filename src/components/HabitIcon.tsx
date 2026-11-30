import {
  Apple,
  BookOpen,
  CheckCircle2,
  Clock,
  Droplets,
  Dumbbell,
  Flame,
  Heart,
  Moon,
  NotebookPen,
  ShieldCheck,
  Sunrise,
} from 'lucide-react';
import type { HabitIconKey } from '../types/discipline';

interface HabitIconProps {
  iconKey: HabitIconKey;
  className?: string;
}

export function HabitIcon({ iconKey, className = 'w-5 h-5' }: HabitIconProps) {
  switch (iconKey) {
    case 'moon':
      return <Moon className={className} />;
    case 'droplets':
      return <Droplets className={className} />;
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'dumbbell':
      return <Dumbbell className={className} />;
    case 'apple':
      return <Apple className={className} />;
    case 'sunrise':
      return <Sunrise className={className} />;
    case 'pen':
      return <NotebookPen className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'check':
    default:
      return <CheckCircle2 className={className} />;
  }
}
