# Work Day Calendar

A dashboard for the working day: today's schedule on one side, the tasks that need attention on the other. It is meant to stay open on a screen, so changes to tasks, events and calendars show up without a reload.

![Home page with today's date, a task list and the day's schedule](docs/screenshot.jpg)

## Features

- **Day schedule** drawn to scale from the day's events, with overlapping events side by side in their calendar's color.
- **Task panel** that rotates through incomplete, pending and overdue tasks, showing how long is left or overdue.
- **Task, event and calendar management**: create and edit all three, with search, sorting and paging in the task and calendar lists.
- **Live updates** on the home page, sent over socket.io whenever a task, event or calendar changes.
- **Validated API**: the forms and the server share the same zod schemas. Invalid input returns a 400 and unknown records return a 404.

## Stack

- [Nuxt 3](https://nuxt.com) (Vue 3, Nitro) and TypeScript
- [Nuxt UI](https://ui.nuxt.com) and Tailwind CSS
- SQLite through [Knex](https://knexjs.org) and better-sqlite3
- [socket.io](https://socket.io), [zod](https://zod.dev) and [Luxon](https://moment.github.io/luxon/)
- Vitest with `@nuxt/test-utils`, ESLint, Prettier and GitHub Actions

## Setup

Requires Node.js 22.18 or newer.

```bash
npm install
npm run db:seed   # optional: sample calendars, events and tasks for today
npm run dev       # http://localhost:3000
```

The database is created on first start at `server/database.sqlite3`. Set `DATABASE_FILE`, for example in `.env`, to keep it somewhere else.

| Command             | What it does                                                                            |
| ------------------- | --------------------------------------------------------------------------------------- |
| `npm test`          | Runs the unit tests, then builds the app and tests its API against a temporary database |
| `npm run lint`      | Runs ESLint and the Prettier rules                                                      |
| `npm run typecheck` | Checks the types                                                                        |
| `npm run build`     | Builds for production into `.output`                                                    |
| `npm run preview`   | Serves the production build                                                             |

## API

| Method and path                                                     | Purpose                                                         |
| ------------------------------------------------------------------- | --------------------------------------------------------------- |
| `GET /api/tasks`, `GET /api/calendars`                              | List, with `q`, `orderBy`, `order`, `perPage` and `currentPage` |
| `POST /api/tasks`, `/api/calendars`, `/api/events`                  | Create                                                          |
| `GET`/`PUT /api/tasks/:id`, `/api/calendars/:id`, `/api/events/:id` | Read or update one                                              |
| `GET /api/tasks/incomplete`, `/pending`, `/overdue`                 | The task panel's lists                                          |
| `GET /api/events/today`                                             | Today's events                                                  |

## Limitations

- The schedule only shows events that start today, and there is no list of other days' events. Reaching one of those takes its `/events/:id` address.
- Tasks, events and calendars cannot be deleted in the app.
- There are no user accounts, so run it for yourself on a trusted network.
- "Today" is decided by the server's time zone.

## License

[MIT](LICENSE)
