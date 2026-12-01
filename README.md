# Pragyan Paathshala (Nx Monorepo)

Monorepo for **Pragyan Paathshala**, managed with **Nx** and organized into `apps/` and `packages/`.

## Structure

```text
├── apps/
│   ├── frontend/        # Angular 22 + Tailwind CSS 4 + Spartan UI
│   └── backend/         # Laravel 13 (PHP ^8.4.1) backend API
├── packages/
│   └── utils/           # Shared TypeScript utilities (@pragaya/utils)
├── nx.json              # Nx workspace configuration, caching & task defaults
├── tsconfig.base.json   # Shared TypeScript base config & package path aliases
└── package.json         # Root Nx task scripts
```

## Prerequisites

- **Node.js** & **npm**
- **PHP** (`^8.4.1`) & **Composer**

## First-Time Setup

From the **root** folder:

```bash
npm install
npm run setup
```

`npm run setup` runs `nx run-many -t setup`, which installs frontend dependencies (`apps/frontend`) and runs `composer run setup` in `apps/backend` (Composer install, `.env` creation, app key generation, database migrations, and Vite asset build).

You can also set up a single app with `npx nx setup frontend` or `npx nx setup backend`, or run the steps manually:

1. **Root (Nx):**
   ```bash
   npm install
   ```

2. **Frontend:**
   ```bash
   cd apps/frontend
   npm install
   ```

3. **Backend:**
   ```bash
   cd apps/backend
   composer install
   npm install
   npm run build
   cp .env.example .env
   php artisan key:generate
   php artisan migrate
   ```

## Running the Project

Run these commands from the **root** folder:

| Command | Description |
| --- | --- |
| `npm run setup` | Install dependencies and set up both frontend and backend |
| `npm run dev` | Serve both frontend and backend together |
| `npm run dev:frontend` | Serve only the Angular frontend (`http://localhost:4200`) |
| `npm run dev:backend` | Serve only the Laravel backend (`http://127.0.0.1:8000`) |
| `npm run build` | Build all buildable projects |
| `npm run lint` | Lint all lintable projects |
| `npm run test` | Run tests across all projects |
| `npm run affected:test` | Run tests only for projects affected by current changes |
| `npm run graph` | Open the interactive Nx project dependency graph |

> **API Proxy:** In development, the Angular dev server uses `apps/frontend/proxy.conf.json` to forward `/api` requests to `http://127.0.0.1:8000`.

## Adding New Apps or Packages

- **New app:** Place it in `apps/<app-name>/` with a `project.json` (`"projectType": "application"`, `"tags": ["type:app", "scope:<name>"]`).
- **New shared package:** Place it in `packages/<pkg-name>/` with `project.json` (`"projectType": "library"`, `"tags": ["type:package", "scope:shared"]`), `package.json` (`"@pragaya/<pkg-name>"`), and add its path alias to `tsconfig.base.json`.

## Installing New Dependencies

Because `apps/frontend/` and `apps/backend/` have separate `package.json` files:

- **Frontend npm package:**
  ```bash
  cd apps/frontend && npm install <package-name>
  ```
- **Backend Composer / npm package:**
  ```bash
  cd apps/backend && composer require <package-name>
  cd apps/backend && npm install <package-name>
  ```
