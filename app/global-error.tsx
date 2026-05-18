"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          padding: 0,
          backgroundColor: "#f1f5f9",
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
          color: "#0f172a",
        }}
      >
        <main
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
        >
          <div
            style={{
              maxWidth: 480,
              width: "100%",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 8,
              padding: 32,
              textAlign: "center",
              boxShadow: "0 1px 2px rgba(15,23,42,0.06)",
            }}
          >
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>
              Something went wrong
            </h1>
            <p style={{ marginTop: 12, color: "#475569" }}>
              The application failed to load. Please refresh, and if the problem
              persists contact support.
            </p>
            {error?.digest && (
              <p style={{ marginTop: 8, fontSize: 12, color: "#94a3b8" }}>
                Reference: {error.digest}
              </p>
            )}
            <button
              type="button"
              onClick={() => reset()}
              style={{
                marginTop: 20,
                backgroundColor: "#F59E0B",
                color: "#0F172A",
                border: 0,
                borderRadius: 6,
                padding: "10px 20px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
