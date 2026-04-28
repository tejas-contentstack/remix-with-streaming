import type { LoaderFunctionArgs } from "@remix-run/node";

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const speed = url.searchParams.get("speed") || "medium";
  const format = url.searchParams.get("format") || "plain";

  const delays: Record<string, number> = {
    fast: 20,
    medium: 100,
    slow: 500,
  };

  const delay = delays[speed] ?? delays.medium;

  const text =
    "This is a test of chunked streaming on Contentstack Launch. If working, text appears word-by-word.";
  const words = text.split(" ");

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      for (const word of words) {
        if (format === "sse") {
          controller.enqueue(encoder.encode(`data: ${word} \n\n`));
        } else {
          controller.enqueue(encoder.encode(word + " "));
        }
        await new Promise((resolve) => setTimeout(resolve, delay));
      }

      if (format === "sse") {
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      }

      controller.close();
    },
  });

  const headers: Record<string, string> = {
    "Cache-Control": "no-cache, no-store, must-revalidate",
    "X-Content-Type-Options": "nosniff",
    "X-Accel-Buffering": "no",
  };

  if (format === "sse") {
    headers["Content-Type"] = "text/event-stream; charset=utf-8";
    headers["Access-Control-Allow-Origin"] = "*";
  } else {
    headers["Content-Type"] = "text/plain; charset=utf-8";
  }

  return new Response(stream, { headers });
}
