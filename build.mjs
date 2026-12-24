// Buzz loads a plugin as one file from a blob URL, with no CSS files and no
// imports, and hands React over at start. So everything is bundled into a
// function of React that `apply` calls.
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { rolldown } from "rolldown";

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const entry = process.argv[2] ?? at("./src/index.tsx");
const out = process.argv[3] ?? at("./dist");

const bundle = await rolldown({
  input: entry,
  external: ["react", "react-dom"],
  platform: "browser",
  moduleTypes: { ".css": "text" },
  transform: {
    jsx: { runtime: "classic" },
    define: { "process.env.NODE_ENV": '"production"' },
  },
  onLog(level, log) {
    if (level === "warn") throw new Error(log.message);
  },
});
const { output } = await bundle.generate({
  format: "iife",
  name: "plugin",
  exports: "named",
  globals: { react: "React", "react-dom": "ReactDOM" },
  minify: false,
  // Addresses in a library's comments look like places the plugin contacts.
  comments: { legal: true, annotation: false, jsdoc: false },
});
if (output.length !== 1) throw new Error("The plugin must be a single file");
const { inject } = await import(new URL("./src/inject.ts", import.meta.url));

// dnd-kit takes two functions from react-dom, which Buzz doesn't hand over.
// React batches by itself, and the portal is only for a container we never set.
const code = `const load = (React) => {
const ReactDOM = {
  unstable_batchedUpdates: (run, value) => run(value),
  createPortal: (children) => children,
};
${output[0].code}
return plugin;
};
export const inject = ${JSON.stringify(inject)};
export const apply = (ctx) => load(ctx.react).apply(ctx);
`;
await mkdir(out, { recursive: true });
await writeFile(`${out}/plugin.js`, code);
await copyFile(at("./manifest.json"), `${out}/manifest.json`);
console.log(`plugin.js ${Math.round(code.length / 1024)} KB`);
