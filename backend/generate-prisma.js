import { execSync } from 'child_process';

try {
  console.log('Generating Prisma client...');
  execSync('prisma generate', { cwd: __dirname, stdio: 'inherit' });
  console.log('✅ Prisma client generated successfully');
} catch (error) {
  console.error('❌ Failed to generate Prisma client:', error.message);
  process.exit(1);
}
