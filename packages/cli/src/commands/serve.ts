import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

export interface ServeOptions {
  dir: string;
  port: number;
}

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

export async function runServe(options: ServeOptions): Promise<void> {
  const root = resolve(join(options.dir, "dist"));
  if (!existsSync(root)) {
    throw new Error(`No build output at ${root}. Run "eg build" first.`);
  }

  const server = createServer((req, res) => {
    const requestPath = normalize(decodeURIComponent((req.url ?? "/").split("?")[0] ?? "/"));
    const relative = requestPath === "/" ? "index.html" : requestPath.replace(/^\/+/, "");
    const filePath = resolve(join(root, relative));

    if (!filePath.startsWith(root)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    if (!existsSync(filePath) || !statSync(filePath).isFile()) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    res.writeHead(200, { "Content-Type": MIME[extname(filePath)] ?? "application/octet-stream" });
    createReadStream(filePath).pipe(res);
  });

  await new Promise<void>((resolvePromise) => server.listen(options.port, resolvePromise));
  console.log(`Serving ${root} at http://localhost:${options.port}`);
}
