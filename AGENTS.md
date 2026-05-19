# Agent Instructions & Project Guide (AGENTS.md)

Welcome! This document provides context, architectural guidelines, and rules for AI agents and developers working on this **projects manager webapp for small teams**.

---

## 🛠️ Tech Stack & Key Technologies

This project is built using a highly modern, type-safe stack:
- **Framework:** [Svelte 5](https://svelte.dev) with **Runes** (SvelteKit)
- **Database ORM:** [Drizzle ORM](https://orm.drizzle.team) with **PostgreSQL**
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com) (utility-first, CSS-native configuration)
- **Component Library:** [Shadcn Svelte](https://shadcn-svelte.com) (built on top of Bits UI & Tailwind v4)
- **Authentication:** [Better-Auth](https://www.better-auth.com) with GitHub OAuth and SvelteKit integration

---

## 📁 Key File Structure & Architecture

```
/
├── src/
│   ├── app.css                 # Main CSS file containing Tailwind 4 imports & @theme customizations
│   ├── app.d.ts                # TypeScript declarations for App.Locals (User & Session)
│   ├── hooks.server.ts         # SvelteKit Server Hooks (Better-Auth session loading into locals)
│   ├── lib/
│   │   ├── auth-client.ts      # Better-Auth client-side client
│   │   ├── utils.ts            # Tailwind utility helpers (cn)
│   │   ├── components/
│   │   │   ├── ui/             # Shadcn-svelte UI components
│   │   │   └── icons/          # Custom SVG icon components (e.g., github.svelte)
│   │   └── server/
│   │       ├── auth.ts         # Better-Auth server configuration and plugins (admin)
│   │       └── db/
│   │           ├── index.ts    # Drizzle ORM client initialization
│   │           ├── schema.ts   # Main Database Schema (Projects, Tasks, Pages)
│   │           └── auth.schema.ts # Better-Auth database tables (generated)
│   └── routes/
│       ├── +layout.svelte      # Root layout loading global stylesheets and assets
│       ├── +layout.server.ts   # Root layout server load passing session to page data
│       ├── login/              # Login route (OAuth with GitHub)
│       ├── api/
│       │   └── auth/           # Catch-all endpoint for Better-Auth operations
│       └── (app)/              # Authenticated application route group
│           └── projects/       # Projects, tasks, and nested wiki pages
```

---

## 💾 Database Schema (`src/lib/server/db/schema.ts`)

The database consists of three core tables and their relational schemas:
1. **Projects (`projects`)**:
   - `id`: UUID (default random, primary key)
   - `name`: Text (not null)
   - `description`: Text
   - `createdAt`: Timestamp (default now)
2. **Tasks (`tasks`)**:
   - `id`: UUID (default random, primary key)
   - `projectId`: UUID (foreign key pointing to `projects.id` with `onDelete: 'cascade'`)
   - `title`: Text (not null)
   - `status`: Enum ('todo', 'in_progress', 'done')
   - `priority`: Integer (default 1)
3. **Pages (`pages`)**:
   - Represent Wiki-style rich document pages for project documentation.
   - `id`: UUID (default random, primary key)
   - `projectId`: UUID (foreign key pointing to `projects.id` with `onDelete: 'cascade'`)
   - `parentId`: UUID (nullable self-reference pointing to `pages.id` for nested page hierarchies)
   - `title`: Text (not null)
   - `content`: Text (default empty string)
4. **Auth Tables (`src/lib/server/db/auth.schema.ts`)**:
   - Holds tables for `user`, `session`, `account`, `verification`, and plugin tables like `admin`. All of these are imported and re-exported from `src/lib/server/db/schema.ts`.

---

## 🔒 Authentication Flow (Better-Auth)

### Server Integration
Authentication sessions are checked on every server-side request inside [hooks.server.ts](file:///Users/seba/Documents/codes/manager/src/hooks.server.ts):
```ts
const session = await auth.api.getSession({ headers: event.request.headers });
if (session) {
    event.locals.session = session.session;
    event.locals.user = session.user;
}
```
This populates the `event.locals.user` and `event.locals.session` properties. They are made available to the client components in [src/routes/+layout.server.ts](file:///Users/seba/Documents/codes/manager/src/routes/+layout.server.ts).

### Client Integration
On the client side, imports should use `$lib/auth-client`:
```ts
import { authClient } from '$lib/auth-client';

// Sign in with Github
await authClient.signIn.social({
    provider: 'github',
    callbackURL: '/'
});

// Sign out
await authClient.signOut();
```

---

## ⚡ Developer & Migration Commands

Always use `bun` (and NOT `npm`, `yarn`, or `pnpm`) when managing dependencies or running scripts:
- **Dev Server**: `bun run dev`
- **TypeScript & Svelte Diagnostics**: `bun run check`
- **Better Auth Sync**: `bun run auth:schema` (generates the DB schemas required for Better Auth based on configured plugins)
- **Drizzle Kit DB Operations**:
  - `bun run db:push` - Instantly pushes local schema adjustments directly to the database.
  - `bun run db:generate` - Generates a new migration SQL file.
  - `bun run db:migrate` - Applies migrations to the database.
  - `bun run db:studio` - Launches Drizzle Studio GUI on localhost.

---

## 🎯 Architectural Coding Guidelines for Agents

### 1. Svelte 5 Runes Only
- Do **not** use Svelte 4 legacy reactivity syntax. No reactive variables with `$:`, and no `export let prop` for component parameters.
- Use **Svelte 5 runes**:
  - Use `$state(initialValue)` for local reactive states.
  - Use `$derived(expression)` for computed/derived values.
  - Use `$effect(() => { ... })` for side effects.
  - Use component destructuring of `$props()` to declare component inputs:
    ```svelte
    <script lang="ts">
        let { title, status = 'todo', children } = $props<{
            title: string;
            status?: 'todo' | 'in_progress' | 'done';
            children?: import('svelte').Snippet;
        }>();
    </script>
    ```

### 2. Tailwind CSS v4 Rules
- Tailwind v4 has **no config file** (`tailwind.config.js` or `tailwind.config.ts`).
- All configurations, custom theme values, and adjustments are written directly inside the main CSS stylesheet at [src/app.css](file:///Users/seba/Documents/codes/manager/src/app.css) under the `@theme` block:
  ```css
  @theme inline {
    --color-primary: var(--primary);
    ...
  }
  ```
- Use standard semantic Tailwind classes like `bg-background`, `text-foreground`, `border-border`, `bg-primary`, etc., to support both light and dark modes natively.

### 3. Shadcn Svelte Usage
- All reusable primitive components reside in `$lib/components/ui/` (e.g., button, card, dialog, sheet, etc.).
- When adding or upgrading UI components, make sure they are tailored for Tailwind 4 variables.
- Use the `cn` utility from `$lib/utils` to merge Tailwind classes cleanly:
  ```ts
  import { cn } from '$lib/utils';
  ```

### 4. Database Access Patterns
- Perform database updates and queries within server loads (`+page.server.ts` / `+layout.server.ts`) or server actions (`+page.server.ts` actions).
- Import `db` from `$lib/server/db` and relational structures from `$lib/server/db/schema`.
- When querying relative data, use the Drizzle relational API `db.query.<table_name>`:
  ```ts
  const project = await db.query.projects.findFirst({
      where: (projects, { eq }) => eq(projects.id, projectId),
      with: {
          tasks: true,
          pages: true
      }
  });
  ```

### 5. Access Control
- Always verify authentication in the page server-side `load` function or endpoint handlers when route protection is required:
  ```ts
  if (!event.locals.session) {
      error(401, 'Unauthorized');
  }
  ```
- If a route is protected, redirect guests to `/login` using the `redirect` helper from `@sveltejs/kit`.
