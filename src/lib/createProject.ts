import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';

type CreateProjectOptions = {
  targetDirectory: string;
  templateDirectory: string;
  endpointName: string;
  packageManager: 'npm' | 'yarn' | 'pnpm';
};

function ensureDirectory(directoryPath: string): void {
  if (!fs.existsSync(directoryPath)) {
    fs.mkdirSync(directoryPath, { recursive: true });
  }
}

function copyWithSubstitution(src: string, dest: string, replacements: Record<string, string>): void {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    ensureDirectory(dest);
    const entries = fs.readdirSync(src);
    for (const entry of entries) {
      copyWithSubstitution(
        path.join(src, entry),
        path.join(dest, entry.replace('__endpoint__', replacements['__endpoint__'])),
        replacements
      );
    }
  } else {
    let content = fs.readFileSync(src, 'utf8');
    for (const [key, value] of Object.entries(replacements)) {
      const regex = new RegExp(key, 'g');
      content = content.replace(regex, value);
    }
    ensureDirectory(path.dirname(dest));
    fs.writeFileSync(dest, content, 'utf8');
  }
}

export async function createProject(options: CreateProjectOptions): Promise<void> {
  const { targetDirectory, templateDirectory, endpointName, packageManager } = options;

  ensureDirectory(targetDirectory);
  const projectName = path.basename(path.resolve(targetDirectory));

  const replacements: Record<string, string> = {
    '__service_name__': projectName,
    '__endpoint__': endpointName,
    '__Endpoint__': endpointName.charAt(0).toUpperCase() + endpointName.slice(1),
  };

  copyWithSubstitution(templateDirectory, targetDirectory, replacements);

  // Generate .env.example (dotfiles aren't stored in template)
  const envExamplePath = path.join(targetDirectory, '.env.example');
  if (!fs.existsSync(envExamplePath)) {
    const envExample = [
      '# Copy to .env and adjust values',
      'NODE_ENV=development',
      'PORT=3000',
      'LOG_LEVEL=info',
      '# DATABASE_URL=postgresql://user:pass@localhost:5432/db?schema=public',
      ''
    ].join('\n');
    fs.writeFileSync(envExamplePath, envExample, 'utf8');
  }

  const installCmd = packageManager === 'yarn' ? 'yarn' : packageManager;
  const installArgs = packageManager === 'yarn' ? [] : ['install'];

  console.log(`\nInstalling dependencies with ${packageManager}...`);
  const result = spawnSync(installCmd, installArgs, { cwd: targetDirectory, stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.status !== 0) {
    console.error('Dependency installation failed. You can run it manually later.');
  }

  console.log(`\nDone. Next steps:\n`);
  console.log(`  cd ${targetDirectory}`);
  if (packageManager === 'yarn') {
    console.log('  yarn dev');
  } else if (packageManager === 'pnpm') {
    console.log('  pnpm dev');
  } else {
    console.log('  npm run dev');
  }
}


