import Fastify from "fastify";
import { env } from "./config.js";
import eventsRoute from "./routes/events.js";
import publishEventRoute from "./routes/publish-event.js";
import cors from "@fastify/cors";

const app = Fastify({ logger: true });

app.register(cors, {
  origin: [
    "http://localhost:3000",
    "https://wikistudy.vercel.app",
  ],
});

app.get("/v1/health", async () => {
  return {
    status: "ok",
    service: "realtime-service",
  };
});

app.register(eventsRoute);

app.register(publishEventRoute, {
  prefix: "/v1/events",
});

const start = async () => {
  try {
    await app.listen({
      port: env.PORT,
      host: env.HOST,
    });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
};

start();
