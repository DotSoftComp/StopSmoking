"use client";

import { forwardRef, useCallback, useState } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";
import { haptics } from "./haptics";

export type ButtonVariant = "mint" | "lavender" | "sun" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

export interface Button3DProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** mint : action principale · lavender : envie / écart · sun : récompense · ghost : secondaire. */
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Affiche un indicateur et ignore les appuis (le bouton reste visible, aria-busy). */
  loading?: boolean;
  /** Occupe toute la largeur. */
  block?: boolean;
  /** Icône avant le libellé (lucide, 20 px). */
  icon?: ReactNode;
  /** Retour haptique au clic : "tap" (défaut), "soft", "success" ou false. */
  haptic?: "tap" | "soft" | "success" | false;
  children?: ReactNode;
}

/** Bouton en relief (ombre pleine de 5 px qui s'enfonce de 4 px), 4 variantes, 3 tailles, état chargement. */
export const Button3D = forwardRef<HTMLButtonElement, Button3DProps>(function Button3D(
  {
    variant = "mint",
    size = "md",
    loading = false,
    block = false,
    icon,
    haptic = "tap",
    className,
    children,
    disabled,
    onClick,
    onPointerDown,
    onPointerUp,
    onPointerLeave,
    onPointerCancel,
    type = "button",
    ...rest
  },
  ref,
) {
  // `data-pressed` double le :active (iOS Safari ne l'applique pas toujours sans écouteur tactile).
  const [pressed, setPressed] = useState(false);
  const off = disabled || loading;

  const handleClick = useCallback<NonNullable<ButtonHTMLAttributes<HTMLButtonElement>["onClick"]>>(
    (e) => {
      if (off) {
        e.preventDefault();
        return;
      }
      if (haptic) haptics[haptic]();
      onClick?.(e);
    },
    [off, haptic, onClick],
  );

  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "btn3d tap-none",
        variant !== "mint" && `btn3d--${variant}`,
        size !== "md" && `btn3d--${size}`,
        block && "btn3d--block",
        className,
      )}
      disabled={disabled}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      data-loading={loading || undefined}
      data-pressed={pressed && !off ? "true" : undefined}
      onClick={handleClick}
      onPointerDown={(e) => {
        setPressed(true);
        onPointerDown?.(e);
      }}
      onPointerUp={(e) => {
        setPressed(false);
        onPointerUp?.(e);
      }}
      onPointerLeave={(e) => {
        setPressed(false);
        onPointerLeave?.(e);
      }}
      onPointerCancel={(e) => {
        setPressed(false);
        onPointerCancel?.(e);
      }}
      {...rest}
    >
      {loading ? <span className="btn3d__spinner keep-motion" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
});
