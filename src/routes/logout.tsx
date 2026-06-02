import { createFileRoute, redirect } from "@tanstack/react-router";

import { logoutUserAction } from "@/lib/logout.actions";

export const Route = createFileRoute("/logout")({
  beforeLoad: async () => {
    await logoutUserAction();
    throw redirect({ to: "/" });
  },
});

