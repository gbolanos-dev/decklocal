// Builds out/DeckLocal.zip in the layout Decky's "Install from ZIP" expects:
// DeckLocal/{dist/index.js, plugin.json, package.json, LICENSE, README.md}
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";

const stage = "out/stage/DeckLocal";
rmSync("out", { recursive: true, force: true });
mkdirSync(`${stage}/dist`, { recursive: true });
cpSync("dist/index.js", `${stage}/dist/index.js`);
for (const f of ["plugin.json", "package.json", "LICENSE", "README.md"]) cpSync(f, `${stage}/${f}`);
execFileSync("zip", ["-qr", "../DeckLocal.zip", "DeckLocal"], { cwd: "out/stage" });
rmSync("out/stage", { recursive: true });
console.log("Created out/DeckLocal.zip");
