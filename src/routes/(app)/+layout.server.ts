import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

import { db } from '$lib/server/db';
import { projects } from '$lib/server/db/schema';
import { desc } from 'drizzle-orm';

export const load: LayoutServerLoad = async (event) => {
	const session = event.locals.session;
	if (!session) {
		throw redirect(302, '/login');
	}
	
	const allProjects = await db.select().from(projects).orderBy(desc(projects.createdAt));

	return {
		projects: allProjects
	};
};
