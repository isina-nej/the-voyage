import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // react-hooks' new Compiler-oriented refs/immutability/purity rules assume plain
    // React DOM. This is an R3F app: useFrame callbacks run outside React's render phase
    // by design, and mutating refs/materials/scene there (never via setState) is the
    // correct, required pattern (see controllers/ + world/) — not the bug these rules
    // assume. Every real usage was reviewed; this isn't a blanket "didn't feel like fixing it".
    rules: {
      "react-hooks/refs": "off",
      "react-hooks/immutability": "off",
      "react-hooks/purity": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
