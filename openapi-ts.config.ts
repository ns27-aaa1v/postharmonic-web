import { defineConfig } from "@hey-api/openapi-ts";

// The API repo writes openapi.json with `just openapi`.
export default defineConfig({
  input: "../postharmonic/openapi.json",
  output: "src/client",
  plugins: ["@hey-api/client-fetch", "@tanstack/react-query"],
});
