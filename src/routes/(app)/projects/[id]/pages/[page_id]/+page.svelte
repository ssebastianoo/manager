<script lang="ts">
	import { onMount, onDestroy, untrack } from 'svelte';
	import { Editor, Extension } from '@tiptap/core';
	import StarterKit from '@tiptap/starter-kit';
	import Underline from '@tiptap/extension-underline';
	import Placeholder from '@tiptap/extension-placeholder';
	import TaskList from '@tiptap/extension-task-list';
	import TaskItem from '@tiptap/extension-task-item';
	import { common, createLowlight } from 'lowlight';
	import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
	import { Input } from '$lib/components/ui/input';
	import { Button } from '$lib/components/ui/button';
	import { Trash2, Save, Loader2 } from '@lucide/svelte';
	import { enhance } from '$app/forms';
	import * as Dialog from '$lib/components/ui/dialog';

	let { data, form } = $props();

	// Custom Tiptap extension to handle the Tab key beautifully
	const TabHandler = Extension.create({
		name: 'tabHandler',
		addKeyboardShortcuts() {
			return {
				Tab: ({ editor }) => {
					// 1. In a code block, insert a tab character
					if (editor.isActive('codeBlock')) {
						return editor.commands.insertContent('\t');
					}
					// 2. In a list (bullet, ordered, or task list), return false so list extensions handle indent
					if (
						editor.isActive('taskList') ||
						editor.isActive('bulletList') ||
						editor.isActive('orderedList')
					) {
						return false;
					}
					// 3. In standard text, insert a tab character
					return editor.commands.insertContent('\t');
				},
				'Shift-Tab': ({ editor }) => {
					// Return false in lists so list extensions handle outdent, otherwise prevent default browser focus shift
					if (
						editor.isActive('taskList') ||
						editor.isActive('bulletList') ||
						editor.isActive('orderedList')
					) {
						return false;
					}
					return true;
				}
			};
		}
	});

	let element: HTMLElement;
	let editor: Editor | null = null;
	
	let saveStatus = $state<'saved' | 'saving' | 'not_saved'>('saved');
	
	// Track values locally for autosave or manual save
	let title = $state(data.currentPage.title);
	let contentHtml = $state(data.currentPage.content); // Storing HTML from tiptap
	
	let lastSavedTitle = $state(data.currentPage.title);
	let lastSavedContent = $state(data.currentPage.content);
	
	let formElement: HTMLFormElement | null = $state(null);
	let autosaveTimer: ReturnType<typeof setTimeout> | null = null;
	let activePageId = $state(data.currentPage.id);

	// Normalize HTML to avoid false positive comparison differences
	function normalizeHtml(html: string | null | undefined) {
		if (!html) return '';
		const trimmed = html.trim();
		if (trimmed === '<p></p>' || trimmed === '<p></p>\n' || trimmed === '<p></p>\r\n') return '';
		return trimmed;
	}

	// Update when navigation happens between pages
	$effect(() => {
		const newPageId = data.currentPage.id;
		if (newPageId !== activePageId) {
			activePageId = newPageId;
			untrack(() => {
				title = data.currentPage.title;
				contentHtml = data.currentPage.content;
				lastSavedTitle = data.currentPage.title;
				lastSavedContent = data.currentPage.content;
				if (editor) {
					editor.commands.setContent(contentHtml);
				}
				saveStatus = 'saved';
			});
		}
	});

	function savePage() {
		if (saveStatus === 'saving') return;
		if (!title || title.trim() === '') return;
		
		if (autosaveTimer) {
			clearTimeout(autosaveTimer);
			autosaveTimer = null;
		}
		
		saveStatus = 'saving';
		
		if (formElement) {
			formElement.requestSubmit();
		}
	}

	// Watch for changes and trigger autosave after 2 seconds
	$effect(() => {
		const t = title;
		const c = contentHtml;
		
		if (saveStatus !== 'saving') {
			if (t !== lastSavedTitle || normalizeHtml(c) !== normalizeHtml(lastSavedContent)) {
				saveStatus = 'not_saved';
				if (autosaveTimer) clearTimeout(autosaveTimer);
				autosaveTimer = setTimeout(() => {
					savePage();
				}, 2000);
			} else {
				saveStatus = 'saved';
				if (autosaveTimer) {
					clearTimeout(autosaveTimer);
					autosaveTimer = null;
				}
			}
		}
	});

	// Handle Cmd+S (Mac) / Ctrl+S (Windows)
	function handleKeyDown(event: KeyboardEvent) {
		const isMac = /Mac|iPod|iPhone|iPad/.test(navigator.userAgent) || navigator.platform.includes('Mac');
		const isSaveKey = isMac ? event.metaKey : event.ctrlKey;
		
		if (isSaveKey && event.key.toLowerCase() === 's') {
			event.preventDefault();
			if (saveStatus === 'not_saved') {
				savePage();
			}
		}
	}

	onMount(() => {
		editor = new Editor({
			element: element,
			extensions: [
				StarterKit.configure({
					heading: {
						levels: [1, 2, 3]
					},
					codeBlock: false
				}),
				Underline,
				CodeBlockLowlight.configure({
					lowlight: createLowlight(common)
				}),
				Placeholder.configure({
					placeholder: 'Press "/" for commands, or start typing...',
				}),
				TaskList,
				TaskItem.configure({
					nested: true,
				}),
				TabHandler,
			],
			content: contentHtml,
			editorProps: {
				attributes: {
					class: 'prose prose-sm sm:prose-base dark:prose-invert prose-stone m-0 focus:outline-none max-w-none min-h-[400px]',
				},
				handlePaste(view, event) {
					const text = event.clipboardData?.getData('text/plain');
					if (text && text.includes('`')) {
						if (text.includes('```')) {
							return false;
						}
						const hasInlineBackticks = /`[^`\n]+`/.test(text);
						if (hasInlineBackticks) {
							const escaped = text
								.replace(/&/g, '&amp;')
								.replace(/</g, '&lt;')
								.replace(/>/g, '&gt;');
							const html = escaped.replace(/`([^`\n]+)`/g, '<code>$1</code>');
							const formattedHtml = html
								.split('\n\n')
								.map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`)
								.join('');
							
							editor?.commands.insertContent(formattedHtml);
							return true;
						}
					}
					return false;
				}
			},
			onUpdate: ({ editor }) => {
				contentHtml = editor.getHTML();
			},
		});
	});

	onDestroy(() => {
		if (editor) {
			editor.destroy();
		}
		if (autosaveTimer) {
			clearTimeout(autosaveTimer);
		}
	});
</script>

<svelte:window onkeydown={handleKeyDown} />

<div class="flex flex-col h-full bg-background relative max-w-4xl mx-auto w-full">
	<div class="flex items-center justify-between p-6 pb-2 shrink-0">
		<form 
			bind:this={formElement}
			id="update-page-form" 
			method="POST" 
			action="?/updatePage" 
			use:enhance={() => {
				const submittedTitle = title;
				const submittedContent = contentHtml;
				saveStatus = 'saving';
				const wasTitleFocused = document.activeElement && document.activeElement.getAttribute('name') === 'title';
				return async ({ result, update }) => {
					await update({ reset: false });
					if (result.type === 'success' || result.type === 'redirect') {
						lastSavedTitle = submittedTitle;
						lastSavedContent = submittedContent;
						saveStatus = 'saved';
						
						// Restore focus to title or editor
						if (wasTitleFocused) {
							const titleInput = document.querySelector('input[name="title"]') as HTMLInputElement;
							if (titleInput) titleInput.focus();
						} else if (editor) {
							editor.commands.focus();
						}
					} else {
						saveStatus = 'not_saved';
					}
				};
			}} 
			class="contents"
		>
			<Input 
				name="title" 
				bind:value={title} 
				class="text-4xl font-bold border-none shadow-none focus-visible:ring-0 px-0 rounded-none h-auto bg-transparent" 
				placeholder="Page Title"
			/>
			<!-- Hidden input for the editor content -->
			<input type="hidden" name="content" value={contentHtml} />
		</form>
		
		<div class="flex items-center gap-2">
			<!-- Save Status Indicator -->
			<div class="flex items-center gap-1.5 text-xs text-muted-foreground font-medium select-none mr-2">
				{#if saveStatus === 'saved'}
					<span class="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]"></span>
					<span>saved</span>
				{:else if saveStatus === 'saving'}
					<Loader2 class="h-3 w-3 animate-spin text-amber-500" />
					<span>saving</span>
				{:else if saveStatus === 'not_saved'}
					<span class="h-1.5 w-1.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.4)] animate-pulse"></span>
					<span>not saved</span>
				{/if}
			</div>

			<Button type="submit" form="update-page-form" variant="outline" size="sm" disabled={saveStatus === 'saving' || !title || title.trim() === ''}>
				{#if saveStatus === 'saving'}
					<Loader2 class="h-4 w-4 mr-2 animate-spin" />
				{:else}
					<Save class="h-4 w-4 mr-2" />
				{/if}
				Save
			</Button>
			<Dialog.Root>
				<Dialog.Trigger>
					<Button variant="ghost" size="icon" class="text-destructive hover:bg-destructive/10">
						<Trash2 class="h-4 w-4" />
					</Button>
				</Dialog.Trigger>
				<Dialog.Content class="sm:max-w-[425px]">
					<Dialog.Header>
						<Dialog.Title>Delete Wiki Page</Dialog.Title>
						<Dialog.Description>
							Are you sure you want to delete <span class="font-semibold text-foreground">"{title || 'this page'}"</span>? This action cannot be undone.
						</Dialog.Description>
					</Dialog.Header>
					<Dialog.Footer class="flex gap-2 sm:gap-0 mt-4">
						<Dialog.Close>
							<Button variant="outline" size="sm">Cancel</Button>
						</Dialog.Close>
						<form method="POST" action="?/deletePage" use:enhance class="contents">
							<Button type="submit" variant="destructive" size="sm">
								Delete Page
							</Button>
						</form>
					</Dialog.Footer>
				</Dialog.Content>
			</Dialog.Root>
		</div>
	</div>

	<div class="flex-1 overflow-y-auto px-6 pb-24 cursor-text" onclick={() => editor?.commands.focus()}>
		<div bind:this={element} class="tiptap-editor mt-4"></div>
	</div>
</div>

<style>
	/* Basic styling for Tiptap to look more Notion-like */
	:global(.tiptap-editor p.is-editor-empty:first-child::before) {
		color: #adb5bd;
		content: attr(data-placeholder);
		float: left;
		height: 0;
		pointer-events: none;
	}
	
	:global(.tiptap-editor ul[data-type="taskList"]) {
		list-style: none;
		padding: 0;
	}

	:global(.tiptap-editor ul[data-type="taskList"] li) {
		display: flex;
		align-items: flex-start;
	}

	:global(.tiptap-editor ul[data-type="taskList"] li > label) {
		flex: 0 0 auto;
		margin-right: 0.5rem;
		user-select: none;
	}

	:global(.tiptap-editor ul[data-type="taskList"] li > div) {
		flex: 1 1 auto;
	}

	/* Beautiful Code Block Styling */
	:global(.tiptap-editor pre) {
		background: #f4f4f5;
		color: #18181b; /* Ensure dark text color in light mode codeblocks */
		border-radius: 0.5rem;
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
		padding: 0.75rem 1rem;
		margin: 1.25rem 0;
		overflow-x: auto;
		border: 1px solid #e4e4e7;
	}
	
	:global(.dark) :global(.tiptap-editor pre) {
		background: #18181b;
		color: #f4f4f5; /* Ensure light text color in dark mode codeblocks */
		border-color: #27272a;
	}

	:global(.tiptap-editor pre code) {
		font-family: inherit;
		color: inherit;
		background: none;
		padding: 0;
		font-size: 0.85rem;
		line-height: 1.6;
	}

	/* Beautiful Inline Code / Monospace Styling */
	:global(.tiptap-editor code:not(pre code)) {
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace !important;
		background-color: #f4f4f5 !important;
		color: #e11d48 !important; /* Premium Rose accent for inline code in light mode */
		padding: 0.15rem 0.35rem !important;
		border-radius: 0.25rem !important;
		font-size: 0.85em !important;
		border: 1px solid #e4e4e7 !important;
		font-weight: 500 !important;
	}

	:global(.dark) :global(.tiptap-editor code:not(pre code)) {
		background-color: #27272a !important;
		color: #fda4af !important; /* Soft pink-rose accent for inline code in dark mode */
		border-color: #3f3f46 !important;
	}

	/* Disable Tailwind's default typography backticks for inline code */
	:global(.tiptap-editor code:not(pre code)::before),
	:global(.tiptap-editor code:not(pre code)::after) {
		content: "" !important;
	}

	/* Highlight.js Syntax Styling - Light Mode */
	:global(.hljs-comment),
	:global(.hljs-quote) {
		color: #71717a;
		font-style: italic;
	}

	:global(.hljs-keyword),
	:global(.hljs-selector-tag) {
		color: #2563eb;
		font-weight: 500;
	}

	:global(.hljs-string),
	:global(.hljs-regexp),
	:global(.hljs-addition) {
		color: #16a34a;
	}

	:global(.hljs-number),
	:global(.hljs-literal),
	:global(.hljs-variable),
	:global(.hljs-template-variable),
	:global(.hljs-tag .hljs-attr) {
		color: #ea580c;
	}

	:global(.hljs-title),
	:global(.hljs-section),
	:global(.hljs-name),
	:global(.hljs-selector-id),
	:global(.hljs-selector-class) {
		color: #9333ea;
	}

	:global(.hljs-type),
	:global(.hljs-built_in),
	:global(.hljs-bullet),
	:global(.hljs-symbol) {
		color: #0d9488;
	}

	:global(.hljs-emphasis) {
		font-style: italic;
	}

	:global(.hljs-strong) {
		font-weight: bold;
	}

	/* Highlight.js Syntax Styling - Dark Mode */
	:global(.dark) :global(.hljs-comment),
	:global(.dark) :global(.hljs-quote) {
		color: #a1a1aa;
	}

	:global(.dark) :global(.hljs-keyword),
	:global(.dark) :global(.hljs-selector-tag) {
		color: #60a5fa;
	}

	:global(.dark) :global(.hljs-string),
	:global(.dark) :global(.hljs-regexp),
	:global(.dark) :global(.hljs-addition) {
		color: #4ade80;
	}

	:global(.dark) :global(.hljs-number),
	:global(.dark) :global(.hljs-literal),
	:global(.dark) :global(.hljs-variable),
	:global(.dark) :global(.hljs-template-variable),
	:global(.dark) :global(.hljs-tag .hljs-attr) {
		color: #f97316;
	}

	:global(.dark) :global(.hljs-title),
	:global(.dark) :global(.hljs-section),
	:global(.dark) :global(.hljs-name),
	:global(.dark) :global(.hljs-selector-id),
	:global(.dark) :global(.hljs-selector-class) {
		color: #c084fc;
	}

	:global(.dark) :global(.hljs-type),
	:global(.dark) :global(.hljs-built_in),
	:global(.dark) :global(.hljs-bullet),
	:global(.dark) :global(.hljs-symbol) {
		color: #2dd4bf;
	}
</style>
