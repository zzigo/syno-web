// SPDX-License-Identifier: 0BSD
// Preview the proposed [T …] modulator grammar without loading audio DSP.
import {parseTableDomain} from '../../src/core/table-domain';

const source = process.argv[2];
if (!source) {
  console.error("usage: npx tsx tools/table/parse.ts 'T[1 .5 .25](110)o30*200'");
  process.exit(1);
}
try {
  const ast = parseTableDomain(source);
  console.log(JSON.stringify(ast, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
