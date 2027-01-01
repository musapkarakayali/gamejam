import { fileURLToPath } from "node:url";
const demoFile = (name) =>
  fileURLToPath(new URL("./demo/" + name, import.meta.url));
export default ({ mode }) =>
  mode === "showcase"
    ? {
        build: {
          outDir: "showcase",
          target: "es2022",
          chunkSizeWarningLimit: 850,
        },
        resolve: {
          alias: [
            { find: /^node:sqlite$/, replacement: demoFile("sqlite.mjs") },
            { find: /^node:crypto$/, replacement: demoFile("crypto.mjs") },
          ],
        },
      }
    : {};
