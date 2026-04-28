import { useState } from "react";

type Speed = "fast" | "medium" | "slow";
type Format = "plain" | "sse";

interface NdjsonLine {
  type: string;
  [key: string]: unknown;
}

export default function StreamingTest() {
  const [streamContent, setStreamContent] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [speed, setSpeed] = useState<Speed>("medium");
  const [format, setFormat] = useState<Format>("plain");

  const [headersLines, setHeadersLines] = useState<NdjsonLine[]>([]);
  const [isHeadersStreaming, setIsHeadersStreaming] = useState(false);

  const startTextStream = async () => {
    setStreamContent("");
    setIsStreaming(true);

    try {
      const response = await fetch(`/api/stream?speed=${speed}&format=${format}`);
      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (format === "sse") {
          const lines = chunk.split("\n");
          for (const line of lines) {
            if (line.startsWith("data: ") && !line.includes("[DONE]")) {
              setStreamContent((prev) => prev + line.slice(6));
            }
          }
        } else {
          setStreamContent((prev) => prev + chunk);
        }
      }
    } catch {
      setStreamContent((prev) => prev + "\n\n[Error streaming data]");
    } finally {
      setIsStreaming(false);
    }
  };

  const startHeadersStream = async () => {
    setHeadersLines([]);
    setIsHeadersStreaming(true);

    try {
      const response = await fetch("/api/test-headers-stream");
      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            setHeadersLines((prev) => [...prev, JSON.parse(line)]);
          } catch {}
        }
      }
    } catch {
      setHeadersLines((prev) => [
        ...prev,
        { type: "error", message: "Error streaming NDJSON data" },
      ]);
    } finally {
      setIsHeadersStreaming(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 font-sans">
      <div className="max-w-2xl mx-auto space-y-10">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-gray-900">Remix Streaming Test</h1>
          <p className="mt-2 text-sm text-gray-500">Hosted on Contentstack Launch</p>
        </div>

        {/* Text / SSE Stream */}
        <div className="bg-white shadow rounded-lg px-8 py-6 space-y-5">
          <h2 className="text-lg font-semibold text-gray-800">Chunk Streaming</h2>

          <div className="flex gap-6">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide">
                Speed
              </label>
              <div className="flex gap-2">
                {(["fast", "medium", "slow"] as Speed[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => setSpeed(s)}
                    className={`px-3 py-1 text-sm rounded-md border ${
                      speed === s
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide">
                Format
              </label>
              <div className="flex gap-2">
                {(["plain", "sse"] as Format[]).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`px-3 py-1 text-sm rounded-md border ${
                      format === f
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    {f === "sse" ? "SSE" : "Plain Text"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={startTextStream}
            disabled={isStreaming}
            className={`w-full inline-flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
              isStreaming ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            {isStreaming ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Streaming…
              </>
            ) : (
              "Start Streaming"
            )}
          </button>

          <div className="p-4 border border-blue-200 rounded-lg bg-blue-50 min-h-[120px] font-mono text-sm text-gray-800 whitespace-pre-wrap break-words">
            {streamContent || (
              <span className="text-gray-400 italic">
                Click Start Streaming to see words appear one-by-one…
              </span>
            )}
          </div>

          <p className="text-xs text-gray-400">
            Endpoint: <code>/api/stream?speed={speed}&format={format}</code>
          </p>
        </div>

        {/* Headers / NDJSON Stream */}
        <div className="bg-white shadow rounded-lg px-8 py-6 space-y-5">
          <h2 className="text-lg font-semibold text-gray-800">NDJSON Headers Stream</h2>
          <p className="text-sm text-gray-500">
            Streams NDJSON lines including a metadata chunk with hop-by-hop headers sent via the
            body (since proxies strip them from HTTP headers).
          </p>

          <button
            onClick={startHeadersStream}
            disabled={isHeadersStreaming}
            className={`w-full inline-flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 ${
              isHeadersStreaming ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            {isHeadersStreaming ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Streaming…
              </>
            ) : (
              "Start Headers Stream"
            )}
          </button>

          <div className="space-y-2 min-h-[120px]">
            {headersLines.length === 0 && (
              <p className="text-sm text-gray-400 italic text-center pt-10">
                Click to stream NDJSON lines…
              </p>
            )}
            {headersLines.map((line, i) => (
              <div
                key={i}
                className={`p-3 rounded-md text-xs font-mono whitespace-pre-wrap break-words ${
                  line.type === "metadata"
                    ? "bg-yellow-50 border border-yellow-200"
                    : line.type === "footer"
                    ? "bg-green-50 border border-green-200"
                    : line.type === "error"
                    ? "bg-red-50 border border-red-200"
                    : "bg-gray-50 border border-gray-200"
                }`}
              >
                {JSON.stringify(line, null, 2)}
              </div>
            ))}
          </div>

          <p className="text-xs text-gray-400">
            Endpoint: <code>/api/test-headers-stream</code>
          </p>
        </div>
      </div>
    </div>
  );
}
