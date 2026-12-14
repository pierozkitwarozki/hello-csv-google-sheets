/// <reference types="vitest" />
import path from 'path';
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import dts from 'vite-plugin-dts';
import tailwindcss from '@tailwindcss/vite';
import type { UserConfig } from 'vitest/config';
import cssInjectedByJsPlugin from 'vite-plugin-css-injected-by-js';

// https://vite.dev/config/
export default defineConfig(({ mode }): UserConfig => {
  const isBundled = mode === 'bundled';
  const isReact = mode === 'react';
  const outDir = isBundled
    ? 'dist/bundled'
    : isReact
      ? 'dist/react'
      : 'dist/preact';

  const baseAlias = {
    '@': path.resolve(__dirname, './src'),
  };

  return {
    test: { include: ['src/**/*.test.{js,ts,tsx}'] },
    plugins: [
      tailwindcss(),
      isReact ? react() : preact(),
      mode === 'bundled' && cssInjectedByJsPlugin(),
      dts({
        outDir: 'dist/types',
        insertTypesEntry: false,
        pathsToAliases: false,
        aliasesExclude: [/^preact($|\/)/, /^react($|\/)/, /^react-dom($|\/)/],
        exclude: ['src/**/*.test.*'],
      }),
    ],
    define: {
      'process.env': { NODE_ENV: 'production' },
    },
    resolve: {
      alias: isReact
        ? {
            ...baseAlias,
            'preact/compat': resolve(
              __dirname,
              'src/shims/react-compat-shim.js'
            ),
            'preact/jsx-runtime': 'react/jsx-runtime',
            'preact/hooks': 'react',
            'preact/test-utils': 'react-dom/test-utils',
            'preact/debug': 'react',
            preact: resolve(__dirname, 'src/shims/react-shim.js'),
          }
        : baseAlias,
    },
    build: {
      lib: {
        entry: resolve(__dirname, isReact ? 'src/react.ts' : 'src/index.ts'),
        name: 'hello-csv',
        formats: ['es', 'cjs', 'umd'],
        fileName: (format) => `index.${format}.js`,
      },
      rollupOptions: {
        external: isBundled
          ? []
          : isReact
            ? ['react', 'react-dom', 'react-dom/client']
            : ['preact'],
        output: {
          globals: isBundled
            ? {}
            : {
                preact: isReact ? 'React' : 'Preact',
                react: 'React',
                'react-dom': 'ReactDOM',
                'react-dom/client': 'ReactDOM',
              },
        },
      },
      outDir,
    },
  };
});
