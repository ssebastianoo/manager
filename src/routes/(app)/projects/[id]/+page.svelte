<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button, buttonVariants } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Trash2, Plus, MoreHorizontal } from '@lucide/svelte';
	import { cn } from '$lib/utils';
	import { fade } from 'svelte/transition';
	import { Toaster, toast } from 'svelte-sonner';
	import { tick } from 'svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';

	let { data, form } = $props();

	// Sync local state with loaded tasks for optimistic updates
	let localTasks = $state(data.tasks);
	$effect(() => {
		localTasks = data.tasks;
	});

	// Group tasks by status reactively
	let todoTasks = $derived(localTasks.filter(t => t.status === 'todo'));
	let inProgressTasks = $derived(localTasks.filter(t => t.status === 'in_progress'));
	let doneTasks = $derived(localTasks.filter(t => t.status === 'done'));

	let newTodoTitle = $state('');
	let newInProgressTitle = $state('');
	let newDoneTitle = $state('');

	// Drag and drop states
	let draggedTaskId = $state<string | null>(null);
	let dragOverColumn = $state<'todo' | 'in_progress' | 'done' | null>(null);

	// Hidden form elements for status updates
	let updateFormEl: HTMLFormElement;
	let updateTaskId = $state('');
	let updateStatus = $state('');

	let deleteFormEl: HTMLFormElement;
	let deleteTaskId = $state('');

	function changeStatus(taskId: string, newStatus: 'todo' | 'in_progress' | 'done') {
		updateTaskId = taskId;
		updateStatus = newStatus;
		tick().then(() => {
			if (updateFormEl) {
				updateFormEl.requestSubmit();
			}
		});
	}

	function deleteTask(taskId: string) {
		deleteTaskId = taskId;
		tick().then(() => {
			if (deleteFormEl) {
				deleteFormEl.requestSubmit();
			}
		});
	}

	function handleDragStart(e: DragEvent, taskId: string) {
		draggedTaskId = taskId;
		if (e.dataTransfer) {
			e.dataTransfer.effectAllowed = 'move';
			e.dataTransfer.setData('text/plain', taskId);
		}
	}

	function handleDragEnd() {
		draggedTaskId = null;
		dragOverColumn = null;
	}

	function handleDragOver(e: DragEvent, column: 'todo' | 'in_progress' | 'done') {
		e.preventDefault();
		if (dragOverColumn !== column) {
			dragOverColumn = column;
		}
	}

	function handleDragLeave(e: DragEvent) {
		// Prevent flickering by ensuring we actually left the column element
		const target = e.currentTarget as HTMLElement;
		const relatedTarget = e.relatedTarget as HTMLElement;
		if (target && !target.contains(relatedTarget)) {
			dragOverColumn = null;
		}
	}

	function handleDrop(e: DragEvent, targetStatus: 'todo' | 'in_progress' | 'done') {
		e.preventDefault();
		dragOverColumn = null;

		if (!draggedTaskId) return;

		const task = localTasks.find(t => t.id === draggedTaskId);
		if (task) {
			if (task.status !== targetStatus) {
				// Optimistic UI update
				task.status = targetStatus;

				// Prepare values for hidden form submission
				updateTaskId = draggedTaskId;
				updateStatus = targetStatus;

				// Submit in tick to ensure form values are set
				tick().then(() => {
					if (updateFormEl) {
						updateFormEl.requestSubmit();
					}
				});
			}
		}
		
		draggedTaskId = null;
	}

	function getColumnClasses(columnStatus: 'todo' | 'in_progress' | 'done') {
		const base = "flex flex-col h-full bg-muted/40 dark:bg-muted/10 border-2 border-dashed border-transparent rounded-xl p-4 transition-all duration-300 relative overflow-hidden";
		
		if (dragOverColumn === columnStatus) {
			if (columnStatus === 'todo') {
				return `${base} bg-slate-100/80 dark:bg-slate-900/40 border-slate-400 dark:border-slate-700 shadow-lg ring-1 ring-slate-400/20 scale-[1.01]`;
			}
			if (columnStatus === 'in_progress') {
				return `${base} bg-blue-50/80 dark:bg-blue-950/20 border-blue-400 dark:border-blue-800 shadow-lg ring-1 ring-blue-400/20 scale-[1.01]`;
			}
			if (columnStatus === 'done') {
				return `${base} bg-emerald-50/80 dark:bg-emerald-950/20 border-emerald-400 dark:border-emerald-800 shadow-lg ring-1 ring-emerald-400/20 scale-[1.01]`;
			}
		}
		
		return base;
	}
</script>

<div class="p-8 h-full flex flex-col">
	<div class="flex items-center justify-between mb-8 shrink-0">
		<h2 class="text-2xl font-bold tracking-tight">Board</h2>
	</div>

	<div class="grid grid-cols-1 md:grid-cols-3 gap-6 h-full min-h-0">
		
		<!-- TODO COLUMN -->
		<div 
			class={getColumnClasses('todo')}
			ondragover={(e) => handleDragOver(e, 'todo')}
			ondragleave={handleDragLeave}
			ondrop={(e) => handleDrop(e, 'todo')}
			role="region"
			aria-label="To Do Column"
		>
			<h3 class="font-semibold text-sm text-foreground mb-3 flex items-center justify-between shrink-0 select-none">
				<span class="flex items-center gap-2">
					To Do
					<span class="inline-flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-800/80 px-2 py-0.5 rounded text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
						<span class="h-1.5 w-1.5 rounded-full bg-neutral-400 dark:bg-neutral-500"></span>
						{todoTasks.length}
					</span>
				</span>
			</h3>
			
			<div class="flex-1 overflow-y-auto space-y-2 pb-4 flex flex-col">
				{#each todoTasks as task (task.id)}
					<div transition:fade={{ duration: 150 }}>
						<div 
							draggable="true"
							role="listitem"
							ondragstart={(e) => handleDragStart(e, task.id)}
							ondragend={handleDragEnd}
							class={cn(
								"cursor-grab active:cursor-grabbing transition-all duration-150 group relative select-none rounded-lg border bg-white dark:bg-[#1a1a1a] border-neutral-200 dark:border-neutral-800/80 shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:bg-neutral-50 dark:hover:bg-[#222222] hover:border-neutral-300 dark:hover:border-neutral-700/80 p-2.5 pr-8",
								task.id === draggedTaskId && "opacity-40 border-dashed border-primary/50 bg-muted/30 scale-95"
							)}
						>
							<p class="text-[13px] font-normal leading-snug text-neutral-800 dark:text-neutral-100 select-none">{task.title}</p>
							<div class="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
								<DropdownMenu.Root>
									<DropdownMenu.Trigger class={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'h-5 w-5 hover:bg-muted dark:hover:bg-muted/50 cursor-pointer rounded-md')}>
										<MoreHorizontal class="h-3 w-3 text-muted-foreground" />
									</DropdownMenu.Trigger>
									<DropdownMenu.Content align="end" class="w-36">
										<DropdownMenu.Item onclick={() => changeStatus(task.id, 'in_progress')}>
											Start
										</DropdownMenu.Item>
										<DropdownMenu.Item onclick={() => changeStatus(task.id, 'done')}>
											Complete
										</DropdownMenu.Item>
										<DropdownMenu.Separator />
										<DropdownMenu.Item variant="destructive" onclick={() => deleteTask(task.id)}>
											Delete
										</DropdownMenu.Item>
									</DropdownMenu.Content>
								</DropdownMenu.Root>
							</div>
						</div>
					</div>
				{:else}
					<div class="flex-1 min-h-[150px] flex flex-col items-center justify-center border-2 border-dashed border-muted rounded-xl p-6 text-center text-muted-foreground/60 transition-all duration-300">
						<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-8 h-8 opacity-40 mb-2">
							<path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
						</svg>
						<span class="text-xs font-semibold">No tasks todo</span>
						<span class="text-[10px] opacity-75 mt-0.5">Drag tasks here or create one</span>
					</div>
				{/each}
				
				<form method="POST" action="?/createTask" use:enhance class="mt-4 shrink-0" onsubmit={() => { setTimeout(() => newTodoTitle = '', 10) }}>
					<input type="hidden" name="status" value="todo" />
					<div class="flex items-center gap-2">
						<Input bind:value={newTodoTitle} name="title" placeholder="Add a task..." class="h-8 text-xs" required />
						<Button type="submit" size="icon" class="h-8 w-8 shrink-0">
							<Plus class="h-3.5 w-3.5" />
						</Button>
					</div>
				</form>
			</div>
		</div>

		<!-- IN PROGRESS COLUMN -->
		<div 
			class={getColumnClasses('in_progress')}
			ondragover={(e) => handleDragOver(e, 'in_progress')}
			ondragleave={handleDragLeave}
			ondrop={(e) => handleDrop(e, 'in_progress')}
			role="region"
			aria-label="In Progress Column"
		>
			<h3 class="font-semibold text-sm text-foreground mb-3 flex items-center justify-between shrink-0 select-none">
				<span class="flex items-center gap-2">
					In Progress
					<span class="inline-flex items-center gap-1.5 bg-blue-50/50 dark:bg-blue-950/30 px-2 py-0.5 rounded text-[11px] font-medium text-blue-600 dark:text-blue-400">
						<span class="h-1.5 w-1.5 rounded-full bg-blue-500"></span>
						{inProgressTasks.length}
					</span>
				</span>
			</h3>
			
			<div class="flex-1 overflow-y-auto space-y-2 pb-4 flex flex-col">
				{#each inProgressTasks as task (task.id)}
					<div transition:fade={{ duration: 150 }}>
						<div 
							draggable="true"
							role="listitem"
							ondragstart={(e) => handleDragStart(e, task.id)}
							ondragend={handleDragEnd}
							class={cn(
								"cursor-grab active:cursor-grabbing transition-all duration-150 group relative select-none rounded-lg border bg-blue-50/20 dark:bg-blue-950/10 border-blue-200/50 dark:border-blue-900/40 shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:bg-blue-50/40 dark:hover:bg-blue-950/20 hover:border-blue-300 dark:hover:border-blue-800/60 p-2.5 pr-8",
								task.id === draggedTaskId && "opacity-40 border-dashed border-primary/50 bg-muted/30 scale-95"
							)}
						>
							<p class="text-[13px] font-normal leading-snug text-neutral-800 dark:text-neutral-100 select-none">{task.title}</p>
							<div class="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
								<DropdownMenu.Root>
									<DropdownMenu.Trigger class={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'h-5 w-5 hover:bg-blue-100/50 dark:hover:bg-blue-900/30 cursor-pointer rounded-md')}>
										<MoreHorizontal class="h-3 w-3 text-blue-600 dark:text-blue-400" />
									</DropdownMenu.Trigger>
									<DropdownMenu.Content align="end" class="w-36">
										<DropdownMenu.Item onclick={() => changeStatus(task.id, 'todo')}>
											Todo
										</DropdownMenu.Item>
										<DropdownMenu.Item onclick={() => changeStatus(task.id, 'done')}>
											Complete
										</DropdownMenu.Item>
										<DropdownMenu.Separator />
										<DropdownMenu.Item variant="destructive" onclick={() => deleteTask(task.id)}>
											Delete
										</DropdownMenu.Item>
									</DropdownMenu.Content>
								</DropdownMenu.Root>
							</div>
						</div>
					</div>
				{:else}
					<div class="flex-1 min-h-[150px] flex flex-col items-center justify-center border-2 border-dashed border-muted rounded-xl p-6 text-center text-muted-foreground/60 transition-all duration-300">
						<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-8 h-8 opacity-40 mb-2 text-blue-500/60 dark:text-blue-400/40">
							<path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
						</svg>
						<span class="text-xs font-semibold">No tasks in progress</span>
						<span class="text-[10px] opacity-75 mt-0.5">Drag tasks here to start working</span>
					</div>
				{/each}
				
				<form method="POST" action="?/createTask" use:enhance class="mt-4 shrink-0" onsubmit={() => { setTimeout(() => newInProgressTitle = '', 10) }}>
					<input type="hidden" name="status" value="in_progress" />
					<div class="flex items-center gap-2">
						<Input bind:value={newInProgressTitle} name="title" placeholder="Add a task..." class="h-8 text-xs" required />
						<Button type="submit" size="icon" class="h-8 w-8 shrink-0">
							<Plus class="h-3.5 w-3.5" />
						</Button>
					</div>
				</form>
			</div>
		</div>

		<!-- DONE COLUMN -->
		<div 
			class={getColumnClasses('done')}
			ondragover={(e) => handleDragOver(e, 'done')}
			ondragleave={handleDragLeave}
			ondrop={(e) => handleDrop(e, 'done')}
			role="region"
			aria-label="Done Column"
		>
			<h3 class="font-semibold text-sm text-foreground mb-3 flex items-center justify-between shrink-0 select-none">
				<span class="flex items-center gap-2">
					Done
					<span class="inline-flex items-center gap-1.5 bg-emerald-50/50 dark:bg-emerald-950/30 px-2 py-0.5 rounded text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
						<span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
						{doneTasks.length}
					</span>
				</span>
			</h3>
			
			<div class="flex-1 overflow-y-auto space-y-2 pb-4 flex flex-col">
				{#each doneTasks as task (task.id)}
					<div transition:fade={{ duration: 150 }}>
						<div 
							draggable="true"
							role="listitem"
							ondragstart={(e) => handleDragStart(e, task.id)}
							ondragend={handleDragEnd}
							class={cn(
								"cursor-grab active:cursor-grabbing transition-all duration-150 group relative select-none rounded-lg border bg-neutral-50/50 dark:bg-[#151515] border-neutral-200/60 dark:border-neutral-800/50 opacity-70 hover:opacity-100 shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:bg-neutral-100/50 dark:hover:bg-[#1a1a1a] hover:border-neutral-300 dark:hover:border-neutral-700/60 p-2.5 pr-8",
								task.id === draggedTaskId && "opacity-40 border-dashed border-primary/50 bg-muted/30 scale-95"
							)}
						>
							<p class="text-[13px] font-normal leading-snug line-through text-neutral-400 dark:text-neutral-500 select-none">{task.title}</p>
							<div class="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
								<DropdownMenu.Root>
									<DropdownMenu.Trigger class={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'h-5 w-5 hover:bg-muted dark:hover:bg-muted/50 cursor-pointer rounded-md')}>
										<MoreHorizontal class="h-3 w-3 text-muted-foreground" />
									</DropdownMenu.Trigger>
									<DropdownMenu.Content align="end" class="w-36">
										<DropdownMenu.Item onclick={() => changeStatus(task.id, 'todo')}>
											Todo
										</DropdownMenu.Item>
										<DropdownMenu.Item onclick={() => changeStatus(task.id, 'in_progress')}>
											Re-open
										</DropdownMenu.Item>
										<DropdownMenu.Separator />
										<DropdownMenu.Item variant="destructive" onclick={() => deleteTask(task.id)}>
											Delete
										</DropdownMenu.Item>
									</DropdownMenu.Content>
								</DropdownMenu.Root>
							</div>
						</div>
					</div>
				{:else}
					<div class="flex-1 min-h-[150px] flex flex-col items-center justify-center border-2 border-dashed border-muted rounded-xl p-6 text-center text-muted-foreground/60 transition-all duration-300">
						<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-8 h-8 opacity-40 mb-2 text-emerald-500/60 dark:text-emerald-400/40">
							<path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
						</svg>
						<span class="text-xs font-semibold">No completed tasks</span>
						<span class="text-[10px] opacity-75 mt-0.5">Drag tasks here to complete them</span>
					</div>
				{/each}
				
				<form method="POST" action="?/createTask" use:enhance class="mt-4 shrink-0" onsubmit={() => { setTimeout(() => newDoneTitle = '', 10) }}>
					<input type="hidden" name="status" value="done" />
					<div class="flex items-center gap-2">
						<Input bind:value={newDoneTitle} name="title" placeholder="Add a task..." class="h-8 text-xs" required />
						<Button type="submit" size="icon" class="h-8 w-8 shrink-0">
							<Plus class="h-3.5 w-3.5" />
						</Button>
					</div>
				</form>
			</div>
		</div>

	</div>
	
	<!-- Hidden Form for Drag & Drop Status Updates -->
	<form bind:this={updateFormEl} method="POST" action="?/updateStatus" use:enhance={() => {
		return async ({ result, update }) => {
			if (result.type === 'failure') {
				toast.error('Failed to update task status');
				await update();
			} else if (result.type === 'error') {
				toast.error('An unexpected error occurred');
				await update();
			} else {
				await update();
			}
		};
	}} style="display: none;">
		<input type="hidden" name="taskId" value={updateTaskId} />
		<input type="hidden" name="status" value={updateStatus} />
	</form>

	<!-- Hidden Form for Task Deletion -->
	<form bind:this={deleteFormEl} method="POST" action="?/deleteTask" use:enhance style="display: none;">
		<input type="hidden" name="taskId" value={deleteTaskId} />
	</form>

	<Toaster position="bottom-right" richColors />
</div>
