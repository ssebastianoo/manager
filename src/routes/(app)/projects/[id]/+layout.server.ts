import { error } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { db } from '$lib/server/db';
import { projects } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';

export const load: LayoutServerLoad = async ({ params }) => {
	const projectId = params.id;
	
	const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
	
	if (!project) {
		throw error(404, 'Project not found');
	}

	return {
		project
	};
};
