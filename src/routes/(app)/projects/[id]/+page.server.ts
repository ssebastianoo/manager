import type { PageServerLoad, Actions } from './$types';
import { db } from '$lib/server/db';
import { tasks } from '$lib/server/db/schema';
import { eq, desc } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ params }) => {
	const projectId = params.id;
	const projectTasks = await db.select().from(tasks).where(eq(tasks.projectId, projectId)).orderBy(desc(tasks.createdAt));
	
	return {
		tasks: projectTasks
	};
};

export const actions: Actions = {
	createTask: async ({ request, params }) => {
		const formData = await request.formData();
		const title = formData.get('title')?.toString();
		const status = (formData.get('status')?.toString() || 'todo') as 'todo' | 'in_progress' | 'done';
		
		if (!title) return fail(400, { error: 'Title is required' });
		
		await db.insert(tasks).values({
			title,
			status,
			projectId: params.id
		});
	},
	updateStatus: async ({ request }) => {
		const formData = await request.formData();
		const taskId = formData.get('taskId')?.toString();
		const status = formData.get('status')?.toString();
		
		if (!taskId || !status) return fail(400, { error: 'Invalid data' });
		if (status !== 'todo' && status !== 'in_progress' && status !== 'done') {
			return fail(400, { error: 'Invalid status value' });
		}
		
		await db.update(tasks).set({ status }).where(eq(tasks.id, taskId));
	},
	deleteTask: async ({ request }) => {
		const formData = await request.formData();
		const taskId = formData.get('taskId')?.toString();
		
		if (!taskId) return fail(400, { error: 'Invalid task ID' });
		
		await db.delete(tasks).where(eq(tasks.id, taskId));
	}
};
