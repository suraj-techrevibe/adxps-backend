import http from "http";
import mongoose from "mongoose";

import app from "./app";
import { config } from "./constants/config";

let server: http.Server;

mongoose
  .connect(
    config.mongoose.url,
    config.mongoose.options as mongoose.ConnectOptions
  )
  .then(() => {
    console.log("Connected to MongoDB");
    server = app.listen(config.port, () => {
      console.log(`Server running on port ${String(config.port)}`);
    });
  })
  .catch((error: unknown) => {
    console.error("MongoDB connection error: ", error);
  });

function exitHandler() {
  if (server) {
    server.close(() => {
      console.log("Server closed");
      process.exit(1);
    });
  } else {
    process.exit(1);
  }
}

function unexpectedErrorHandler(error: Error) {
  console.error(error);
  exitHandler();
}

process.on("uncaughtException", unexpectedErrorHandler);
process.on("unhandledRejection", unexpectedErrorHandler);

process.on("SIGTERM", () => {
  console.log("SIGTERM received");
  if (server) {
    server.close();
  }
});
