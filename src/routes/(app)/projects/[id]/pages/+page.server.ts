import type { Actions } from './$types';
import { db } from '$lib/server/db';
import { pages } from '$lib/server/db/schema';
import { fail, redirect } from '@sveltejs/kit';

export const actions: Actions = {
	createPage: async ({ request, params }) => {
		const formData = await request.formData();
		const title = formData.get('title')?.toString();
		const parentId = formData.get('parentId')?.toString() || null;
		
		if (!title) return fail(400, { error: 'Title is required' });
		
		const [newPage] = await db.insert(pages).values({
			title,
			projectId: params.id,
			parentId
		}).returning();
		
		throw redirect(303, `/projects/${params.id}/pages/${newPage.id}`);
	}
};
