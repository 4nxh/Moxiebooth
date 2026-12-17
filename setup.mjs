import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
const win = process.platform === "win32";
const python = win ? "python" : "python3";
const venv = win ? ".envcam/Scripts/python.exe" : ".envcam/bin/python";
function run(program, ...args) {
  const result = spawnSync(program, args, {
    stdio: "inherit",
    env: { ...process.env, UV_HTTP_TIMEOUT: "600" },
  });
  if (result.status !== 0) throw result.error || Error(program + " failed");
}
function uv(...args) {
  if (spawnSync("uv", ["--version"]).status === 0) run("uv", ...args);
  else run(python, "-m", "uv", ...args);
}
if (!existsSync(venv)) uv("venv", ".envcam", "--python", "3.12");
const gpu = spawnSync("nvidia-smi", ["-L"]).status === 0;
const install = ["pip", "install", "--python", venv];
if (process.platform !== "darwin") {
  uv(
    ...install,
    "torch==2.11.0",
    "torchvision==0.26.0",
    "--index-url",
    "https://download.pytorch.org/whl/" + (gpu ? "cu128" : "cpu"),
  );
}
uv(...install, "-r", "requirements.txt");
run(venv, "weights.py");
