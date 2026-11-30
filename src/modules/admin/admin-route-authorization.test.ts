import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const adminApiDirectory = join(process.cwd(), 'src/app/api/admin');

function routeFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? routeFiles(path) : entry.name === 'route.ts' ? [path] : [];
  });
}

function sourceOf(node: ts.Node, sourceFile: ts.SourceFile) {
  return node.getText(sourceFile);
}

describe('admin API authorization coverage', () => {
  const files = routeFiles(adminApiDirectory);

  it('checks staff access in every exported API method', () => {
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
      const methods = ast.statements.filter((statement): statement is ts.FunctionDeclaration =>
        ts.isFunctionDeclaration(statement) && statement.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword) === true,
      );
      expect(methods.length, `${file} must export at least one route handler`).toBeGreaterThan(0);
      for (const method of methods) {
        expect(sourceOf(method, ast), `${file}:${method.name?.text} must call authorizeStaffRequest`).toContain('authorizeStaffRequest(request');
      }
      if (/\/markets\/|\/shipping-zones\/|\/discount-codes\/|\/refund\//.test(file)) {
        expect(source, `${file} requires the admin role`).toContain("authorizeStaffRequest(request, 'admin')");
      }
    }
  });
});
