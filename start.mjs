import { spawn } from "node:child_process";
const python =
  process.platform === "win32"
    ? ".envcam/Scripts/python.exe"
    : ".envcam/bin/python";
const test = process.argv.includes("--test");
const port = test ? "8769" : "8765";
console.log("Moxie Booth → http://127.0.0.1:" + port);
const server = spawn(
  python,
  ["-m", "uvicorn", "server:app", "--host", "127.0.0.1", "--port", port],
  {
    stdio: "inherit",
    env: test
      ? { ...process.env, MOXIE_GALLERY: "tests/gallery" }
      : process.env,
  },
);
server.on("exit", (code) => (process.exitCode = code ?? 0));

