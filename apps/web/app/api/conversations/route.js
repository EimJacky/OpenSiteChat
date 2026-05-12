import { NextResponse } from "next/server";
import { listConversations } from "@opensitechat/db";

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const limitParam = Number.parseInt(url.searchParams.get("limit") || "20", 10);
    const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 100) : 20;
    const conversations = await listConversations({ limit });
    return NextResponse.json({ conversations });
  } catch (error) {
    console.error("[opensitechat] /api/conversations failed", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
