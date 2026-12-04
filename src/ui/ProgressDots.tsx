import { cn } from "./cn";

export interface ProgressDotsProps {
  /** Taille du budget (nombre de bulles). */
  total: number;
  /** Cigarettes utilisées, par quarts (6,5 = six bulles pleines et une à moitié). Au-delà de `total`, les bulles supplémentaires sont lavande (jamais rouges). */
  used: number;
  size?: "sm" | "md" | "lg";
  /** Phrase lue par les lecteurs d'écran. Défaut : « 7 sur 12 ». */
  label?: string;
  /** Marque la prochaine bulle libre d'un anneau menthe. Défaut true. */
  showNext?: boolean;
  className?: string;
}

const SIZE = { sm: "h-2.5 w-2.5", md: "h-3.5 w-3.5", lg: "h-[18px] w-[18px]" } as const;
const MAX_OVER = 24;

/**
 * Budget en bulles : pleines = utilisées, camembert = portion entamée (¼, ½, ¾), anneau = prochaine,
 * lavande = au-delà du budget. Une demi-cigarette remplit la moitié d'une bulle, du haut dans le sens des aiguilles.
 */
export function ProgressDots({ total, used, size = "md", label, showNext = true, className }: ProgressDotsProps) {
  const safeTotal = Math.max(0, Math.floor(total));
  const safeUsed = Math.max(0, Math.round(used * 4) / 4);
  const over = Math.min(Math.max(0, Math.ceil(safeUsed) - safeTotal), MAX_OVER);
  const dots = safeTotal + over;
  const firstEmpty = Math.ceil(safeUsed);
  return (
    <div
      role="img"
      aria-label={label ?? `${safeUsed} sur ${safeTotal}`}
      className={cn("flex flex-wrap items-center justify-center gap-1.5", className)}
    >
      {Array.from({ length: dots }, (_, i) => {
        const fill = Math.min(1, Math.max(0, safeUsed - i)); // 0, ¼, ½, ¾ ou 1
        const filled = fill >= 1;
        const partial = fill > 0 && fill < 1;
        const isOver = i >= safeTotal;
        const isNext = showNext && fill === 0 && i === firstEmpty;
        const justFilled = fill > 0 && i === Math.ceil(safeUsed) - 1;
        const color = isOver ? "rgb(var(--lav))" : "rgb(var(--ink) / 0.75)";
        return (
          <span
            key={justFilled ? `${i}-${safeUsed}` : i}
            aria-hidden="true"
            className={cn(
              "rounded-full transition-colors duration-200",
              SIZE[size],
              isOver
                ? filled
                  ? "bg-lav shadow-[inset_0_0_0_2px_rgb(var(--lav-d)/0.5)]"
                  : "bg-surface/90 shadow-[inset_0_0_0_2px_rgb(var(--lav-d)/0.5)]"
                : filled
                  ? "bg-ink/75"
                  : isNext
                    ? "bg-surface shadow-[inset_0_0_0_2.5px_rgb(var(--mint-d))]"
                    : "bg-surface/90 shadow-[inset_0_0_0_2px_rgb(var(--ink)/0.12)]",
              justFilled && "animate-pop",
            )}
            style={partial ? { backgroundImage: `conic-gradient(${color} 0 ${fill * 360}deg, transparent ${fill * 360}deg 360deg)` } : undefined}
          />
        );
      })}
    </div>
  );
}
