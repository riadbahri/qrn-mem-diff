# Welcome to React Router!

A modern, production-ready template for building full-stack React applications using React Router.

[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/remix-run/react-router-templates/tree/main/default)

## Features

- 🚀 Server-side rendering
- ⚡️ Hot Module Replacement (HMR)
- 📦 Asset bundling and optimization
- 🔄 Data loading and mutations
- 🔒 TypeScript by default
- 🎉 TailwindCSS for styling
- 🗄️ SQLite database with better-sqlite3
- 📝 CRUD operations example (Notes app)
- 📖 [React Router docs](https://reactrouter.com/)

## Getting Started

### Installation

Install the dependencies:

```bash
npm install
```

### Development

Start the development server with HMR:

```bash
npm run dev
```

Your application will be available at `http://localhost:5173`.

The SQLite database will be automatically created at `./data/sqlite.db` on first run.

### Local Development with SQLite

**You do NOT need Docker for local development.** The app will work perfectly fine running locally with Node.js.

When you run `npm run dev`, the application will:
1. Create a `./data` directory if it doesn't exist
2. Initialize a SQLite database at `./data/sqlite.db`
3. Create the necessary tables automatically

The database file is stored locally and persists between restarts. You can inspect it with:

```bash
sqlite3 ./data/sqlite.db
```

**Do I need to develop in a container to mimic the SQLite volume?**

**No!** You don't need to use containers for local development. Here's why:

- **Local**: SQLite file is stored at `./data/sqlite.db` (created automatically)
- **Production (Fly.io)**: SQLite file is stored at `/data/sqlite.db` on the mounted volume
- Both use the same SQLite database engine via better-sqlite3
- The `DATABASE_PATH` environment variable controls the location

The only difference is the file path, which is handled by the environment variable `DATABASE_PATH`:
- Local (default): `./data/sqlite.db`
- Fly.io (from fly.toml): `/data/sqlite.db`

If you want to test with Docker locally (optional):

```bash
docker build -t my-app .
docker run -p 3000:3000 -v $(pwd)/data:/data my-app
```

This mounts your local `./data` directory into the container at `/data`, simulating the Fly.io volume.

## Building for Production

Create a production build:

```bash
npm run build
```

## Database Management

### View Your Data

Using SQLite CLI:
```bash
sqlite3 ./data/sqlite.db
```

SQLite commands:
```sql
.tables                  -- List all tables
.schema notes           -- Show table schema
SELECT * FROM notes;    -- View all notes
.quit                   -- Exit
```

### Reset Database

To start fresh, simply delete the database file:
```bash
rm -rf ./data
```

It will be recreated on next run.

## Deployment

### Fly.io Deployment (Recommended)

This app is configured for Fly.io with SQLite on a persistent volume. See [FLY_SETUP.md](./FLY_SETUP.md) for detailed instructions.

**Quick Deploy:**

1. Install Fly CLI and login:
   ```bash
   fly auth login
   ```

2. Launch app (don't deploy yet):
   ```bash
   fly launch --no-deploy
   ```

3. Create SQLite volume:
   ```bash
   fly volumes create sqlite_data --region iad --size 1
   ```

4. Deploy:
   ```bash
   fly deploy
   ```

For more details, volume management, backups, and troubleshooting, see [FLY_SETUP.md](./FLY_SETUP.md).


### Docker Deployment

To build and run using Docker:

```bash
docker build -t my-app .

# Run the container
docker run -p 3000:3000 my-app
```

The containerized application can be deployed to any platform that supports Docker, including:

- AWS ECS
- Google Cloud Run
- Azure Container Apps
- Digital Ocean App Platform
- Fly.io
- Railway

### DIY Deployment

If you're familiar with deploying Node applications, the built-in app server is production-ready.

Make sure to deploy the output of `npm run build`

```
├── package.json
├── package-lock.json (or pnpm-lock.yaml, or bun.lockb)
├── build/
│   ├── client/    # Static assets
│   └── server/    # Server-side code
```

## Styling

This template comes with [Tailwind CSS](https://tailwindcss.com/) already configured for a simple default starting experience. You can use whatever CSS framework you prefer.

---

Built with ❤️ using React Router.
