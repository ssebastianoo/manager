import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
	console.error('DATABASE_URL environment variable is not defined.');
	process.exit(1);
}

console.log('Running database migrations programmatically...');

const migrationClient = postgres(databaseUrl, { max: 1 });
const db = drizzle(migrationClient);

async function main() {
	try {
		await migrate(db, { migrationsFolder: 'drizzle' });
		console.log('Migrations applied successfully!');
		await migrationClient.end();
		process.exit(0);
	} catch (error) {
		console.error('Error applying migrations:', error);
		await migrationClient.end();
		process.exit(1);
	}
}

main();
