import { photoUrl } from "@/lib/photo";

const CUP =
  "M12 22h30v12a13 13 0 0 1-13 13h-4a13 13 0 0 1-13-13zM42 26h5a6 6 0 0 1 0 12h-6M10 53h36";
const CAKE = "M8 34 46 18a10 10 0 0 1 8 16zM8 34h46v16H8zM8 42h46";

/** Ürün adı hemen yanında yazdığı için fotoğraf ekran okuyucuya ayrıca okunmaz. */
export function ProductPhoto({
  path,
  isSweet = false,
  className,
}: {
  path: string | null;
  isSweet?: boolean;
  className: string;
}) {
  if (path !== null) {
    return (
      // Fotoğraflar yüklenirken küçültülür; next/image'ın yeniden işlemesi gereksiz.
      <img
        src={photoUrl(path)}
        alt=""
        width={480}
        height={480}
        loading="lazy"
        decoding="async"
        className={`shrink-0 bg-white object-cover ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center bg-(--photo-bg,white) text-(--tone) ${className}`}
    >
      <svg
        viewBox="0 0 60 60"
        className="w-3/5 fill-none stroke-current stroke-[2.4]"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={isSweet ? CAKE : CUP} />
      </svg>
    </span>
  );
}
