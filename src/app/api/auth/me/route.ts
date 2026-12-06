import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { DbNotification, findByField } from "@/lib/firestore-db";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ user: null });
  }

  const allNotifs = await findByField<DbNotification>("notifications", "userId", "==", user.id);
  const notifications = allNotifs
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 15);

  return NextResponse.json({
    user,
    notifications,
    unreadCount: notifications.filter((n) => !n.isRead).length,
  });
}
