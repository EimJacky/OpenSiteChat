import { NextResponse } from "next/server";
import { chatWithSources } from "@opensitechat/rag";

export async function POST(request) {
  try {
    const body = await request.json();
    if (body.stream) {
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          function send(event) {
            controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
          }

          try {
            const result = await chatWithSources({
              ...body,
              onEvent: send
            });
            send({ type: "done", result });
          } catch (error) {
            console.error("[opensitechat] /api/chat stream failed", error);
            send({
              type: "error",
              error: error instanceof Error ? error.message : "Unknown error"
            });
          } finally {
            controller.close();
          }
        }
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "application/x-ndjson; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });
    }

    const result = await chatWithSources(body);
    return NextResponse.json(result);
  } catch (error) {
    console.error("[opensitechat] /api/chat failed", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
