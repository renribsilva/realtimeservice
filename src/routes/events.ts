import type { FastifyPluginAsync } from "fastify";
import {
  addConnection,
  removeConnection,
} from "../lib/connections.js";
import { verifyEventToken } from "../lib/event-token.js";

const eventsRoute: FastifyPluginAsync = async (app) => {
  app.get("/v1/events", async (request, reply) => {
    const authorization = request.headers.authorization;
    const query = request.query as { token?: string };

    const token = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : query.token;

    if (!token) {
      return reply.code(401).send({
        error: "unauthorized",
      });
    }

    let userId: string;

    try {
      userId = await verifyEventToken(token);
    } catch {
      return reply.code(401).send({
        error: "invalid_event_token",
      });
    }

    reply.hijack();

    const response = reply.raw;

    const origin = request.headers.origin;

    const allowedOrigins = [
      "http://localhost:3000",
      "https://wikistudy.vercel.app",
    ];

    response.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      ...(origin && allowedOrigins.includes(origin)
        ? { "Access-Control-Allow-Origin": origin }
        : {}),
      "Vary": "Origin",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
    });

    response.write(": connected\n\n");

    addConnection(userId, response);

    const heartbeat = setInterval(() => {
      if (!response.destroyed && !response.writableEnded) {
        response.write(": keep-alive\n\n");
      }
    }, 25_000);

    const cleanup = () => {
      clearInterval(heartbeat);
      removeConnection(userId, response);
    };

    response.on("close", cleanup);
    response.on("error", cleanup);
  });
};

export default eventsRoute;
