import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const bots = {
    'Discord Golem': './src/bots/discord-golem/index.ts',
} satisfies Record<string, string>;

const projectRoot = fileURLToPath(new URL('.', import.meta.url));

for (const [name, scriptPath] of Object.entries(bots)) {
    const resolvedScriptPath = fileURLToPath(new URL(scriptPath, import.meta.url));

    const child = fork(resolvedScriptPath, {
        cwd: projectRoot,
        stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    });

    child.stdout?.on('data', (data: Buffer) => {
        process.stdout.write(`[${name}] ${data.toString()}`);
    });

    child.stderr?.on('data', (data: Buffer) => {
        process.stderr.write(`[${name} ERROR] ${data.toString()}`);
    });
}
