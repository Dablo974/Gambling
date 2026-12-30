import ts from "typescript-eslint";
export default ts.config(
  { ignores: ["dist/**", "playwright-report/**", "test-results/**"] },
  ...ts.configs.recommended,
  { rules: { "no-eval": "error" } },
);
