import { StandingOllie } from "@/components/guide/Owl";

/** Ollie at any size: the same lifelike owl as on the talking screen. */
export function Ollie({ size = 96, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`inline-block shrink-0 ${className}`} style={{ width: size, height: size }}>
      <StandingOllie mood="idle" className="h-full w-full" />
    </span>
  );
}
