/** Logo dosyası gelene kadar metinle taklit. Boyutu `className` içindeki yazı boyutu belirler. */
export function Wordmark({ className = "text-5xl" }: { className?: string }) {
  return (
    <span
      role="img"
      translate="no"
      aria-label="Moita Coffee"
      className={`inline-flex flex-col font-serif leading-none ${className}`}
    >
      <span className="font-semibold tracking-tight">Moita</span>
      <span className="-mt-[0.1em] self-end text-[0.42em] font-medium italic">
        coffee
      </span>
    </span>
  );
}
