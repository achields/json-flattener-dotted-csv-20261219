// Fastest Nested JSON Flattener to Dotted CSV
//
// Reads the single JSON file in /input (<id>.in), flattens each row
// object into dotted column names, and writes the CSV table to
// /output/<id>.out. Nested plain objects recurse; arrays stay as
// compact JSON text; null and missing fields are empty cells.
// Columns are the union over all rows, sorted with JavaScript's
// default string sort (UTF-16 code-unit order). Fields are quoted
// only when they contain a comma, a double quote, LF, or CR, with
// inner quotes doubled; every line ends with a single LF.
//
// Speed notes: one JSON.parse, one recursive walk per row, and
// null-prototype objects as the column/cell maps (so keys such as
// "__proto__" and "constructor" behave as ordinary names). The
// output is assembled in pieces and joined once.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";

function escapeField(text) {
  if (
    text.indexOf(",") === -1 &&
    text.indexOf('"') === -1 &&
    text.indexOf("\n") === -1 &&
    text.indexOf("\r") === -1
  ) {
    return text;
  }
  return '"' + text.replaceAll('"', '""') + '"';
}

function flattenInto(obj, prefix, cells, seen, columns) {
  for (const key of Object.keys(obj)) {
    const value = obj[key];
    const name = prefix === "" ? key : prefix + "." + key;
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      flattenInto(value, name, cells, seen, columns);
    } else {
      let index = seen[name];
      if (index === undefined) {
        index = columns.length;
        seen[name] = index;
        columns.push(name);
      }
      // Escape once, here, so row assembly is a plain join. Null is
      // the empty cell; strings pass through; numbers, booleans, and
      // arrays take their JSON.stringify form.
      cells[index] =
        value === null
          ? ""
          : escapeField(typeof value === "string" ? value : JSON.stringify(value));
    }
  }
}

function convert(text) {
  const rows = JSON.parse(text);
  const seen = Object.create(null);
  const columns = [];
  const rowCells = new Array(rows.length);
  for (let i = 0; i < rows.length; i++) {
    const cells = [];
    flattenInto(rows[i], "", cells, seen, columns);
    rowCells[i] = cells;
  }
  // Sort column indexes by name (default UTF-16 code-unit order),
  // then remap each row's sparse cells into header order. Sparse
  // rows over hundreds of columns stay cheap: no per-column lookup.
  const order = columns.map((_, index) => index);
  order.sort((a, b) => (columns[a] < columns[b] ? -1 : columns[a] > columns[b] ? 1 : 0));
  const rank = new Array(columns.length);
  const header = new Array(columns.length);
  for (let j = 0; j < order.length; j++) {
    rank[order[j]] = j;
    header[j] = escapeField(columns[order[j]]);
  }
  const parts = [header.join(",")];
  for (let i = 0; i < rowCells.length; i++) {
    const cells = rowCells[i];
    const line = new Array(columns.length).fill("");
    for (let index = 0; index < cells.length; index++) {
      const cell = cells[index];
      if (cell !== undefined) line[rank[index]] = cell;
    }
    parts.push(line.join(","));
  }
  return parts.join("\n") + "\n";
}

let inputName = null;
try {
  for (const name of readdirSync("/input")) {
    if (name.endsWith(".in")) {
      inputName = name;
      break;
    }
  }
} catch {
  inputName = null;
}

if (inputName !== null) {
  const text = readFileSync("/input/" + inputName, "utf8");
  writeFileSync("/output/" + inputName.slice(0, -3) + ".out", convert(text));
} else {
  // Local sample check: JSON on stdin, CSV on stdout.
  const text = readFileSync(0, "utf8");
  process.stdout.write(convert(text));
}
