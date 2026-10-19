import obsidian from "eslint-plugin-obsidianmd";
import json from "@eslint/json";
export default [
  { ignores: ["main.js", "node_modules/**"] },
  ...obsidian.configs.recommended,
  { files: ["manifest.json"], plugins: { json }, language: "json/json", rules: { "no-irregular-whitespace": "off", "obsidianmd/validate-manifest": "error" } },
  { files: ["main.ts"], languageOptions: { parserOptions: { project: "./tsconfig.json", tsconfigRootDir: import.meta.dirname } } },
];
