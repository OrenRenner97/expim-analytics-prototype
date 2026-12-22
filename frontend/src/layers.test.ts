/** Guard dependencies including type imports, re-exports and lazy imports. */
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { expect, it } from 'vitest';

const root = fileURLToPath(new URL('.', import.meta.url));
const forbidden: Record<string, readonly string[]> = {
  pages: ['api'],
  components: ['api', 'hooks', 'pages'],
  hooks: ['pages', 'components'],
  api: ['pages', 'components', 'hooks'],
  lib: ['pages', 'components', 'hooks', 'api'],
};
function imports(file: string): string[] {
  const tree = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest);
  const found: string[] = [];
  function visit(node: ts.Node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      if (node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier))
        found.push(node.moduleSpecifier.text);
    } else if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
    ) {
      const arg = node.arguments[0];
      if (arg && ts.isStringLiteralLike(arg)) found.push(arg.text);
    } else if (
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteral(node.argument.literal)
    )
      found.push(node.argument.literal.text);
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return found;
}
for (const [layer, blocked] of Object.entries(forbidden)) {
  it(layer + ' respects its dependency boundaries', () => {
    const errors: string[] = [];
    const directory = resolve(root, layer);
    for (const name of readdirSync(directory, { recursive: true, encoding: 'utf8' })) {
      if (/\.tsx?$/.test(name) === false) continue;
      const file = resolve(directory, name);
      for (const source of imports(file)) {
        const target = source.startsWith('.')
          ? relative(root, resolve(dirname(file), source)).split(sep)[0]
          : source.replace(/^(@|src)\//, '').split('/')[0];
        const react =
          (layer === 'api' || layer === 'lib') &&
          /^(react|react-dom|react-router-dom|@tanstack\/react-query)(\/|$)/.test(source);
        if (react || (target && blocked.includes(target))) errors.push(relative(root, file) + ' → ' + source);
      }
    }
    expect(errors).toEqual([]);
  });
}
