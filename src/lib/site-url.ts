export type SiteUrl = {
  /** Sonunda "/" yok. */
  base: string;
  /** QR'ların neden henüz basılmaması gerektiği; sorun yoksa null. */
  warning: string | null;
};

const LOCAL_HOST =
  /^(?:localhost$|127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|\[)|\.local$/;

function parseWebUrl(value: string): URL | null {
  if (!URL.canParse(value)) return null;
  const url = new URL(value);
  return url.protocol === "https:" || url.protocol === "http:" ? url : null;
}

/** QR'lardaki adres: önce SITE_URL, yoksa isteğin geldiği adres. */
export function resolveSiteUrl(
  siteUrl: string | undefined,
  requestOrigin: string,
): SiteUrl {
  const text = siteUrl?.trim() ?? "";
  const url = parseWebUrl(text);
  if (!url) {
    return {
      base: requestOrigin,
      warning: text
        ? "SITE_URL geçerli bir adres değil. https:// ile başlayan tam adresi yaz."
        : "SITE_URL ayarlanmamış. Site adresin kesinleşince bu değeri tanımla.",
    };
  }
  return {
    base: (url.origin + url.pathname).replace(/\/+$/, ""),
    warning: LOCAL_HOST.test(url.hostname)
      ? "SITE_URL yerel bir adres; müşterilerin telefonunda açılmaz."
      : null,
  };
}
