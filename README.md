# ExamDesk

Admin Assessment Management System for colleges and examination cells.

ExamDesk is a college assessment platform: students take timed online assessments for their academic year and see results at once, while admins manage papers, students, proctoring signals, reports, and system settings.

## Purpose

- **Students**: view academic years, attend assigned assessments, see instant results, track performance, and manage their profile.
- **Admins (examination cell)**: manage academic years, create and edit assessments with questions, oversee the student roster, review proctoring logs, generate reports, and configure exam rules and settings.

## Features

- Role-based access (Student / Admin) with guarded routes
- Timed online assessments with fullscreen mode, question palette, mark-for-review, auto-save, and auto-submit
- Proctoring signals (fullscreen exit / tab switch) logged with timestamps
- Instant scoring and year-wise / department-wise reports with CSV export
- Academic year, student, and assessment CRUD management
- System settings and exam rules (warning limit, scoring, status)
- Student and admin profile management

## Technology stack

- [TanStack Start](https://tanstack.com/start) (React router + SSR)
- [React](https://react.dev/) 19 with TypeScript
- [Tailwind CSS](https://tailwindcss.com/)
- [Radix UI](https://www.radix-ui.com/) primitives
- [Lucide React](https://lucide.dev/) icons
- [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) validation
- [Vitest](https://vitest.dev/) for unit tests

## Project structure

```
src/
  lib/           # API client, seed data, business rules, schemas, types, brand config
  routes/        # TanStack Start file-based routes (/, /login, /register, /admin, /student, /exam)
  components/    # Shared UI (auth layout, shell, brand, forms, panels)
  test/          # Unit tests (business rules)
```

## Development

This project is continued with [Kilo Code](https://kilo.ai) as the primary coding assistant (Lovable credits have been exhausted).

You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd examdesk
npm i
npm run dev
```

Available scripts:

| Script | Purpose |
|--------|---------|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm run format` | Format with Prettier |
| `npm test` | Run the test suite |

## Deployment

The app is a TanStack Start application. Build with `npm run build` and deploy the output to any platform that supports Node.js SSR (or follow your hosting provider's TanStack Start guide).

**Live demo:** https://exam-desk-mu.vercel.app/ (deployed on Vercel)
