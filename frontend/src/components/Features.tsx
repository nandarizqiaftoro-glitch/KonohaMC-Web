import {
  Sword, Shield, Swords, Axe, Pickaxe, Hammer, Crosshair, Gem,
  Crown, Map, Compass, Coins, TrendingUp, Trophy, Star, Zap,
  Target, Award, Medal, Users, MessageCircle, Globe, Heart,
  Sparkles, Gift, PartyPopper, Flame, Snowflake, Skull, Ghost,
  Wand2, FlaskConical, Leaf, Mountain, Clock, Calendar, Timer, Box
} from "lucide-react";
import type { Feature } from "../types";

interface Props {
  items: Feature[];
}

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  sword: Sword,
  shield: Shield,
  swords: Swords,
  axe: Axe,
  pickaxe: Pickaxe,
  hammer: Hammer,
  crosshair: Crosshair,
  gem: Gem,
  crown: Crown,
  map: Map,
  compass: Compass,
  coins: Coins,
  "trending-up": TrendingUp,
  trophy: Trophy,
  star: Star,
  zap: Zap,
  target: Target,
  award: Award,
  medal: Medal,
  users: Users,
  "message-circle": MessageCircle,
  globe: Globe,
  heart: Heart,
  sparkles: Sparkles,
  gift: Gift,
  "party-popper": PartyPopper,
  flame: Flame,
  snowflake: Snowflake,
  skull: Skull,
  ghost: Ghost,
  "wand-2": Wand2,
  flask: FlaskConical,
  leaf: Leaf,
  mountain: Mountain,
  clock: Clock,
  calendar: Calendar,
  timer: Timer,
  box: Box,
};

export default function Features({ items }: Props) {
  return (
    <section id="features" className="py-20 sm:py-24" data-reveal>
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3">What Makes Us Different</h2>
          <p className="text-text-muted">
            Hand-crafted systems and a community-first approach.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.length === 0 && (
            <div className="col-span-full text-center text-text-muted py-12">
              No features configured yet.
            </div>
          )}
          {items.map(f => {
            const Icon = ICONS[f.icon] || Box;
            return (
              <div
                key={f.id}
                className="group glass rounded-2xl p-5 hover:border-primary/40 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <Icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold mb-1.5">{f.title}</h3>
                <p className="text-sm text-text-muted">{f.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}