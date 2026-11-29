const { defineConfig, globalIgnores } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

const noComments = {
  meta: {
    type: "suggestion",
    schema: [],
    messages: { comment: "Comments are not allowed in this codebase." },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          context.report({ loc: comment.loc, messageId: "comment" });
        }
      },
    };
  },
};

module.exports = defineConfig([
  globalIgnores(["dist/*", ".expo/*", "android/*", "ios/*", "coverage/*", "expo-env.d.ts"]),
  expoConfig,
  {
    plugins: { nextshop: { rules: { "no-comments": noComments } } },
    rules: {
      "nextshop/no-comments": "error",
      "no-console": ["error", { allow: ["warn", "error"] }],
    },
  },
  {
    files: ["**/*.ts", "**/*.tsx"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "lucide-react-native",
              message:
                'Import each icon from "lucide-react-native/icons/<name>" so the bundle only carries the icons used.',
              allowTypeImports: true,
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/test/**", "**/*.test.ts", "**/*.test.tsx", "*.config.js"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
]);
