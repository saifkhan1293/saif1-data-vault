import { createFileRoute, Outlet } from "@tanstack/react-router";

// Thin layout only: a session's own page and its driver sub-page are both
// full, independent views (not tab-like siblings sharing chrome), so this
// has no UI of its own -- just the Outlet that makes TanStack Router
// render sessions.$year.$round.$sessionType.index.tsx or
// .driver.$code.tsx under this URL prefix. Both children query the same
// useSession(year, round, sessionType) key, so nothing here needs to
// fetch or pass data down -- TanStack Query dedupes it for free.
export const Route = createFileRoute("/sessions/$year/$round/$sessionType")({
  component: () => <Outlet />,
});
