<script lang="ts">
	import { page } from '$app/stores';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import { FolderGit2, LogOut, Settings, User, Shield } from '@lucide/svelte';
	import { authClient } from '$lib/auth-client';
	import { goto } from '$app/navigation';
	import { Button } from '$lib/components/ui/button';
	import { ScrollArea } from '$lib/components/ui/scroll-area';

	let { data, children } = $props();

	async function handleSignOut() {
		await authClient.signOut();
		goto('/login');
	}
</script>

<Sidebar.Provider>
	<Sidebar.Root>
		<Sidebar.Header class="p-4 border-b">
			<div class="flex items-center gap-2 font-semibold">
				<div class="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
					<FolderGit2 class="h-4 w-4" />
				</div>
				Manager
			</div>
		</Sidebar.Header>

		<Sidebar.Content>
			<ScrollArea class="h-full">
				<Sidebar.Group>
					<Sidebar.GroupLabel>Projects</Sidebar.GroupLabel>
					<Sidebar.GroupContent>
						<Sidebar.Menu>
							<Sidebar.MenuItem>
								<Sidebar.MenuButton isActive={$page.url.pathname === '/projects'}>
									{#snippet child({ props })}
										<a href="/projects" {...props}>All Projects</a>
									{/snippet}
								</Sidebar.MenuButton>
							</Sidebar.MenuItem>
							{#each data.projects as project}
								<Sidebar.MenuItem>
									<Sidebar.MenuButton 
										isActive={$page.url.pathname.startsWith(`/projects/${project.id}`)}>
										{#snippet child({ props })}
											<a href="/projects/{project.id}" {...props}>{project.name}</a>
										{/snippet}
									</Sidebar.MenuButton>
								</Sidebar.MenuItem>
							{/each}
						</Sidebar.Menu>
					</Sidebar.GroupContent>
				</Sidebar.Group>

				{#if data.user && (data.user as any).role === 'admin'}
					<Sidebar.Group>
						<Sidebar.GroupLabel>Administration</Sidebar.GroupLabel>
						<Sidebar.GroupContent>
							<Sidebar.Menu>
								<Sidebar.MenuItem>
									<Sidebar.MenuButton isActive={$page.url.pathname === '/admin'}>
										{#snippet child({ props })}
											<a href="/admin" {...props} class="flex items-center gap-2">
												<Shield class="h-4 w-4" />
												<span>Authorized Emails</span>
											</a>
										{/snippet}
									</Sidebar.MenuButton>
								</Sidebar.MenuItem>
							</Sidebar.Menu>
						</Sidebar.GroupContent>
					</Sidebar.Group>
				{/if}

			</ScrollArea>
		</Sidebar.Content>

		<Sidebar.Footer class="p-4 border-t">
			<div class="flex items-center justify-between">
				<div class="flex items-center gap-2 text-sm font-medium">
					<div class="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
						<User class="h-4 w-4" />
					</div>
					<div class="grid gap-0.5 leading-none">
						<span>{data.user?.name}</span>
						<span class="text-xs text-muted-foreground">{(data.user as any)?.role || 'Member'}</span>
					</div>
				</div>
				<Button variant="ghost" size="icon" onclick={handleSignOut} title="Sign Out">
					<LogOut class="h-4 w-4" />
					<span class="sr-only">Sign out</span>
				</Button>
			</div>
		</Sidebar.Footer>
	</Sidebar.Root>

	<Sidebar.Inset class="flex flex-1 flex-col">
		<header class="flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
			<Sidebar.Trigger />
			<div class="w-full">
				<!-- Header slot or breadcrumbs -->
			</div>
		</header>
		<main class="flex-1 overflow-auto bg-muted/20">
			{@render children()}
		</main>
	</Sidebar.Inset>
</Sidebar.Provider>
