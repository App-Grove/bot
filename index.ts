import { fork } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const bots = {
    'Discord Golem': './src/bots/discord-golem/index.ts',
    'Fluxer Golem': './src/bots/fluxer-golem/index.ts',
} satisfies Record<string, string>;

const projectRoot = fileURLToPath(new URL('.', import.meta.url));
const envPath = join(projectRoot, '.env');

if (existsSync(envPath) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envPath);
}

for (const [name, scriptPath] of Object.entries(bots)) {
    const resolvedScriptPath = fileURLToPath(new URL(scriptPath, import.meta.url));

    const child = fork(resolvedScriptPath, {
        cwd: projectRoot,
        env: process.env,
        stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    });

    child.stdout?.on('data', (data: Buffer) => {
        process.stdout.write(`[${name}] ${data.toString()}`);
    });

    child.stderr?.on('data', (data: Buffer) => {
        process.stderr.write(`[${name} ERROR] ${data.toString()}`);
    });
}
