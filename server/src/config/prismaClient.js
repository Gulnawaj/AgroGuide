import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis;

/**
 * Singleton PrismaClient instance to avoid connection pool exhaustion
 * during hot reloads in development.
 */
export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log:
      process.env.NODE_ENV === 'development'
        ? ['query', 'error', 'warn']
        : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

// Graceful disconnect on process termination signals
const gracefulShutdown = async (signal) => {
  try {
    await prisma.$disconnect();
    console.log(`Prisma disconnected cleanly on ${signal}.`);
  } catch (error) {
    console.error(`Error disconnecting Prisma on ${signal}:`, error);
  } finally {
    process.exit(0);
  }
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

export default prisma;
