import plugin from "../plugins/di.js";

export const di = [
  {
    plugins: { di: plugin },
    rules: {
      "di/no-arrow-function": "error",
      "di/no-function-returning-factory": "error",
    },
  },
  {
    files: ["**/shared/registry.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(?!@gyaku/di$|@repo/|\\.)",
              message:
                "DIの配線でライブラリを直接使わないでください。自前のinterfaceを実装したクラスでラップしてください(例: LabelCursorStore)。",
            },
          ],
        },
      ],
    },
  },
];
