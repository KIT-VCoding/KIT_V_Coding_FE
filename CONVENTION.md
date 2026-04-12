# Frontend Convention (React + Vite)

## 1) Tech Stack

- Language: JavaScript
- UI: React
- Build/Dev Server: Vite
- Package Manager: Yarn
- Styling: Tailwind CSS
- Routing: React Router

## 2) Naming & File Rules

- Folder: `kebab-case`
- Component file: `PascalCase` (example: `UserCard.jsx`)
- Function / variable: `camelCase`
- React component name: `PascalCase`
- Custom hook: `use` prefix (example: `useAuth.js`)
- Constant: `UPPER_SNAKE_CASE` (only for true constants)

## 3) Recommended Project Structure

```txt
src/
  app/
    App.jsx
    main.jsx
    routes/
      index.jsx
  pages/
    home/
      HomePage.jsx
  widgets/
    header/
      Header.jsx
  features/
    auth/
      api/
        login.js
      model/
        useAuthStore.js
      ui/
        LoginForm.jsx
  entities/
    user/
      api/
      model/
      ui/
  shared/
    api/
      client.js
      error.js
    config/
      env.js
    lib/
      cn.js
    ui/
      Button.jsx
    hooks/
      useDebounce.js
    styles/
      globals.css
```

Rules:
- Reusable generic code goes in `shared/`
- Business-domain code goes in `entities/` or `features/`
- Route-level screens go in `pages/`
- App shell, provider setup, router setup go in `app/`

## 4) Component Rules

- One component, one file
- Keep presentational components dumb when possible
- Put data fetching/business logic in hooks or feature model layer
- Split component when file exceeds about 200 lines

## 5) Styling Rules (Tailwind)

- Use Tailwind utility classes first
- Extract repeated class patterns into reusable UI components
- Use `clsx` + `tailwind-merge` (or `cn` helper) for conditional class names
- Avoid inline style unless dynamic pixel calculation is required
- Mobile-first responsive design

Breakpoint baseline:
- `sm`: 640
- `md`: 768
- `lg`: 1024
- `xl`: 1280
- `2xl`: 1536

## 6) State Management Rules

Default policy:
- Local UI state: React `useState`, `useReducer`
- Server state (API cache): TanStack Query
- Global client state (only if needed): Zustand

Do not:
- Put server response cache in Zustand
- Make everything global state by default

## 7) Routing Rules (React Router)

- Define routes centrally in `src/app/routes/index.jsx`
- Lazy load page components for major routes
- Use route path constants to avoid hard-coded string duplication
- Guarded routes should use wrapper components (`RequireAuth`)

## 8) API / Networking Rules

- Use `fetch` as default (no extra dependency unless needed)
- Create shared API client in `src/shared/api/client.js`
- Standardize response/error handling in one place
- Always handle:
  - loading
  - empty state
  - error state

Error handling policy:
- User-facing error: toast or inline message
- Unexpected error: log to monitoring (future integration point)

## 9) Environment Variables

- Client-exposed env keys must start with `VITE_`
- Never commit secrets to repository
- Provide `.env.example` for required keys

## 10) Code Quality

- Lint: ESLint
- Format: Prettier
- Recommended commands:
  - `yarn lint`
  - `yarn lint:fix`
  - `yarn format`

Recommended pre-commit:
- `lint-staged` + `husky` for staged file lint/format

## 11) Testing Policy

Default:
- Unit/Component test: Vitest + React Testing Library
- E2E: Playwright (add when core flow stabilizes)

Minimum test targets:
- Critical business logic hooks
- Core page rendering and user interaction
- Utility functions with branch logic

## 12) Git / Commit / PR Rules

- Branch naming:
  - `feature/*`
  - `fix/*`
  - `chore/*`
- Commit convention: Conventional Commits
  - `feat: ...`
  - `fix: ...`
  - `refactor: ...`
  - `chore: ...`
  - `docs: ...`
  - `test: ...`

PR checklist:
- Lint passes
- Build passes
- Key screen manually tested
- Breaking changes documented

## 13) Accessibility & UX Baseline

- Ensure keyboard navigation works on interactive elements
- Provide `aria-label` for icon-only buttons
- Keep color contrast at accessible level
- Show loading feedback for asynchronous actions

## 14) Performance Baseline

- Route-level code splitting
- Memoize expensive calculations only when measured bottleneck exists
- Optimize images (size, format, lazy loading)
- Avoid unnecessary re-renders by stabilizing props and handlers

---

This document is the default convention for this project.
If exceptions are needed, discuss in PR and document the rationale.
