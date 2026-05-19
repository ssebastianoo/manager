<script lang="ts">
	import { page } from '$app/stores';
	import { Tabs, TabsList, TabsTrigger } from '$lib/components/ui/tabs';
	import { goto } from '$app/navigation';
	import { LayoutDashboard, FileText } from '@lucide/svelte';

	let { data, children } = $props();

	// Derived store for current tab based on pathname
	let currentTab = $derived($page.url.pathname.includes('/pages') ? 'pages' : 'tasks');

	function handleTabChange(value: string) {
		if (value === 'tasks') {
			goto(`/projects/${data.project.id}`);
		} else if (value === 'pages') {
			goto(`/projects/${data.project.id}/pages`);
		}
	}
</script>

<div class="flex flex-col h-full overflow-hidden">
	<div class="border-b bg-background px-8 py-6 shrink-0">
		<h1 class="text-3xl font-bold tracking-tight">{data.project.name}</h1>
		{#if data.project.description}
			<p class="text-muted-foreground mt-2">{data.project.description}</p>
		{/if}

		<div class="mt-6">
			<Tabs value={currentTab} onValueChange={handleTabChange} class="w-full max-w-md">
				<TabsList class="grid w-full grid-cols-2">
					<TabsTrigger value="tasks">
						<LayoutDashboard class="mr-2 h-4 w-4" />
						Tasks
					</TabsTrigger>
					<TabsTrigger value="pages">
						<FileText class="mr-2 h-4 w-4" />
						Pages
					</TabsTrigger>
				</TabsList>
			</Tabs>
		</div>
	</div>

	<div class="flex-1 overflow-auto">
		{@render children()}
	</div>
</div>
