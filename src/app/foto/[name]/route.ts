import { isUploadedPhoto } from "@/lib/photo";
import { getStore } from "@/lib/store";

/** Ürün fotoğrafları menüde herkese açıktır; tarayıcı yine de Supabase'e bağlanmaz. */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/foto/[name]">,
) {
  const { name } = await params;
  const photo = isUploadedPhoto(name) ? await getStore().getPhoto(name) : null;
  if (!photo) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(photo), {
    headers: {
      "Content-Type": "image/jpeg",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
