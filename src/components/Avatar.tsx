/* eslint-disable @next/next/no-img-element */
/** Shop emoji avatar, else the Google photo, else the first letter of the name. */
export function Avatar({ emoji, url, name, size = 44 }: { emoji?: string | null; url?: string | null; name: string; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.55 };
  if (emoji) return <span className="clay-sm grid shrink-0 place-items-center bg-white" style={style} aria-hidden>{emoji}</span>;
  if (url) return <img src={url} alt="" width={size} height={size} referrerPolicy="no-referrer" className="clay-sm shrink-0 rounded-full object-cover" style={style} />;
  return (
    <span className="clay-sm grid shrink-0 place-items-center bg-grape-light font-extrabold text-grape" style={style} aria-hidden>
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
