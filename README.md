<br/>
<div align="center">
<a href="https://github.com/HelloCSV/HelloCSV">
<img src="docs/images/logo.png" alt="Logo" width="80" height="80">
</a>
<h3 align="center">HelloCSV</h3>
<p align="center">
A modern, drop in, frontend only, CSV importer workflow.
<br/>
<br/>
<a href="https://hellocsv.mintlify.app/common/get-started/introduction"><strong>Explore the docs »</strong></a>
<br/>
<br/>
<a href="https://hellocsv.github.io/HelloCSV/">View Demo .</a>  
<a href="https://github.com/HelloCSV/HelloCSV/issues/new?labels=bug">Report Bug .</a>
<a href="https://github.com/HelloCSV/HelloCSV/issues/new?labels=enhancement">Request Feature</a>
</p>
</div>

[![NPM](https://img.shields.io/npm/v/hello-csv.svg)](https://www.npmjs.com/package/hello-csv)
[![JavaScript Style Guide](https://img.shields.io/badge/code_style-standard-brightgreen.svg)](https://standardjs.com)
[![Build Status](https://github.com/HelloCSV/HelloCSV/actions/workflows/run-tests.yml/badge.svg)](https://github.com/HelloCSV/HelloCSV/actions/workflows/run-tests.yml)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](https://opensource.org/licenses/MIT)

## About The Project

![Screenshot](docs/images/demo.gif)

A challenge almost every project eventually faces is importing user uploaded data from CSV files in a way that doesn't cause a ton of issues. Developers always have to figure out

- How do you make sure that data uploaded is correct
- How do you notify the user that the data is incorrect before they upload it, and give the user a chance to fix it
- Incorrect or duplicate data that is uploaded is super annoying to try to fix after-the-fact
- Run automatic formatters (ex: phone number formatting), but providing a way for the user to see what our formatter did before uploading as a sanity check

HelloCSV a Javascript library that drops in a CSV importer into your project that:

- Supports custom columns
- with custom validations
- and custom transformations
- a nice UI that walks a user through a 4 step process of uploading a CSV (upload, map columns, preview data, upload confirmation)
- with a small JS footprint
- that doesn't assume your frontend stack

## Install

With npm:

```sh
npm install hello-csv
```

From CDN

```
<script src="https://cdn.jsdelivr.net/npm/hello-csv@0.3.1/dist/bundled/index.es.js"></script>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/hello-csv@0.3.1/dist/bundled/hello-csv-custom-file.css">
```

## Documentation

Current documentation could be find [here](https://hellocsv.mintlify.app/)


### Large import regression checks

The preview renders a measured window of rows while keeping the complete sheet in memory. Sorting, search, selection, CSV export and submission operate on the complete corresponding data set. An active cell stays mounted while scrolling so its draft can be committed before the row leaves the window.

```sh
npm ci
npm test -- --run
npx playwright install chromium
npm run test:browser
npm run test:distribution
```

`test:browser` builds React, Preact and bundled distributions first. It covers 500–5000 records, full submission order and values, editing after sort/filter, active edits during scrolling, keyboard navigation, read-only/calculated/enum/reference columns, filtered export/removal, variable row heights, manual mapping and explicit retry after mapping failure. `test:distribution` checks React UMD globals and React/Preact public JSX types. Set `CHROME_PATH` to use an existing compatible Chromium executable instead of the Playwright download.

The optional `preparingMessage` prop supplies localized text while the importer prepares the editable preview. Host applications can theme the scoped `hello-csv-*` classes and CSS custom properties without depending on generated utility class names. The viewport never limits the rows passed to `onComplete`.
