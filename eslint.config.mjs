import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
    ],
  },
  {
    rules: {
      // Turn off errors for unused vars - make them warnings
      "@typescript-eslint/no-unused-vars": "warn",
      // Turn off errors for any types - make them warnings
      "@typescript-eslint/no-explicit-any": "warn",
      // Turn off errors for unescaped entities
      "react/no-unescaped-entities": "warn",
      // Turn off errors for missing dependencies in hooks
      "react-hooks/exhaustive-deps": "warn",
      // Turn off errors for next/image
      "@next/next/no-img-element": "warn",
    },
  },
];

export default eslintConfig;
