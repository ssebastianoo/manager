# Projects Manager Webapp for Small Teams

A modern, high-performance, and type-safe project management application tailored for small teams. Built with a cutting-edge web stack focused on developer experience and clean architecture.

---

## 🛠️ Tech Stack & Key Technologies

- **Framework**: [Svelte 5](https://svelte.dev) using **Runes** (via SvelteKit)
- **Database ORM**: [Drizzle ORM](https://orm.drizzle.team) with **PostgreSQL**
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com) (CSS-native configuration)
- **Component Library**: [Shadcn Svelte](https://shadcn-svelte.com) (built on Bits UI)
- **Authentication**: [Better-Auth](https://www.better-auth.com) with GitHub OAuth and SvelteKit integration
- **Package Manager & Runtime**: [Bun](https://bun.sh)

---

## ⚙️ Environment Configuration

Before running the application, create a `.env` file in the root directory by copying the example:

```bash
cp .env.example .env
```

Open `.env` and configure the following keys:

- `DATABASE_URL`: Connection string for your PostgreSQL database.
- `ORIGIN`: The public-facing URL of the application.
- `BETTER_AUTH_SECRET`: A secure, 32-character high-entropy secret (generate with `openssl rand -base64 32`).
- `GITHUB_CLIENT_ID` & `GITHUB_CLIENT_SECRET`: GitHub OAuth app credentials. Configure the Callback URL in GitHub Developer settings to: `http://localhost:5173/api/auth/callback/github` (local host dev) or `http://localhost:3000/api/auth/callback/github` (Docker).

---

## 🚀 Running Locally (Host Machine)

### 1. Install Dependencies

Always use Bun to manage packages in this project:

```bash
bun install
```

### 2. Prepare Databases & Schemas

Generate SvelteKit types, Better-Auth schemas, and push database tables:

```bash
bun run prepare
bun run auth:schema
bun run db:push
```

### 3. Run Development Server

Start the local Vite server:

```bash
bun run dev
```

Open your browser and navigate to **`http://localhost:5173`**.

---

## 🐳 Running with Docker Compose (Recommended)

You can run the entire ecosystem (the SvelteKit web application and a PostgreSQL database) completely containerized in an optimized Alpine environment.

### 1. Launch Services

Compile and start both the application and the database:

```bash
docker compose up --build -d
```

Docker Compose automatically:

- Starts a PostgreSQL database instance.
- Orchestrates container startup to wait for database readiness.
- Applies database migrations programmatically.
- Exposes SvelteKit on port `3000` (**`http://localhost:3000`**).
- Exposes the PostgreSQL database to host port `5432` for external clients.

### 2. View Logs

Stream the logs to monitor container startup and check migration status:

```bash
docker compose logs -f
```

### 3. Stop Services

To stop and clean up containers and networks:

```bash
docker compose down
```

---

## 🔑 Admin Email Authorization

To register or log in, user emails must be authorized first. You can authorize any email address and promote it to the Admin role using the CLI utility:

### Option A: Running on Host Machine

If you are developing locally on your host:

```bash
bun run authorize <email> --admin
```

_Example:_ `bun run authorize email@example.com --admin`

### Option B: Running inside Docker

If you are running the application inside Docker Compose, run the command inside the active `web` container:

```bash
docker compose exec web bun run authorize <email> --admin
```

_Example:_ `docker compose exec web bun run authorize email@example.com --admin`

---

## 📋 Useful CLI Commands

| Command               | Action                                                           |
| :-------------------- | :--------------------------------------------------------------- |
| `bun run dev`         | Starts Vite host development server on port `5173`               |
| `bun run build`       | Builds SvelteKit standalone application using Node Adapter       |
| `bun run check`       | Runs Svelte diagnostic checks and TypeScript compiler tests      |
| `bun run db:push`     | Pushes local schema changes directly to the database             |
| `bun run db:migrate`  | Applies local SQL migrations to the database                     |
| `bun run db:studio`   | Launches the local Drizzle Studio GUI                            |
| `bun run auth:schema` | Generates Better-Auth database tables from plugins configuration |
