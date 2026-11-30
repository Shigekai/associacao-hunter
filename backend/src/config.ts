import 'dotenv/config';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

function requireHexToken(name: string): string {
  const value = requireEnv(name);
  if (!/^[0-9a-f]{64}$/i.test(value)) {
    throw new Error(
      `Invalid environment variable: ${name} must be 64 hexadecimal characters (openssl rand -hex 32)`,
    );
  }
  return value;
}

export const config = {
  databaseUrl: requireEnv('DATABASE_URL'),
  // Required: without it, cors() would allow every origin.
  frontendUrl: requireEnv('FRONTEND_URL'),
  adminToken: requireHexToken('ADMIN_TOKEN'),
  port: Number(process.env.PORT) || 3001,
};
