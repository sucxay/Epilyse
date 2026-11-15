# Architecture

## Backend

- `backend/main.py`: Creates the FastAPI application and registers API routers.
- `backend/app/auth.py`: Verifies Supabase access-token JWTs with JWKS and exposes the reusable FastAPI user dependency.
- `backend/app/api/repositories.py`: Registers GitHub repositories.
- `backend/app/api/cloning.py`: Exposes exact-commit repository cloning.
- `backend/app/api/graph.py`: Builds graphs and serves the latest persisted graph snapshot.
- `backend/app/api/webhook.py`: Verifies GitHub push deliveries and runs persisted ingestion.
- `backend/app/db/database.py`: Provides SQLite connections.
- `backend/app/db/init_db.py`: Creates the SQLite schema.
- `backend/app/services/github_ingestion.py`: Validates GitHub repositories and registration data.
- `backend/app/services/mongodb.py`: Verifies MongoDB connectivity and persists each authenticated user's two most recent repository registrations.
- `backend/app/services/repo_cloner.py`: Performs exact shallow Git checkouts.
- `backend/app/services/source_analyzer.py`: Discovers and classifies source files.
- `backend/app/parser/tree_sitter_parser.py`: Parses supported source files.
- `backend/app/graph/builder.py`: Builds dependency graph nodes and edges.

## Frontend

### Application Shell
- `frontend/src/app/layout.tsx`: Root layout — renders `AppSidebar` + scrollable `main` content area as a full-height flex shell.
- `frontend/src/components/AppSidebar.tsx`: Persistent 220px sidebar with Epilyse branding, SVG-icon nav links for all routes, 2px accent active indicator, and footer with engine version.

### Pages
- `frontend/src/app/page.tsx`: Overview page — compact repository registration form, analysis status header, stat cards grid, entity distribution table, checkout reference panel; hydrates the MongoDB-persisted registration when no local analysis exists.
- `frontend/src/app/graph/page.tsx`: Full-workspace graph page — polls ingestion status, renders GraphCanvas filling available viewport height, prefers the MongoDB-persisted repository over the browser cache.
- `frontend/src/app/commits/page.tsx`: Commit history page — shows commit SHA, revision metadata, and entity hash registry from stored graph data.
- `frontend/src/app/contributors/page.tsx`: Contributors page — derives codebase area ownership from graph node directory structure; shows honest empty state for Git Blame (not in backend).
- `frontend/src/app/quality/page.tsx`: Quality analysis page — stability index from code_hash/previous_reference fields, entity breakdown by kind, complexity registry.
- `frontend/src/app/repositories/page.tsx`: Repositories page — shows the authenticated user's MongoDB-persisted registration with repository status and direct navigation shortcuts.
- `frontend/src/app/settings/page.tsx`: Settings page — backend connection inspector, server-side registration inspector, localStorage cache manager, engine capabilities roadmap.
- `frontend/src/app/login/page.tsx`: Login page — responsive dark landing layout with animated repository map and Supabase sign-in options.
- `frontend/src/app/signup/page.tsx`: Signup page — matching animated account creation layout with password confirmation.
- `frontend/src/app/auth/callback/page.tsx`: OAuth callback page — exchanges the Supabase PKCE code and restores the browser session.

### Components
- `frontend/src/components/AnalysisPanel.tsx`: Compact inline repository registration form; drives register → clone → graph API sequence; exposes step-aware loading and error states.
- `frontend/src/components/GraphCanvas.tsx`: Full-featured HTML5 Canvas graph renderer — d3-force layout, glow sprites, cursor spotlight, particles, ripples, zoom/pan, keyboard nav, inspector panel, community clustering.
- `frontend/src/components/AppSidebar.tsx`: (see above under Application Shell)
- `frontend/src/components/StatCard.tsx`: Dark minimal stat card with monospace metric value.
- `frontend/src/components/StatRow.tsx`: Compact label-left / value-right information row for dense data panels.
- `frontend/src/components/CustomCursor.tsx`: Optional pointer-fine cursor follower with lerp smoothing.
- `frontend/src/components/Sidebar.tsx`: Re-exports `AppSidebar` for backward compatibility.
- `frontend/src/components/AuthForm.tsx`: Shared responsive login and signup experience with Supabase authentication, animated repository map, and password visibility state.
- `frontend/src/components/AuthGate.tsx`: Client-side Supabase session gate that protects dashboard routes and redirects auth routes without callback races.

### API & Graph Libraries
- `frontend/src/lib/supabase.ts`: Browser Supabase client singleton, session access, callback URL, and auth error helpers.
- `frontend/src/lib/api.ts`: Defines all frontend API contracts (types + fetch functions) and the shared request helper with timeout and error handling.
- `frontend/src/lib/useLastRegisteredRepository.ts`: Loads the authenticated user's MongoDB-persisted repository registration for dashboard hydration.
- `frontend/src/lib/graph/theme.ts`: Single source of truth for all graph visual constants — palette, edge colors, node kind styles, layout and interaction parameters.
- `frontend/src/lib/graph/layout.ts`: d3-force simulation factory with cluster gravity, degree-based sizing, and saved position restoration.
- `frontend/src/lib/graph/render.ts`: Frame renderer — background, edges with particles, nodes with glow sprites, labels with collision detection.
- `frontend/src/lib/graph/labels.ts`: Label candidate selection and greedy collision-free placement.
- `frontend/src/lib/graph/communities.ts`: Directory-based community clustering, color assignment, and community–node mapping.
- `frontend/src/lib/graph/interaction.ts`: Interaction state machine — cursor smoothing, hover dimming, ripples, particles, keyboard navigation.
- `frontend/src/lib/graph/spatial.ts`: Spatial grid for O(1) hit testing and radius queries.

## Design System
The UI uses a dark Orchestrator-inspired design language with a `#111318` background, `#0d1117` sidebar, cool blue accent (`#4f7cff`), and thin `rgba(255,255,255,0.08)` borders. All design tokens are defined in `tailwind.config.ts` and `src/app/globals.css`.

## Data Flow
1. User submits a GitHub URL in `AnalysisPanel` → register → clone → build graph (3 sequential API calls).
2. Registration persists the two most recent repositories per authenticated user in MongoDB; registering a third prunes that user's oldest registration.
3. Results stored in `localStorage` under `coderag-latest-graph` and `epilyse-repository-id`.
4. Dashboard pages load `GET /repositories/last-registered` and prefer the MongoDB registration over the browser cache.
5. Graph page polls `/repositories/{id}` and `/repositories/{id}/graph/latest` every 5s.
6. Commits, Contributors, Quality, and Repositories pages derive their views from the stored `coderag-latest-graph` JSON — no additional API endpoints required.

## Production Persistence
Uses SQLite and graph snapshots at paths configured by `EPILYSE_DB_PATH` and `EPILYSE_GRAPH_ROOT`. On Render, both paths must be inside the same mounted persistent disk; the default local paths remain under `data/`.

MongoDB persistence requires `MONGODB_URI`, `MONGODB_DATABASE`, and `MONGODB_COLLECTION` in the backend deployment environment. The backend stores one latest-registration document per authenticated Supabase user UUID in the configured collection.
