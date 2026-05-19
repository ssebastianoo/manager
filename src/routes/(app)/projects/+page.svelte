<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Textarea } from '$lib/components/ui/textarea';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '$lib/components/ui/card';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Plus, Folder } from '@lucide/svelte';

	let { data, form } = $props();
</script>

<div class="p-8 max-w-6xl mx-auto space-y-8">
	<div class="flex items-center justify-between">
		<div>
			<h1 class="text-3xl font-bold tracking-tight">Projects</h1>
			<p class="text-muted-foreground mt-1">Manage your team's projects and workspaces.</p>
		</div>

		<Dialog.Root>
			<Dialog.Trigger>
				<Button>
					<Plus class="mr-2 h-4 w-4" />
					New Project
				</Button>
			</Dialog.Trigger>
			<Dialog.Content class="sm:max-w-[425px]">
				<Dialog.Header>
					<Dialog.Title>Create Project</Dialog.Title>
					<Dialog.Description>
						Add a new project to start managing tasks and pages.
					</Dialog.Description>
				</Dialog.Header>
				<form method="POST" action="?/create">
					<div class="grid gap-4 py-4">
						<div class="grid gap-2">
							<Label for="name">Name</Label>
							<Input id="name" name="name" placeholder="E.g. Website Redesign" required />
						</div>
						<div class="grid gap-2">
							<Label for="description">Description (Optional)</Label>
							<Textarea id="description" name="description" placeholder="Brief details about the project..." />
						</div>
					</div>
					<Dialog.Footer>
						<Button type="submit">Create Project</Button>
					</Dialog.Footer>
				</form>
			</Dialog.Content>
		</Dialog.Root>
	</div>

	{#if data.projects && data.projects.length > 0}
		<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
			{#each data.projects as project}
				<a href="/projects/{project.id}" class="block transition-transform hover:-translate-y-1">
					<Card class="h-full hover:border-primary/50 transition-colors">
						<CardHeader>
							<div class="flex items-center justify-between mb-2">
								<div class="p-2 bg-primary/10 rounded-md">
									<Folder class="h-5 w-5 text-primary" />
								</div>
							</div>
							<CardTitle>{project.name}</CardTitle>
							{#if project.description}
								<CardDescription class="line-clamp-2">{project.description}</CardDescription>
							{/if}
						</CardHeader>
					</Card>
				</a>
			{/each}
		</div>
	{:else}
		<div class="flex min-h-[400px] flex-col items-center justify-center rounded-lg border border-dashed text-center animate-in fade-in-50">
			<div class="mx-auto flex max-w-[420px] flex-col items-center justify-center text-center">
				<div class="flex h-20 w-20 items-center justify-center rounded-full bg-muted">
					<Folder class="h-10 w-10 text-muted-foreground" />
				</div>
				<h2 class="mt-6 text-xl font-semibold">No projects created</h2>
				<p class="mt-2 text-center text-sm font-normal leading-6 text-muted-foreground">
					You haven't created any projects yet. Start by creating a new project to manage tasks.
				</p>
			</div>
		</div>
	{/if}
</div>
