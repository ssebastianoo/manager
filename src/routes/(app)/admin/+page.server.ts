import { error, redirect, fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { db } from '$lib/server/db';
import { authorizedEmails, user as userTable, session as sessionTable } from '$lib/server/db/schema';
import { eq, desc } from 'drizzle-orm';

export const load: PageServerLoad = async (event) => {
	const user = event.locals.user;
	if (!user || (user as any).role !== 'admin') {
		throw error(403, 'Forbidden: Admin access required');
	}

	// Fetch all authorized emails, left joined with registered user details
	const whitelisted = await db
		.select({
			id: authorizedEmails.id,
			email: authorizedEmails.email,
			createdAt: authorizedEmails.createdAt,
			registeredUser: {
				id: userTable.id,
				name: userTable.name,
				image: userTable.image,
				role: userTable.role
			}
		})
		.from(authorizedEmails)
		.leftJoin(userTable, eq(authorizedEmails.email, userTable.email))
		.orderBy(desc(authorizedEmails.createdAt));

	return {
		authorizedEmails: whitelisted
	};
};

export const actions: Actions = {
	authorize: async ({ request, locals }) => {
		const currentUser = locals.user;
		if (!currentUser || (currentUser as any).role !== 'admin') {
			throw error(403, 'Forbidden');
		}

		const formData = await request.formData();
		const email = formData.get('email')?.toString().trim().toLowerCase();

		if (!email) {
			return fail(400, { message: 'Email is required' });
		}

		// Simple email validation regex
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!emailRegex.test(email)) {
			return fail(400, { message: 'Invalid email address' });
		}

		try {
			// Check if already whitelisted
			const existing = await db
				.select()
				.from(authorizedEmails)
				.where(eq(authorizedEmails.email, email))
				.limit(1);

			if (existing.length > 0) {
				return fail(400, { message: 'Email is already authorized' });
			}

			await db.insert(authorizedEmails).values({ email });
			return { success: true };
		} catch (err: any) {
			console.error('Failed to authorize email:', err);
			return fail(500, { message: 'Failed to authorize email' });
		}
	},

	deauthorize: async ({ request, locals }) => {
		const currentUser = locals.user;
		if (!currentUser || (currentUser as any).role !== 'admin') {
			throw error(403, 'Forbidden');
		}

		const formData = await request.formData();
		const emailId = formData.get('id')?.toString();
		const email = formData.get('email')?.toString().toLowerCase();

		if (!emailId || !email) {
			return fail(400, { message: 'Missing required fields' });
		}

		try {
			// Prevent deleting own email authorization to avoid self-lockout
			if (email === currentUser.email.toLowerCase()) {
				return fail(400, { message: 'You cannot deauthorize your own email!' });
			}

			// Delete from whitelist
			await db.delete(authorizedEmails).where(eq(authorizedEmails.id, emailId));

			// Find corresponding user
			const userRecord = await db
				.select()
				.from(userTable)
				.where(eq(userTable.email, email))
				.limit(1);

			if (userRecord.length > 0) {
				// Delete all active sessions for this user to instantly evict them
				await db.delete(sessionTable).where(eq(sessionTable.userId, userRecord[0].id));
			}

			return { success: true };
		} catch (err: any) {
			console.error('Failed to deauthorize email:', err);
			return fail(500, { message: 'Failed to deauthorize email' });
		}
	}
};
