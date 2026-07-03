// components/Equalizer.tsx
export function Equalizer({ className = "t-coral" }: { className?: string }) {
  return (
    <span className={`eq ${className}`}>
      <i /><i /><i /><i />
    </span>
  );
}
