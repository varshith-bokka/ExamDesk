# Screenshot-Perfect Build

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/4a6a864b-718a-41a3-91dc-65110c45943e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Admin Assessment Management System

TanStack Start application with role-based access (Student, Admin) covering the full assessment lifecycle:

- **Students**: view academic years, assessments, results, and profile
- **Admin**: manage academic years, assessments (CRUD + question management), students, reports, proctoring logs, settings, and profile

### Admin routes (`src/routes/admin/`)

| Route | Purpose |
|-------|---------|
| `index.tsx` | Admin dashboard |
| `academic-years.tsx` | Academic year management |
| `assessments.tsx` | Assessment list |
| `assessments/$assessmentId.tsx` | Assessment detail & questions |
| `assessments/new.tsx` | Create assessment |
| `assessments/$assessmentId/edit.tsx` | Edit assessment |
| `students.tsx` | Student roster |
| `students/$id.tsx` | Student detail |
| `reports.tsx` | Assessment reports & CSV export |
| `proctoring.tsx` | Proctoring activity logs |
| `settings.tsx` | System settings & exam rules |
| `profile.tsx` | Admin profile |

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
