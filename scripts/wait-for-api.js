// Dev only: wait for the API before starting Vite, so its proxy doesn't log
// ECONNREFUSED errors while the API is still compiling and starting.
const url = 'http://localhost:3000/api/health';
const timeoutMs = 60_000;
const start = Date.now();

while (Date.now() - start < timeoutMs) {
  try {
    await fetch(url);
    process.exit(0);
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}
console.warn(
  `API not reachable at ${url} after ${timeoutMs / 1000}s, starting the web client anyway.`,
);
