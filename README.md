# Parcelwise

**[Live demo](https://parcelwise-j6m0.onrender.com)**

Built to show how I'd approach an internal title-operations tool in Angular.

An internal tool for managing property title search orders in US counties, built with Angular 22 and NgRx SignalStore.

A coordinator assigns orders and follows their due dates. Researchers update their own orders and record the documents they find.

> **This is a portfolio demo.** The company, people, properties and orders are invented. There is no backend: an HTTP interceptor simulates the API, and your changes stay in your browser. The login is simulated too: you pick a user in the header.

![Orders list with filters, overdue orders and one row being edited](docs/orders-list.png)

![Order detail in the dark theme, with the form and the documents found](docs/order-detail-dark.png)

## Try it

Use the user menu at the right of the header to switch roles. There is no password.

1. **M. Vance · Coordinator** (the default) can edit every field of any order, assign orders in bulk and mark them as completed.
2. **S. Chen · Researcher** can only change the status, notes and documents of their own open orders, and cannot complete them. Other orders are read only.

To compare them, open [PW-2026-04191](https://parcelwise-j6m0.onrender.com/orders/PW-2026-04191), which is assigned to S. Chen, and switch users.

| Coordinator                                                                                    | Researcher                                                                                                          |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| ![Order detail as a coordinator, with every field editable](docs/order-detail-coordinator.png) | ![The same order as a researcher, with only status, notes and documents editable](docs/order-detail-researcher.png) |

## What to try

- **Filter, sort and change the page**, then reload or share the URL. The list comes back the same.
- **Edit a row** with the pencil button, using only the keyboard if you like.
- **Make saving fail:** open "Demo settings", set "Failing requests" to "Saving changes" and edit a row. The change appears at once and is then rolled back, with a retry.
- **Open an order** and add, edit or remove documents. Leaving with unsaved changes asks first.
- **Sign in as S. Chen**, a researcher. Only their own open orders are editable, and only some fields.

## Run it

You need Node 24 (see `.node-version`) and pnpm.

```bash
pnpm install
pnpm start        # http://localhost:4200
```

| Command          | What it does                                      |
| ---------------- | ------------------------------------------------- |
| `pnpm test`      | Unit tests of stores, rules and forms (Vitest)    |
| `pnpm e2e`       | End-to-end tests (Playwright)                     |
| `pnpm lint`      | ESLint, including the architecture rules below    |
| `pnpm typecheck` | Types of the scripts and end-to-end tests         |
| `pnpm test:data` | Checks that the data file is consistent           |
| `pnpm build`     | Production build in `dist/parcelwise-app/browser` |

The first time, `pnpm e2e` needs a browser: run `pnpm exec playwright install chromium`, or use your own Chrome with `PW_CHANNEL=chrome pnpm e2e`.

## Technical decisions

### State

| State                                        | Where it lives                   | Why                                                    |
| -------------------------------------------- | -------------------------------- | ------------------------------------------------------ |
| Filters, sort, page                          | URL                              | Reload, Back and shared links work with no extra code  |
| Orders, selection, loading and errors        | `OrdersStore`, global            | Several parts of the app need them                     |
| User and theme                               | `SessionStore`, global           | The whole app depends on them                          |
| One order with its documents                 | `OrderDetailStore`, one per page | It is created and destroyed with the page              |
| Row draft, form values, text not yet applied | The component                    | Nobody else needs them, and cancelling is just closing |

- **SignalStore instead of the classic Store.** The state is small and mostly derived. Actions, reducers and effects would add files without adding clarity.
- **Whatever can be calculated is not stored.** "Overdue" depends on the status and the date, so it is a `computed`. Storing it would allow contradictory data.
- **Components never call the API.** Components use stores, stores use one API service, and only that service knows the URLs. ESLint enforces it.

### Saving

- **The list is optimistic.** The change appears at once. If the API fails, only that row is restored, so other rows that are saving are not affected. A row is locked while it saves.
- **The detail page is not.** The form already shows the new values, and rolling back would delete what the user typed.
- **Only changed fields are sent.**

### Rules

- **One set of rules.** The table, the detail form and the simulated API call the same validation and permission functions.
- **The API checks permissions again** and answers 403. Hiding a button is not security.

### Simulated API

- **An interceptor, not a fake service.** The app uses the real `HttpClient`, with real status codes and errors. To use a real backend, remove the interceptor from `app.config.ts` and add a proper login.
- **Data in its own file.** `public/data/orders.json` has 2,000 orders written by a script with a fixed seed. Due dates move with the calendar, so the demo does not end up with everything overdue.

### Interface

- **Plain CSS with variables.** A theme only changes variable values. A unit test checks that both themes define the same names and meet WCAG AA contrast.
- **Native elements.** Buttons, inputs and selects are native elements with styling directives, so keyboard and form behaviour come from the browser.
- **Focus is never lost.** After a save, a retry or a page change, the focus goes somewhere predictable.

### Tests

- **Unit tests** cover the stores, including rollback, plus validation, permissions, URL parsing and forms.
- **Four Playwright tests** cover what crosses several layers: filters after a reload, a saved edit, a failed save and researcher permissions.

## Limits, and what would change

- **All orders load once and are filtered in the browser.** With 2,000 rows, sorting takes about 20 ms on my machine. With tens of thousands, filters, sort and pages would move to the server. The URL and the components would stay the same.
- **No conflict detection.** If two people edit the same order, the last save wins. A real API would need a version number per order.
- **Permissions run in the browser**, as part of the simulated API. They show the behaviour, not real security.

## Left out on purpose

- Creating orders, and uploading or viewing document files.
- Real authentication and user management.
- Translations: the interface is only in English.
- Tests with a real screen reader. Roles, labels, focus and contrast were checked with axe-core and the keyboard.

## Deploy

It is a static site, and both configurations are included:

- **Vercel:** import the repository. `vercel.json` has the build and the routes.
- **Render:** create a Blueprint from the repository. `render.yaml` has the same settings.
