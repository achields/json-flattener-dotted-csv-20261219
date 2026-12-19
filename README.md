# Fastest Nested JSON Flattener to Dotted CSV

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/achields/json-flattener-dotted-csv-20261219/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/achields/json-flattener-dotted-csv-20261219/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Entry for the Make.fun competition [Fastest Nested JSON Flattener to Dotted CSV](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce).

`main.ts` (Node.js 22, standard library only) reads the single JSON file in
`/input` (`<id>.in`) and writes the CSV table to `/output/<id>.out`:

- Each object in the top-level array is one row, in input order.
- Nested plain objects flatten into dotted column names (`user.name`,
  `a.b.c`) to any depth; a key that itself contains a dot names the same
  column as the matching nested path.
- Arrays stay as compact `JSON.stringify` text, never flattened. Strings
  are their decoded text; numbers and booleans take their
  `JSON.stringify` form; `null` and missing fields are empty cells, and
  an empty object names no column.
- Columns are the union over all rows, sorted in UTF-16 code-unit order
  (JavaScript's default string sort). The header line is always written.
- A field is quoted exactly when it holds a comma, a double quote, LF, or
  CR, with inner quotes doubled. Every line ends with one LF; no BOM.

## How it stays fast

One `JSON.parse`, one recursive walk per row, and a null-prototype object
as the column map, so keys such as `__proto__` and `constructor` are
ordinary names. Cells are CSV-escaped once as they are found and stored
sparsely by column index; after sorting the column indexes by name, each
row is remapped into header order with no per-column name lookups, and the
output is assembled in pieces and joined once.

## Run

Grading form (reads `/input/<id>.in`, writes `/output/<id>.out`):

```sh
node main.ts
```

Local sample check (JSON on stdin, CSV on stdout):

```sh
echo '[{"id":1,"user":{"name":"Ada","age":30}},{"id":2,"user":{"name":"Bob, Jr."},"active":true}]' | node main.ts
# active,id,user.age,user.name
# ,1,30,Ada
# true,2,,"Bob, Jr."
```

Verified byte-for-byte against all five kit examples, including the
~0.8 MB practice case (~900 columns, ~1,000 rows).
