import { cn } from "@/lib/utils";

/** Colour chip of a finish (drawn, not a photo). */
const SWATCH: Record<string, string> = {
  inox: "linear-gradient(135deg,#eef0f2 0%,#b9bec4 45%,#e4e7ea 55%,#a7adb4 100%)",
  blanc: "#ffffff",
  noir: "#1c1f24",
  silver: "linear-gradient(135deg,#dfe2e6,#b2b7be)",
  gris: "#7d848c",
  rouge: "#b3332b",
  chrome: "linear-gradient(135deg,#ffffff 0%,#9aa1a9 40%,#f4f5f6 60%,#7f8790 100%)",
};

export function FinishSwatch({ finish, className }: { finish: string; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-5 shrink-0 rounded-full ring-1 ring-ink/25", className)} style={{ background: SWATCH[finish] ?? "#ccc" }} />;
}
