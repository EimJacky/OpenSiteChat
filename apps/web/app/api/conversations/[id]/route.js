import { NextResponse } from "next/server";
import { deleteConversation, getConversationMessages } from "@opensitechat/db";

export async function GET(_request, context) {
  try {
    const conversationId = context?.params?.id;
    if (!conversationId) {
      return NextResponse.json({ error: "conversation id is required" }, { status: 400 });
    }

    const messages = await getConversationMessages(conversationId);
    return NextResponse.json({ messages });
  } catch (error) {
    console.error("[opensitechat] /api/conversations/:id failed", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, context) {
  try {
    const conversationId = context?.params?.id;
    if (!conversationId) {
      return NextResponse.json({ error: "conversation id is required" }, { status: 400 });
    }

    const deleted = await deleteConversation(conversationId);
    return NextResponse.json({ deleted });
  } catch (error) {
    console.error("[opensitechat] DELETE /api/conversations/:id failed", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
