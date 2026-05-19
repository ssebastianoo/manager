<script lang="ts">
	import { enhance } from '$app/forms';
	import { toast } from 'svelte-sonner';
	import { Mail, Plus, Trash2, Shield, User, Loader2, UserCheck, Clock } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import type { PageData } from './$types';

	let { data } = $props<{ data: PageData }>();

	let email = $state('');
	let authorizing = $state(false);
	let deauthorizingId = $state<string | null>(null);

	// Safe format for date
	function formatDate(dateVal: Date | string) {
		const date = new Date(dateVal);
		return date.toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			year: 'numeric'
		});
	}
</script>

<div class="container mx-auto p-6 max-w-6xl space-y-8">
	<!-- Page Header -->
	<div class="flex flex-col gap-1">
		<h1 class="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-3">
			<Shield class="h-8 w-8 text-primary" />
			Administration
		</h1>
		<p class="text-muted-foreground">
			Manage authorized email addresses for your team. Only whitelisted emails are permitted to register or log in.
		</p>
	</div>

	<div class="grid gap-8 md:grid-cols-3">
		<!-- Left side: Authorize Form -->
		<div class="md:col-span-1">
			<Card class="sticky top-6">
				<CardHeader>
					<CardTitle class="text-lg flex items-center gap-2">
						<Plus class="h-5 w-5 text-primary" />
						Authorize Email
					</CardTitle>
					<CardDescription>
						Whitelisting a new email address allows a team member to sign up or log in.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<form
						method="POST"
						action="?/authorize"
						use:enhance={() => {
							authorizing = true;
							return async ({ result, update }) => {
								authorizing = false;
								if (result.type === 'success') {
									toast.success('Email address authorized successfully.');
									email = '';
									await update();
								} else if (result.type === 'failure') {
									toast.error((result.data as any)?.message || 'Failed to authorize email.');
								}
							};
						}}
						class="space-y-4"
					>
						<div class="space-y-2">
							<Label for="email">Email Address</Label>
							<div class="relative">
								<Mail class="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
								<Input
									id="email"
									name="email"
									type="email"
									placeholder="name@example.com"
									class="pl-9"
									bind:value={email}
									required
									disabled={authorizing}
								/>
							</div>
						</div>

						<Button type="submit" class="w-full" disabled={authorizing}>
							{#if authorizing}
								<Loader2 class="mr-2 h-4 w-4 animate-spin" />
								Authorizing...
							{:else}
								<Plus class="mr-2 h-4 w-4" />
								Authorize Member
							{/if}
						</Button>
					</form>
				</CardContent>
			</Card>
		</div>

		<!-- Right side: Table of Authorized Emails -->
		<div class="md:col-span-2">
			<Card>
				<CardHeader>
					<CardTitle class="text-lg flex items-center gap-2">
						<UserCheck class="h-5 w-5 text-primary" />
						Authorized Team Members
					</CardTitle>
					<CardDescription>
						All emails currently whitelisted to access the platform.
					</CardDescription>
				</CardHeader>
				<CardContent class="p-0">
					<div class="overflow-x-auto">
						<table class="w-full text-left border-collapse">
							<thead>
								<tr class="border-b bg-muted/30 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
									<th class="p-4 pl-6">Email Address</th>
									<th class="p-4">Status</th>
									<th class="p-4">Authorized On</th>
									<th class="p-4 pr-6 text-right">Actions</th>
								</tr>
							</thead>
							<tbody class="divide-y divide-border text-sm">
								{#each data.authorizedEmails as item (item.id)}
									<tr class="hover:bg-muted/10 transition-colors">
										<!-- Email Info / User Avatar if Registered -->
										<td class="p-4 pl-6">
											{#if item.registeredUser}
												<div class="flex items-center gap-3">
													{#if item.registeredUser.image}
														<img
															src={item.registeredUser.image}
															alt={item.registeredUser.name}
															class="h-9 w-9 rounded-full border bg-muted"
														/>
													{:else}
														<div class="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary font-bold border">
															{item.registeredUser.name?.charAt(0).toUpperCase() || 'U'}
														</div>
													{/if}
													<div class="grid gap-0.5 leading-none">
														<span class="font-medium text-foreground">{item.registeredUser.name}</span>
														<span class="text-xs text-muted-foreground">{item.email}</span>
													</div>
												</div>
											{:else}
												<div class="flex items-center gap-3">
													<div class="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-muted-foreground border">
														<Mail class="h-4 w-4" />
													</div>
													<div class="grid gap-0.5 leading-none">
														<span class="font-medium text-foreground">{item.email}</span>
														<span class="text-xs text-muted-foreground">Not registered yet</span>
													</div>
												</div>
											{/if}
										</td>

										<!-- Status Badge -->
										<td class="p-4">
											{#if item.registeredUser}
												<div class="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-500 dark:bg-emerald-500/20">
													<span class="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
													Active ({item.registeredUser.role || 'Member'})
												</div>
											{:else}
												<div class="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-500 dark:bg-amber-500/20">
													<Clock class="h-3 w-3" />
													Pending Sign-up
												</div>
											{/if}
										</td>

										<!-- Authorized On Date -->
										<td class="p-4 text-muted-foreground text-xs">
											{formatDate(item.createdAt)}
										</td>

										<!-- Actions (Remove Authorization) -->
										<td class="p-4 pr-6 text-right">
											{#if data.user && item.email.toLowerCase() === data.user.email.toLowerCase()}
												<span
													class="inline-flex items-center justify-center p-2 text-muted-foreground cursor-not-allowed"
													title="You cannot deauthorize your own admin email"
												>
													<Shield class="h-4 w-4" />
												</span>
											{:else}
												<form
													method="POST"
													action="?/deauthorize"
													use:enhance={() => {
														deauthorizingId = item.id;
														return async ({ result, update }) => {
															deauthorizingId = null;
															if (result.type === 'success') {
																toast.success('Email deauthorized and user logged out.');
																await update();
															} else if (result.type === 'failure') {
																toast.error((result.data as any)?.message || 'Failed to deauthorize email.');
															}
														};
													}}
													class="inline-block"
												>
													<input type="hidden" name="id" value={item.id} />
													<input type="hidden" name="email" value={item.email} />
													<Button
														type="submit"
														variant="ghost"
														size="icon"
														class="text-destructive hover:bg-destructive/10 cursor-pointer"
														disabled={deauthorizingId === item.id}
														title="Deauthorize email and evict member"
													>
														{#if deauthorizingId === item.id}
															<Loader2 class="h-4 w-4 animate-spin" />
														{:else}
															<Trash2 class="h-4 w-4" />
														{/if}
													</Button>
												</form>
											{/if}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</CardContent>
			</Card>
		</div>
	</div>
</div>
