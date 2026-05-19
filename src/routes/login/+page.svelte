<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '$lib/components/ui/card';
	import { authClient } from '$lib/auth-client';
	import Github from '$lib/components/icons/github.svelte';
	import { page } from '$app/stores';
	import { ShieldAlert } from '@lucide/svelte';

	let loading = $state(false);
	let authError = $derived($page.url.searchParams.get('error'));

	async function loginWithGithub() {
		loading = true;
		try {
			await authClient.signIn.social({
				provider: 'github',
				callbackURL: '/'
			});
		} catch (error) {
			console.error(error);
			loading = false;
		}
	}
</script>

<div class="flex min-h-screen items-center justify-center bg-muted/40 p-4">
	<Card class="w-full max-w-sm">
		<CardHeader class="space-y-1 text-center">
			<CardTitle class="text-2xl font-bold">Welcome back</CardTitle>
			<CardDescription>Sign in to your account to continue</CardDescription>
		</CardHeader>
		<CardContent>
			{#if authError}
				<div class="mb-6 p-4 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm flex items-start gap-3 text-left">
					<ShieldAlert class="h-5 w-5 shrink-0 mt-0.5" />
					<div class="space-y-1">
						<p class="font-semibold leading-none">Access Denied</p>
						<p class="text-xs text-destructive/80 leading-normal">
							{#if authError.toUpperCase() === 'UNAUTHORIZED'}
								Your email address is not authorized to register or log in on this platform. Please contact your team administrator to whitelist your email.
							{:else}
								An authentication error occurred: {authError}. Please try again or contact your administrator.
							{/if}
						</p>
					</div>
				</div>
			{/if}

			<Button variant="outline" class="w-full" onclick={loginWithGithub} disabled={loading}>
				{#if loading}
					<div class="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
				{:else}
					<Github class="mr-2 h-4 w-4" />
				{/if}
				Continue with GitHub
			</Button>
			
			<div class="mt-6 text-center text-sm text-muted-foreground">
				<p>Only authorized team members can access this platform.</p>
			</div>
		</CardContent>
	</Card>
</div>
