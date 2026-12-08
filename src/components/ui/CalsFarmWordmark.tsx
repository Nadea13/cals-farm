interface CalsFarmWordmarkProps {
  size?: "sm" | "md" | "lg";
  variant?: "auto" | "paper" | "print";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CalsFarmWordmarkProps["size"]>, string> = {
  sm: "text-[17px]",
  md: "text-[20px] sm:text-[23px]",
  lg: "text-[28px] sm:text-[32px] lg:text-[34px]",
};

const VARIANT_CLASSES: Record<
  NonNullable<CalsFarmWordmarkProps["variant"]>,
  { primary: string; secondary: string; accent: string }
> = {
  auto: {
    primary: "text-[var(--text-primary)]",
    secondary: "text-[var(--text-secondary)]",
    accent: "text-[var(--accent)]",
  },
  paper: {
    primary: "text-[#1B1916]",
    secondary: "text-[#5A554C]",
    accent: "text-[#4B6E2E]",
  },
  print: {
    primary: "text-[#111611]",
    secondary: "text-[#4D594D]",
    accent: "text-[#3E651A]",
  },
};

/**
 * Pure typographic signature wordmark for Cals Farm ("cals farm.").
 * Zero graphic icon mark — built to harmonize across Obsidian-Forest Dark,
 * Daylight Light, warm-paper LINE export cards, and A4 print reports.
 */
export function CalsFarmWordmark({
  size = "md",
  variant = "auto",
  className = "",
}: CalsFarmWordmarkProps) {
  const colors = VARIANT_CLASSES[variant];

  return (
    <span
      aria-label="Cals Farm"
      className={`brand-signature inline-flex items-baseline leading-none select-none whitespace-nowrap lowercase ${SIZE_CLASSES[size]} ${className}`}
    >
      <span className={`font-extrabold ${colors.primary}`}>cals</span>
      <span className={`ml-[0.16em] font-semibold tracking-[-0.03em] ${colors.secondary}`}>
        farm
      </span>
      <span aria-hidden="true" className={`ml-[0.02em] font-extrabold ${colors.accent}`}>
        .
      </span>
    </span>
  );
}
