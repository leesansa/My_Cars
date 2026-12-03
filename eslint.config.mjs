import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // vitest --coverage 가 만드는 리포트 (gitignore 에도 있음)
    "coverage/**",
    // 외부 아이콘 원본 (lucian-icons, 고치지 않고 그대로 둠)
    "src/vendor/**",
  ]),
]);

export default eslintConfig;
