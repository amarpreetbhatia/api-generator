#!/usr/bin/env node
import { Command } from 'commander';
import path from 'path';
import fs from 'fs';
import { createProject } from './lib/createProject';

const program = new Command();

program
  .name('api-generator')
  .description('Scaffold a Node.js + TypeScript + Express microservice with logging and config')
  .argument('[apiName]', 'Name of the initial API endpoint (e.g. users)')
  .option('-d, --dir <path>', 'Target directory to create the project in', '.')
  .option('--package-manager <pm>', 'npm | pnpm | yarn', 'npm')
  .action(async (apiName: string | undefined, options: { dir: string; packageManager: string }) => {
    const resolvedDir = path.resolve(process.cwd(), options.dir);
    const templateDir = path.resolve(__dirname, '..', 'templates', 'service');

    if (!fs.existsSync(templateDir)) {
      console.error('Template directory not found:', templateDir);
      process.exit(1);
    }

    const endpointName = apiName && apiName.trim().length > 0 ? apiName.trim() : 'hello';
    const pm = (['npm', 'yarn', 'pnpm'] as const).includes(options.packageManager as any)
      ? (options.packageManager as 'npm' | 'yarn' | 'pnpm')
      : 'npm';

    await createProject({
      targetDirectory: resolvedDir,
      templateDirectory: templateDir,
      endpointName,
      packageManager: pm
    });
  });

program.parseAsync();


