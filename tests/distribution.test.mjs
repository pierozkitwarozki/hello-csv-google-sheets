import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import React from 'react';
import * as ReactDOM from 'react-dom';
import * as ReactDOMClient from 'react-dom/client';

test('React UMD loads with standard React and ReactDOM globals', async () => {
  const context = vm.createContext({
    React,
    ReactDOM: { ...ReactDOM, ...ReactDOMClient },
    console,
    setTimeout,
    clearTimeout,
  });
  vm.runInContext(
    await readFile(
      new URL('../dist/react/index.umd.js', import.meta.url),
      'utf8'
    ),
    context
  );
  assert.equal(typeof context['hello-csv'].default, 'function');
  assert.equal(typeof context['hello-csv'].renderImporter, 'function');
});

for (const runtime of ['react', 'preact']) {
  test(`${runtime} public component types work in JSX`, async () => {
    const ts = (await import('typescript')).default;
    const fixture = new URL(`./types/${runtime}.tsx`, import.meta.url).pathname;
    const program = ts.createProgram([fixture], {
      noEmit: true,
      strict: true,
      skipLibCheck: false,
      esModuleInterop: true,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.ReactJSX,
      jsxImportSource: runtime,
    });
    const diagnostics = ts.getPreEmitDiagnostics(program);
    assert.equal(
      diagnostics.length,
      0,
      ts.formatDiagnosticsWithColorAndContext(diagnostics, {
        getCurrentDirectory: () => process.cwd(),
        getCanonicalFileName: (name) => name,
        getNewLine: () => '\n',
      })
    );
  });
}
