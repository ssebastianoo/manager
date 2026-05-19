import { error, fail, redirect } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { db } from '$lib/server/db';
import { pages } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';

export const load: PageServerLoad = async ({ params }) => {
	const pageId = params.page_id;
	const projectId = params.id;
	
	const [currentPage] = await db
		.select()
		.from(pages)
		.where(and(eq(pages.id, pageId), eq(pages.projectId, projectId)));
		
	if (!currentPage) {
		throw error(404, 'Page not found');
	}
	
	return {
		currentPage
	};
};

export const actions: Actions = {
	updatePage: async ({ request, params }) => {
		const formData = await request.formData();
		const title = formData.get('title')?.toString();
		const content = formData.get('content')?.toString() || '';
		
		if (!title) return fail(400, { error: 'Title is required' });
		
		await db.update(pages)
			.set({ title, content, updatedAt: new Date() })
			.where(and(eq(pages.id, params.page_id), eq(pages.projectId, params.id)));
	},
	deletePage: async ({ params }) => {
		await db.delete(pages).where(and(eq(pages.id, params.page_id), eq(pages.projectId, params.id)));
		throw redirect(303, `/projects/${params.id}/pages`);
	}
};
