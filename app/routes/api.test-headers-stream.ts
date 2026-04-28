const hopByHopHeaders: Record<string, string> = {
  "proxy-authenticate": "test-proxy-authenticate",
  "proxy-authorization": "test-proxy-authorization",
  "www-authenticate": "test-www-authenticate",
  "x-proxy-authenticate": "test-x-proxy-authenticate",
  "x-proxy-auth": "test-x-proxy-auth",
  "x-connection": "test-x-connection",
  "connection": "test-connection",
  "keep-alive": "test-keep-alive",
  "te": "test-te",
  "trailer": "test-trailer",
  "transfer-encoding": "test-transfer-encoding",
  "upgrade": "test-upgrade",
};

export async function loader() {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const metadata = {
        type: "metadata",
        description:
          "Hop-by-hop headers are stripped by proxies, so we send them here in the body.",
        headers_received_via_body: hopByHopHeaders,
        timestamp: new Date().toISOString(),
      };
      controller.enqueue(encoder.encode(JSON.stringify(metadata) + "\n"));

      for (let i = 1; i <= 3; i++) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        controller.enqueue(
          encoder.encode(
            JSON.stringify({
              type: "data",
              chunk: i,
              time: new Date().toLocaleTimeString(),
            }) + "\n"
          )
        );
      }

      controller.enqueue(
        encoder.encode(JSON.stringify({ type: "footer", status: "complete" }) + "\n")
      );
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      "Pragma": "no-cache",
      "Expires": "0",
      "X-Stream-Id": "test-x-stream-id",
      "X-Test-Header-1": "test-value-1",
      "X-Auth-Challenge": "test-x-auth-challenge",
      "X-Robots-Tag": "noindex",
      "X-Accel-Buffering": "no",
    },
  });
}
