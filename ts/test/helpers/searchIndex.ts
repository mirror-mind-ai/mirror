// Every word the memories' search index stores, deleted or not (CR255).
//
// `memories_fts` answers a search, and SQL shows only what it would answer: a word
// marked as deleted stays in the index's pages, with its positions, and no query says
// so. So this reads the pages. The format is the one sqlite.org/fts5.html describes
// under "Segment B-Trees": a leaf page holds the size of its content at byte 2, and
// after the content the offset of each term, one after the other as varints. The first
// term of a page is whole, and each next one says how many bytes it shares with the
// one before.
//
// A caller shows first that this reads an index it knows, so a change of the format
// fails the test there and not in what it says of a deletion.

import { DatabaseSync } from "node:sqlite";

/** A big-endian varint at `at`: its value, and how many bytes it takes. */
function varint(bytes: Buffer, at: number): [value: number, size: number] {
  let value = 0;
  for (let size = 1; size <= 8; size += 1) {
    const byte = bytes[at + size - 1] ?? 0;
    value = value * 128 + (byte & 0x7f);
    if ((byte & 0x80) === 0) return [value, size];
  }
  throw new Error("a varint of nine bytes is not a size in this index");
}

/** The words of one leaf page. A term's first byte says which index it is in: `0` is the main one. */
function wordsOf(page: Buffer): string[] {
  const end = page.readUInt16BE(2);
  const words: string[] = [];
  let previous = Buffer.alloc(0);
  let offset = 0;
  for (let at = end; at < page.length; ) {
    const [step, size] = varint(page, at);
    at += size;
    offset += step;
    let from = offset;
    let shared = 0;
    if (at !== end + size) {
      const [kept, taken] = varint(page, from);
      shared = kept;
      from += taken;
    }
    const [length, taken] = varint(page, from);
    from += taken;
    previous = Buffer.concat([previous.subarray(0, shared), page.subarray(from, from + length)]);
    if (previous.length > 1 && previous[0] === 0x30)
      words.push(previous.subarray(1).toString("utf8"));
  }
  return words;
}

/** Every word stored in the search index of the database at `dbPath`. */
export function storedWords(dbPath: string): Set<string> {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const words = new Set<string>();
    for (const row of db.prepare("SELECT id, block FROM memories_fts_data").all()) {
      const id = BigInt(row.id as number);
      const page = Buffer.from(row.block as Uint8Array);
      // Rows 1 and 10 hold the averages and the structure. A page's id carries its
      // height above bit 31, and whether it is a doclist's index at bit 36: neither is a leaf.
      if (id <= 10n || ((id >> 31n) & 63n) !== 0n || page.length < 4) continue;
      if (page.readUInt16BE(2) >= page.length) continue;
      for (const word of wordsOf(page)) words.add(word);
    }
    return words;
  } finally {
    db.close();
  }
}
