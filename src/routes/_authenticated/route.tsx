import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { loadSession } from "@/lib/accounts";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: () => {
    if (!loadSession()) throw redirect({ to: "/login", replace: true });
  },
  component: Outlet,
});
