type SpinnerOneProps = {
  size?: number; // px
  className?: string;
};

export function SpinnerOne({ size = 24, className = '' }: SpinnerOneProps) {
  return (
    <div
      className={`animate-spin rounded-full border-2 border-brand-500 border-t-transparent ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
