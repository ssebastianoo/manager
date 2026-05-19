#!/usr/bin/env bun
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { authorizedEmails, user as userTable } from '../src/lib/server/db/schema';
import { eq } from 'drizzle-orm';

async function main() {
	const args = process.argv.slice(2);
	
	// Filter out flags to find the email
	const flags = args.filter(arg => arg.startsWith('--'));
	const emailArg = args.find(arg => !arg.startsWith('--'));
	
	const makeAdmin = flags.includes('--admin');

	if (!emailArg) {
		console.log('\x1b[31m%s\x1b[0m', 'Error: Please specify an email address.');
		console.log('\nUsage:');
		console.log('  bun run authorize <email> [--admin]');
		console.log('\nExamples:');
		console.log('  bun run authorize team-member@example.com');
		console.log('  bun run authorize owner@example.com --admin\n');
		process.exit(1);
	}

	const email = emailArg.trim().toLowerCase();
	const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
	if (!emailRegex.test(email)) {
		console.log('\x1b[31m%s\x1b[0m', `Error: "${email}" is not a valid email address.`);
		process.exit(1);
	}

	const databaseUrl = process.env.DATABASE_URL;
	if (!databaseUrl) {
		console.log('\x1b[31m%s\x1b[0m', 'Error: DATABASE_URL environment variable is not set.');
		process.exit(1);
	}

	console.log(`Connecting to database and authorizing "${email}"...`);
	const queryClient = postgres(databaseUrl);
	const db = drizzle(queryClient);

	try {
		// 1. Authorize the email in authorized_emails table
		const existing = await db
			.select()
			.from(authorizedEmails)
			.where(eq(authorizedEmails.email, email))
			.limit(1);

		if (existing.length > 0) {
			console.log('\x1b[33m%s\x1b[0m', `ℹ Email "${email}" is already authorized.`);
		} else {
			await db.insert(authorizedEmails).values({ email });
			console.log('\x1b[32m%s\x1b[0m', `✔ Email "${email}" has been successfully authorized!`);
		}

		// 2. If --admin is set, find user and promote them
		if (makeAdmin) {
			const users = await db
				.select()
				.from(userTable)
				.where(eq(userTable.email, email))
				.limit(1);

			if (users.length > 0) {
				const user = users[0];
				if (user.role === 'admin') {
					console.log('\x1b[33m%s\x1b[0m', `ℹ User "${user.name}" is already an admin.`);
				} else {
					await db.update(userTable).set({ role: 'admin' }).where(eq(userTable.email, email));
					console.log('\x1b[32m%s\x1b[0m', `✔ User "${user.name}" has been promoted to Admin!`);
				}
			} else {
				console.log('\x1b[34m%s\x1b[0m', `ℹ Note: No registered user found for "${email}" yet. They will be authorized to register, but you will need to promote them to admin once they have signed up.`);
			}
		}
	} catch (error: any) {
		console.error('\x1b[31m%s\x1b[0m', 'Error: Operation failed.', error);
	} finally {
		await queryClient.end();
	}
}

main();
