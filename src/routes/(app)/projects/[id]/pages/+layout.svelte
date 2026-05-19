<script lang="ts">
	import { page } from '$app/stores';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Plus, FileText } from '@lucide/svelte';
	import { enhance } from '$app/forms';

	let { data, children } = $props();

	// Very simple tree logic: we only support flat list for now or visual indentation
	// A true nested tree needs recursive components, but let's stick to a flat list for simplicity if no parentId is heavily used, 
	// or we can just render them all. The prompt said "nested pages", so let's allow parents.
	let rootPages = $derived(data.pages.filter(p => !p.parentId));
	
	function getChildren(parentId: string) {
		return data.pages.filter(p => p.parentId === parentId);
	}
</script>

<!-- The tab content container should fill height -->
<div class="flex h-full min-h-[500px] border-t">
	<!-- Pages Sidebar -->
	<div class="w-64 border-r bg-muted/30 flex flex-col h-full overflow-hidden shrink-0">
		<div class="p-4 border-b shrink-0">
			<form method="POST" action="/projects/{$page.params.id}/pages?/createPage" use:enhance>
				<div class="flex gap-2">
					<Input name="title" placeholder="New Page..." class="h-8 text-sm" required />
					<Button type="submit" size="icon" class="h-8 w-8 shrink-0">
						<Plus class="h-4 w-4" />
					</Button>
				</div>
			</form>
		</div>
		
		<div class="flex-1 overflow-y-auto p-2 space-y-1">
			<!-- Nested tree could be implemented here with recursive component. -->
			{#snippet pageItem(p: any, depth: number)}
				{@const children = getChildren(p.id)}
				<a 
					href="/projects/{$page.params.id}/pages/{p.id}"
					class="flex items-center gap-2 py-1.5 px-2 rounded-md text-sm hover:bg-muted transition-colors {$page.params.page_id === p.id ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground'}"
					style="padding-left: {depth * 1 + 0.5}rem"
				>
					<FileText class="h-3.5 w-3.5 shrink-0" />
					<span class="truncate">{p.title}</span>
				</a>
				{#each children as child}
					{@render pageItem(child, depth + 1)}
				{/each}
			{/snippet}

			{#each rootPages as p}
				{@render pageItem(p, 0)}
			{/each}

			{#if data.pages.length === 0}
				<div class="text-sm text-muted-foreground p-4 text-center">
					No pages yet. Create one above!
				</div>
			{/if}
		</div>
	</div>

	<!-- Editor Area -->
	<div class="flex-1 flex flex-col min-w-0 bg-background overflow-hidden relative">
		{@render children()}
	</div>
</div>
