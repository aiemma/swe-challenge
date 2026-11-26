import swaggerUi from "swagger-ui-express";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import express from "express";

import authRoutes from "./routes/auth.routes";
import productRoutes from "./routes/product.routes";

import { errorMiddleware } from
  "./middlewares/error.middleware";

const app = express();

const openApiDocument = JSON.parse(
  readFileSync(
    resolve(__dirname, "../docs/openapi.json"),
    "utf8"
  )
);

app.disable("x-powered-by");

app.use(express.json({
  limit: "16kb"
}));

app.use("/auth", authRoutes);
app.use("/products", productRoutes);
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(openApiDocument, {
    customSiteTitle: "SWE Challenge API",
    swaggerOptions: {
      persistAuthorization: false
    }
  })
);
app.use((_request, response) => {
  response.status(404).json({
    message: "Route not found"
  });
});

app.use(errorMiddleware);

export default app;