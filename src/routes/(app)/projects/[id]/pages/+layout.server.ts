import type { LayoutServerLoad } from './$types';
import { db } from '$lib/server/db';
import { pages } from '$lib/server/db/schema';
import { eq, desc } from 'drizzle-orm';

export const load: LayoutServerLoad = async ({ params }) => {
	const projectId = params.id;
	
	const allPages = await db
		.select()
		.from(pages)
		.where(eq(pages.projectId, projectId))
		.orderBy(desc(pages.createdAt));
		
	return {
		pages: allPages
	};
};
