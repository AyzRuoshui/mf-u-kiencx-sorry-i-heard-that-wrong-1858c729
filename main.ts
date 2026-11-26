import fs from "node:fs";
import path from "node:path";

const DEFAULT_OUT_PATH = "/output/entry.txt";
const MAX_CODEPOINTS = 140;

/** 智能音箱听错主人指令后的冷静道歉文案（单行 <= 140 码点） */
const ENTRY_LINE =
  'Sorry, I heard "start a rumor," not "start the Roomba." The block now thinks you lost a turf war to a goose. Should I still vacuum?';

/** 校验并规范化目标输出文件路径，兼容传入目录或文件路径 */
function normalizeOutFile(rawTarget: string): string {
  const trimmed = rawTarget.trim();
  if (!trimmed) {
    throw new Error("Output path must not be empty");
  }
  if (trimmed.endsWith("/") || trimmed.endsWith("\\")) {
    return path.join(trimmed, "entry.txt");
  }
  if (fs.existsSync(trimmed) && fs.statSync(trimmed).isDirectory()) {
    return path.join(trimmed, "entry.txt");
  }
  return trimmed;
}

/** 校验并拼接目录路径下的 entry.txt */
function resolveDirEntry(rawDir: string): string {
  const trimmed = rawDir.trim();
  if (!trimmed) {
    throw new Error("Output directory must not be empty");
  }
  return path.join(trimmed, "entry.txt");
}

/** 解析命令行参数与 MAKEFUN_OUTPUT_DIR 环境变量，确定最终写入路径 */
function resolveOutputPath(argv: string[], env: NodeJS.ProcessEnv): string {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--out" || arg === "--output" || arg === "-o") {
      const value = argv[i + 1];
      if (!value) {
        throw new Error(`Missing value for ${arg}`);
      }
      return normalizeOutFile(value);
    }
    if (arg.startsWith("--out=")) {
      return normalizeOutFile(arg.slice("--out=".length));
    }
    if (arg.startsWith("--output=")) {
      return normalizeOutFile(arg.slice("--output=".length));
    }
    if (arg.startsWith("-o=")) {
      return normalizeOutFile(arg.slice("-o=".length));
    }
    if (arg === "--out-dir") {
      const dir = argv[i + 1];
      if (!dir) {
        throw new Error("Missing value for --out-dir");
      }
      return resolveDirEntry(dir);
    }
    if (arg.startsWith("--out-dir=")) {
      return resolveDirEntry(arg.slice("--out-dir=".length));
    }
  }

  const envOutDir = env.MAKEFUN_OUTPUT_DIR?.trim();
  if (envOutDir) {
    return resolveDirEntry(envOutDir);
  }

  return DEFAULT_OUT_PATH;
}

/** 格式化单行文案并校验 UTF-8 码点数量在 1..140 范围内 */
function formatEntryLine(rawLine: string): string {
  const line = rawLine.replace(/[\r\n]+/g, " ").trim();
  const codepoints = Array.from(line).length;
  if (codepoints === 0 || codepoints > MAX_CODEPOINTS) {
    throw new Error(`Entry length ${codepoints} out of range (1..${MAX_CODEPOINTS})`);
  }
  return line;
}

/** 程序入口：生成单行输出文本并写入目标路径 */
function main(): void {
  const line = formatEntryLine(ENTRY_LINE);
  const outPath = resolveOutputPath(process.argv.slice(2), process.env);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, line, "utf8");
}

main();
