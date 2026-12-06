import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { DbNotification, findByField, updateRecord } from "@/lib/firestore-db";

export async function PATCH() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const allNotifs = await findByField<DbNotification>("notifications", "userId", "==", user.id);
  const unread = allNotifs.filter((n) => !n.isRead);

  await Promise.all(
    unread.map((n) => updateRecord("notifications", n.id, { isRead: true, deliveryStatus: "READ" }))
  );

  return NextResponse.json({ ok: true });
}
