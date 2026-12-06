import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { expect, it } from "vitest";

it("lets server code open a WebSocket, which the Neon driver needs", async () => {
  const server = createServer();
  server.on("upgrade", (req, socket) => {
    const accept = createHash("sha1")
      .update(`${req.headers["sec-websocket-key"]}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
      .digest("base64");
    socket.write(
      `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`,
    );
  });
  await new Promise<void>((r) => server.listen(0, r));
  const port = (server.address() as { port: number }).port;
  const ws = new WebSocket(`ws://127.0.0.1:${port}`);
  const opened = await new Promise<boolean>((resolve) => {
    ws.onopen = () => resolve(true);
    setTimeout(() => resolve(false), 2000);
  });
  ws.close();
  server.close();
  expect(opened).toBe(true);
});
