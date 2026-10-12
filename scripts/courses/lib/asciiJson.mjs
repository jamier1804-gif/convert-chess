// content/courses/triangulation.json was last serialized by a Python script
// (add-accepted-moves.py, json.dumps' ensure_ascii default), so every
// non-ASCII character (em dashes, curly quotes) in the file is stored as a
// \uXXXX escape rather than a raw UTF-8 byte. Node's JSON.stringify does not
// have an ensure_ascii option, so match that formatting by hand on write —
// otherwise every accented character turns into a one-line diff, burying
// the actual change under encoding noise.
export function stringifyAsciiJson(value) {
  const json = JSON.stringify(value, null, 2);
  let out = '';
  for (const char of json) {
    const code = char.codePointAt(0);
    if (code > 0x7e) {
      out += `\\u${code.toString(16).padStart(4, '0')}`;
    } else {
      out += char;
    }
  }
  return out;
}
