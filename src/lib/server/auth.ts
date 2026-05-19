import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { admin } from 'better-auth/plugins';
import { env } from '$env/dynamic/private';
import { getRequestEvent } from '$app/server';
import { db } from '$lib/server/db';
import { authorizedEmails, user as userTable } from '$lib/server/db/schema';
import { count, eq } from 'drizzle-orm';
import { APIError } from 'better-auth/api';

export const auth = betterAuth({
	baseURL: env.ORIGIN,
	secret: env.BETTER_AUTH_SECRET,
	database: drizzleAdapter(db, { provider: 'pg' }),
	emailAndPassword: { enabled: true },
	socialProviders: {
		github: {
			clientId: env.GITHUB_CLIENT_ID,
			clientSecret: env.GITHUB_CLIENT_SECRET
		}
	},
	databaseHooks: {
		user: {
			create: {
				before: async (user) => {
					const email = (user.email || '').toLowerCase();

					// If there are no users in the database, this is the very first registration.
					// Make them admin and auto-authorize their email.
					const userCountResult = await db.select({ count: count() }).from(userTable);
					const userCount = userCountResult[0]?.count ?? 0;

					if (userCount === 0) {
						user.role = 'admin';
						
						// Insert their email into authorized list
						const existing = await db
							.select()
							.from(authorizedEmails)
							.where(eq(authorizedEmails.email, email))
							.limit(1);
							
						if (existing.length === 0) {
							await db.insert(authorizedEmails).values({
								email: email
							});
						}
						return { data: user };
					}

					// Otherwise, reject registration if the email is not in the authorized list
					const whitelisted = await db
						.select()
						.from(authorizedEmails)
						.where(eq(authorizedEmails.email, email))
						.limit(1);

					if (whitelisted.length === 0) {
						throw new APIError('UNAUTHORIZED', {
							message: 'This email address is not authorized to register.'
						});
					}

					return { data: user };
				}
			}
		},
		session: {
			create: {
				before: async (session) => {
					// Verify user exists and email is whitelisted
					const userRecord = await db
						.select()
						.from(userTable)
						.where(eq(userTable.id, session.userId))
						.limit(1);

					if (userRecord.length === 0) {
						throw new APIError('UNAUTHORIZED', {
							message: 'User account not found.'
						});
					}

					const email = (userRecord[0].email || '').toLowerCase();
					const whitelisted = await db
						.select()
						.from(authorizedEmails)
						.where(eq(authorizedEmails.email, email))
						.limit(1);

					if (whitelisted.length === 0) {
						throw new APIError('UNAUTHORIZED', {
							message: 'Your email address is no longer authorized. Please contact an admin.'
						});
					}

					return { data: session };
				}
			}
		}
	},
	plugins: [
		admin(),
		sveltekitCookies(getRequestEvent) // make sure this is the last plugin in the array
	]
});

