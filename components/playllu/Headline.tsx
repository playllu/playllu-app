/** A page's title with its last word in terracotta, the way the design sets "Game Pass". */
export function Headline({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  const last = words.pop();
  return (
    <h1 className="m-0 font-display text-[clamp(50px,8vw,96px)] leading-[0.92] text-oat">
      {words.join(" ")} <span className="text-terracotta">{last}</span>
    </h1>
  );
}
