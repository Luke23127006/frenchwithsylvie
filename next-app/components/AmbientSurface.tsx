export function AmbientSurface() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background"
    >
      <div
        className="animate-ambient-1 absolute -left-20 -top-28 h-[380px] w-[380px] rounded-full opacity-35 blur-[76px] dark:opacity-18"
        style={{ backgroundColor: "var(--brand-sun)" }}
      />
      <div
        className="animate-ambient-2 absolute -right-16 -top-20 h-[400px] w-[400px] rounded-full opacity-30 blur-[80px] dark:opacity-18"
        style={{ backgroundColor: "var(--primary)" }}
      />
      <div
        className="animate-ambient-3 absolute -bottom-32 left-[36%] h-[360px] w-[360px] rounded-full opacity-28 blur-[76px] dark:opacity-16"
        style={{ backgroundColor: "var(--brand-coral)" }}
      />
      <div className="paper-grain absolute inset-0" />
    </div>
  );
}
