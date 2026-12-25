import { syntaxRule } from "../syntax-rule.js";

const noUseCaseImport = {
  meta: { type: "problem", schema: [] },
  create(context) {
    return {
      ImportDeclaration(node) {
        if (/-use-case(\.js)?$/.test(node.source.value)) {
          context.report({
            node,
            message:
              "usecaseから別のusecaseを呼ばないでください。共通の処理はserviceに切り出してください。",
          });
        }
      },
    };
  },
};

export default {
  rules: {
    "no-use-case-import": noUseCaseImport,
    "no-db-interface": syntaxRule(
      "TSInterfaceDeclaration[id.name=/^I\\w*(Query|Repository)$/]",
      "domain層にリポジトリやクエリのinterfaceを定義しないでください。必要な値はapplication層で先に読み、引数で渡してください。",
    ),
    "no-in-memory-db": syntaxRule(
      "Program",
      "リポジトリとクエリのインメモリ実装は作らず、実DBを使う結合テストで確かめてください。",
    ),
    "no-application-test": syntaxRule(
      "Program",
      "application層のテストは単独で書かず、presentationの結合テストで確かめてください。",
    ),
    "repository-methods": syntaxRule(
      "TSInterfaceDeclaration[id.name=/^I\\w*Repository$/] > TSInterfaceBody > [key.name!=/^(find|save|delete)$/]",
      "リポジトリのメソッドはfind・save・deleteのみにしてください。読み取りはクエリサービスに書いてください(docs/dev/repository-and-query.md)。",
    ),
    "use-case-execute-only": syntaxRule(
      "ClassDeclaration[id.name=/UseCase$/] > ClassBody > MethodDefinition[kind!='constructor'][key.type!='PrivateIdentifier'][accessibility!='private'][accessibility!='protected'][key.name!='execute'], TSInterfaceDeclaration[id.name=/^I\\w*UseCase$/] > TSInterfaceBody > [key.name!='execute']",
      "usecaseの公開メソッドはexecuteのみにしてください。",
    ),
    "execute-only-in-use-case": syntaxRule(
      "ClassDeclaration[id.name!=/UseCase$/] > ClassBody > MethodDefinition[key.name='execute']",
      "executeはusecaseだけのメソッド名です。別の名前にしてください。",
    ),
  },
};
