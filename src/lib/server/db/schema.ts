import { pgTable, serial, text, timestamp, uuid, integer } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const projects = pgTable('projects', {
	id: uuid('id').defaultRandom().primaryKey(),
	name: text('name').notNull(),
	description: text('description'),
	createdAt: timestamp('created_at').defaultNow().notNull()
});

export const tasks = pgTable('tasks', {
	id: uuid('id').defaultRandom().primaryKey(),
	projectId: uuid('project_id')
		.references(() => projects.id, { onDelete: 'cascade' })
		.notNull(),
	title: text('title').notNull(),
	status: text('status', { enum: ['todo', 'in_progress', 'done'] }).default('todo').notNull(),
	priority: integer('priority').default(1).notNull(),
	createdAt: timestamp('created_at').defaultNow().notNull(),
	updatedAt: timestamp('updated_at').defaultNow().notNull()
});

export const pages = pgTable('pages', {
	id: uuid('id').defaultRandom().primaryKey(),
	projectId: uuid('project_id')
		.references(() => projects.id, { onDelete: 'cascade' })
		.notNull(),
	parentId: uuid('parent_id'),
	title: text('title').notNull(),
	content: text('content').default('').notNull(),
	createdAt: timestamp('created_at').defaultNow().notNull(),
	updatedAt: timestamp('updated_at').defaultNow().notNull()
});

export const projectsRelations = relations(projects, ({ many }) => ({
	tasks: many(tasks),
	pages: many(pages)
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
	project: one(projects, {
		fields: [tasks.projectId],
		references: [projects.id]
	})
}));

export const pagesRelations = relations(pages, ({ one, many }) => ({
	project: one(projects, {
		fields: [pages.projectId],
		references: [projects.id]
	}),
	parent: one(pages, {
		fields: [pages.parentId],
		references: [pages.id],
		relationName: 'page_children'
	}),
	children: many(pages, {
		relationName: 'page_children'
	})
}));

export const authorizedEmails = pgTable('authorized_emails', {
	id: uuid('id').defaultRandom().primaryKey(),
	email: text('email').notNull().unique(),
	createdAt: timestamp('created_at').defaultNow().notNull()
});

export * from './auth.schema';

