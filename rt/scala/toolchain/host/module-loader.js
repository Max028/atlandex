/**
 * Turn linker output into something the browser can `import()`.
 *
 * The JavaScript target is a single file. The WebAssembly target is three - `main.js`,
 * `__loader.js` and `main.wasm` - that reference each other by relative name, and the
 * emitted loader resolves the `.wasm` against `import.meta.url`. There is no directory to
 * serve them from, so each file becomes a `data:` URL and the entry module's relative
 * references are rewritten to those URLs before it is imported.
 *
 * `data:` URLs rather than `blob:` URLs: a blob URL is a separate network request for every
 * linked program, it shows up in the worker devtools on every compile, and it cannot be
 * cached. A data URL is self-contained in the module source, needs no object-URL lifetime
 * management, and survives being imported from a data-URL worker.
 */

const MIME = {
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".wasm": "application/wasm",
  ".map": "application/json",
};

function mimeFor(name) {
  const dot = name.lastIndexOf(".");
  return MIME[name.slice(dot)] ?? "application/octet-stream";
}

/** Base64-encode bytes without exceeding the argument limit of `String.fromCharCode`. */
function toBase64(bytes) {
  const chunk = 0x8000;
  let binary = "";
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

function toDataURL(bytes, mime) {
  return `data:${mime};base64,${toBase64(bytes)}`;
}

function textToDataURL(text, mime = "text/javascript") {
  return toDataURL(new TextEncoder().encode(text), mime);
}

function escapeForRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * @param {{target: string, code?: string, jsFileName?: string,
 *   files?: Array<{name: string, bytes: Uint8Array}>}} link linker output
 * @returns {{url: string, revoke: () => void}}
 */
export function createLinkedModuleURL(link) {
  if (link.target !== "wasm") {
    return { url: textToDataURL(link.code), revoke: () => {} };
  }

  const entryName = link.jsFileName;
  const entry = link.files.find((file) => file.name === entryName);
  if (!entry) throw new Error(`Linker did not emit the entry module ${entryName}`);

  const urls = new Map();
  for (const file of link.files) {
    if (file.name === entryName) continue;
    urls.set(file.name, toDataURL(file.bytes, mimeFor(file.name)));
  }

  let code = new TextDecoder().decode(entry.bytes);
  for (const [name, url] of urls) {
    // The emitter writes these as "./name" in imports and in the loader call.
    code = code.replace(new RegExp(`(["'])\\./${escapeForRegExp(name)}\\1`, "g"), JSON.stringify(url));
  }

  return {
    url: textToDataURL(code),
    // Kept for the caller: a data URL owns no external resource, so there is nothing to free.
    revoke: () => {},
  };
}

/** Total size of a link result, for reporting. */
export function linkedSize(link) {
  if (link.target !== "wasm") return link.code.length;
  return link.files.reduce((total, file) => total + file.bytes.length, 0);
}
