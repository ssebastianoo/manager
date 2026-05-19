import postgres from 'postgres';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
	console.error('DATABASE_URL environment variable is not defined.');
	process.exit(1);
}

console.log('Connecting to database to check readiness...');

async function waitForDb() {
	const maxRetries = 30;
	const delay = 1000;

	for (let i = 1; i <= maxRetries; i++) {
		try {
			const sql = postgres(databaseUrl, { max: 1, connect_timeout: 2 });
			await sql`SELECT 1`;
			await sql.end();
			console.log('Database is ready!');
			process.exit(0);
		} catch (error) {
			console.log(`Database is not ready yet (attempt ${i}/${maxRetries}): ${(error as Error).message}`);
			await new Promise((resolve) => setTimeout(resolve, delay));
		}
	}

	console.error('Database connection timed out.');
	process.exit(1);
}

waitForDb();
