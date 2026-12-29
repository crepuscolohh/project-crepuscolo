// Packs a folder into the one file Electron reads an app from (app.asar).
'use strict';

const fs = require('node:fs');
const path = require('node:path');

function pack(root, names, out) {
  const parts = [];
  let offset = 0;
  const add = full => {
    if (fs.statSync(full).isDirectory()) return { files: Object.fromEntries(fs.readdirSync(full).sort().map(n => [n, add(path.join(full, n))])) };
    const data = fs.readFileSync(full);
    const entry = { size: data.length, offset: String(offset) };
    parts.push(data);
    offset += data.length;
    return entry;
  };
  const header = Buffer.from(JSON.stringify({ files: Object.fromEntries(names.map(n => [n, add(path.join(root, n))])) }));
  const padded = Math.ceil(header.length / 4) * 4;
  const head = Buffer.alloc(16 + padded);
  head.writeUInt32LE(4, 0);
  head.writeUInt32LE(8 + padded, 4);
  head.writeUInt32LE(4 + padded, 8);
  head.writeUInt32LE(header.length, 12);
  header.copy(head, 16);
  fs.writeFileSync(out, Buffer.concat([head, ...parts]));
}

module.exports = { pack };

if (require.main === module) {
  const [root, out, ...names] = process.argv.slice(2);
  pack(root, names, out);
}
