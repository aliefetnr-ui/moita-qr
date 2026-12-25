/** Yüklenen fotoğrafın adı; tahmin edilemez ve hiç değişmez, bu yüzden süresiz önbelleklenir. */
const UPLOADED = /^[0-9a-f]{24}\.jpg$/;

export function isUploadedPhoto(path: string): boolean {
  return UPLOADED.test(path);
}

/** `ornek/` ile başlayanlar projeyle gelen örnek fotoğraflardır (public/ornek). */
export function photoUrl(path: string): string {
  return isUploadedPhoto(path) ? `/foto/${path}` : `/${path}`;
}
