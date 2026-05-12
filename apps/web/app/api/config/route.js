import { NextResponse } from "next/server";
import { getPublicConfig } from "@opensitechat/shared";

export async function GET() {
  return NextResponse.json(getPublicConfig(), {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"
    }
  });
}
