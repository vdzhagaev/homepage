// Runs the Astro CLI. On x86-64 Linux CPUs without AVX the native Astro
// compiler binding dies with SIGILL, so there we point napi-rs at a missing
// native library and let it fall back to the WebAssembly build
// (@astrojs/compiler-binding-wasm32-wasi, installed via pnpm-workspace.yaml).
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

function cpuLacksAvx() {
  if (process.platform !== 'linux' || process.arch !== 'x64') return false;
  try {
    const flags = readFileSync('/proc/cpuinfo', 'utf8').match(/^flags\s*:(.*)$/m);
    return flags ? !/\bavx\b/.test(flags[1]) : false;
  } catch {
    return false;
  }
}

const env = { ...process.env };
const nodeArgs = [];
if (cpuLacksAvx() && !env.NAPI_RS_NATIVE_LIBRARY_PATH) {
  env.NAPI_RS_NATIVE_LIBRARY_PATH = '/nonexistent/use-wasm-fallback.node';
  nodeArgs.push('--disable-warning=ExperimentalWarning'); // "WASI is an experimental feature"
}

const cli = fileURLToPath(new URL('../node_modules/astro/bin/astro.mjs', import.meta.url));
const child = spawn(process.execPath, [...nodeArgs, cli, ...process.argv.slice(2)], { stdio: 'inherit', env });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig));
child.on('exit', (code, signal) => process.exit(signal ? 1 : (code ?? 1)));
