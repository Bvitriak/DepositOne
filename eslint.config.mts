import tseslint from "typescript-eslint";

export default [
  ...tseslint.configs.recommended,
  {
    files: ["frontend/js/**/*.{ts,js}"],
    rules: {
      // Classic scripts share declarations across scripts loaded by the same page.
      "@typescript-eslint/no-unused-vars": "off",
    },
  },
];
