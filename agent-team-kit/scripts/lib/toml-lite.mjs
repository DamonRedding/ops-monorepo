/**
 * toml-lite: a small TOML reader for linting Codex config files. Zero dependencies.
 * Supports: comments, [tables] and [[arrays of tables]] with bare/quoted/dotted names, dotted keys,
 * basic and literal strings, multi-line basic strings ("""), integers, floats, booleans, arrays
 * (multi-line, nested), and inline tables. That covers everything the kit's Codex configs use.
 * It is not a full TOML implementation: dates are read as strings, and it throws on syntax it can't read,
 * so the linter fails loudly instead of passing a config it misunderstood.
 */
export function parseToml(src) {
  const root = {};
  let cur = root;
  let i = 0;
  const n = src.length;

  const err = (m) => { throw new Error(`toml-lite: ${m} near offset ${i}: ${JSON.stringify(src.slice(i, i + 40))}`); };
  const ws = () => { while (i < n && (src[i] === " " || src[i] === "\t")) i++; };
  const wsnl = () => {
    for (;;) {
      while (i < n && /[ \t\r\n]/.test(src[i])) i++;
      if (src[i] === "#") { while (i < n && src[i] !== "\n") i++; continue; }
      break;
    }
  };
  const eol = () => {
    ws();
    if (src[i] === "#") while (i < n && src[i] !== "\n") i++;
    if (i < n && src[i] !== "\n" && src[i] !== "\r") err("expected end of line");
  };

  function basicString() {
    if (src.startsWith('"""', i)) {
      i += 3; if (src[i] === "\n") i++;
      let s = "";
      while (i < n && !src.startsWith('"""', i)) { if (src[i] === "\\") { s += esc(); continue; } s += src[i++]; }
      if (i >= n) err("unterminated multi-line string");
      i += 3; return s;
    }
    i++; let s = "";
    while (i < n && src[i] !== '"') {
      if (src[i] === "\n") err("newline in string");
      if (src[i] === "\\") { s += esc(); continue; }
      s += src[i++];
    }
    if (i >= n) err("unterminated string");
    i++; return s;
  }
  function esc() {
    i++; const c = src[i++];
    const map = { n: "\n", t: "\t", r: "\r", '"': '"', "\\": "\\", b: "\b", f: "\f" };
    if (c in map) return map[c];
    if (c === "u") { const h = src.slice(i, i + 4); i += 4; return String.fromCharCode(parseInt(h, 16)); }
    if (c === "\n") { while (/[ \t\r\n]/.test(src[i])) i++; return ""; }
    err(`bad escape \\${c}`);
  }
  function literalString() {
    if (src.startsWith("'''", i)) {
      i += 3; if (src[i] === "\n") i++;
      const end = src.indexOf("'''", i); if (end < 0) err("unterminated literal string");
      const s = src.slice(i, end); i = end + 3; return s;
    }
    i++; const end = src.indexOf("'", i); if (end < 0) err("unterminated literal string");
    const s = src.slice(i, end); if (s.includes("\n")) err("newline in literal string");
    i = end + 1; return s;
  }
  function key() {
    ws();
    if (src[i] === '"') return basicString();
    if (src[i] === "'") return literalString();
    const m = /^[A-Za-z0-9_-]+/.exec(src.slice(i));
    if (!m) err("expected key");
    i += m[0].length; return m[0];
  }
  function dottedKey() {
    const parts = [key()];
    for (;;) { ws(); if (src[i] === ".") { i++; parts.push(key()); } else break; }
    return parts;
  }
  function value() {
    ws();
    const c = src[i];
    if (c === '"') return basicString();
    if (c === "'") return literalString();
    if (c === "[") {
      i++; const arr = [];
      for (;;) {
        wsnl();
        if (src[i] === "]") { i++; return arr; }
        arr.push(value());
        wsnl();
        if (src[i] === ",") { i++; continue; }
        wsnl();
        if (src[i] === "]") { i++; return arr; }
        err("expected , or ] in array");
      }
    }
    if (c === "{") {
      i++; const obj = {};
      ws();
      if (src[i] === "}") { i++; return obj; }
      for (;;) {
        const k = dottedKey(); ws();
        if (src[i] !== "=") err("expected = in inline table");
        i++; setPath(obj, k, value()); ws();
        if (src[i] === ",") { i++; continue; }
        if (src[i] === "}") { i++; return obj; }
        err("expected , or } in inline table");
      }
    }
    const m = /^[^\s,\]\}#]+/.exec(src.slice(i));
    if (!m) err("expected value");
    i += m[0].length;
    const t = m[0];
    if (t === "true") return true;
    if (t === "false") return false;
    if (/^[+-]?\d[\d_]*$/.test(t)) return parseInt(t.replace(/_/g, ""), 10);
    if (/^[+-]?(\d[\d_]*)?(\.\d[\d_]*)?([eE][+-]?\d+)?$/.test(t) && /\d/.test(t)) return parseFloat(t.replace(/_/g, ""));
    if (/^\d{4}-\d{2}-\d{2}/.test(t)) return t;
    err(`unrecognised value ${t}`);
  }
  function setPath(obj, parts, v) {
    let o = obj;
    for (const p of parts.slice(0, -1)) {
      if (o[p] === undefined) o[p] = {};
      if (typeof o[p] !== "object" || Array.isArray(o[p])) err(`key ${p} is not a table`);
      o = o[p];
    }
    const last = parts[parts.length - 1];
    if (last in o) err(`duplicate key ${parts.join(".")}`);
    o[last] = v;
  }
  function tablePath(parts, isArray) {
    let o = root;
    parts.forEach((p, idx) => {
      const last = idx === parts.length - 1;
      if (last && isArray) {
        if (o[p] === undefined) o[p] = [];
        if (!Array.isArray(o[p])) err(`${p} is not an array of tables`);
        const t = {}; o[p].push(t); o = t; return;
      }
      if (o[p] === undefined) o[p] = {};
      o = Array.isArray(o[p]) ? o[p][o[p].length - 1] : o[p];
    });
    return o;
  }

  while (i < n) {
    wsnl();
    if (i >= n) break;
    if (src[i] === "[") {
      const isArray = src[i + 1] === "[";
      i += isArray ? 2 : 1;
      const parts = dottedKey(); ws();
      if (isArray) { if (!src.startsWith("]]", i)) err("expected ]]"); i += 2; }
      else { if (src[i] !== "]") err("expected ]"); i++; }
      cur = tablePath(parts, isArray);
      eol();
      continue;
    }
    const k = dottedKey(); ws();
    if (src[i] !== "=") err("expected =");
    i++;
    setPath(cur, k, value());
    eol();
  }
  return root;
}
