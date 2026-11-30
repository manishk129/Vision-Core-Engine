// Vitest doesn't read .env the way `bun run` does; load it so e2e boots like the app.
try {
  process.loadEnvFile();
} catch {
  // No .env file: rely on the real environment.
}
