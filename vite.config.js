import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { portfolioPages } from "./site/build.js";

export default defineConfig({ plugins: [react(), portfolioPages()] });
