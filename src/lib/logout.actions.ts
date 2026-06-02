import { createServerFn } from "@tanstack/react-start";

import { clearSessionCookie } from "./session.server";

export const logoutUserAction = createServerFn({ method: "POST" }).handler(async () => {
  clearSessionCookie();
  return { ok: true };
});

