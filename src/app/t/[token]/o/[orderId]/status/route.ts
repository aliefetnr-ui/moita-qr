import { getStore } from "@/lib/store";
import { isOrderId, isTableToken } from "@/lib/validation";

const HEADERS = { "Cache-Control": "no-store" };

/** Bilet sayfası bu adresi 5 saniyede bir sorar; yalnızca durumu döndürür. */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/t/[token]/o/[orderId]/status">,
) {
  const { token, orderId } = await params;
  const order =
    isTableToken(token) && isOrderId(orderId)
      ? await getStore().getOrderForTable(token, orderId)
      : null;
  if (!order) {
    return Response.json(
      { error: "NOT_FOUND" },
      { status: 404, headers: HEADERS },
    );
  }
  return Response.json({ status: order.status }, { headers: HEADERS });
}
