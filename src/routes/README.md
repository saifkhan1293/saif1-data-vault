# Routes

This app uses **TanStack Router** with file-based routing (the `tanstackRouter`
plugin in `vite.config.ts`). Every `.tsx` file in this directory defines a route.
The only root layout is `src/routes/__root.tsx`.

## Routes in this app

| File                                                | URL                                                  |
| --------------------------------------------------- | ---------------------------------------------------- |
| `index.tsx`                                         | `/`                                                  |
| `ask.tsx`                                           | `/ask` (static layout preview)                       |
| `sessions.$year.$round.$sessionType.tsx`            | `/sessions/:year/:round/:sessionType` (layout)       |
| `sessions.$year.$round.$sessionType.index.tsx`      | the session page                                     |
| `sessions.$year.$round.$sessionType.compare.tsx`    | `.../compare`                                        |
| `sessions.$year.$round.$sessionType.driver.$code.tsx` | `.../driver/:code`                                 |
| `__root.tsx`                                        | app shell, wraps every page                          |

A bare `$` marks a dynamic segment, and `.` in a file name is a `/` in the URL.

`routeTree.gen.ts` (in `src/`) is auto-generated. Don't edit it by hand.
