import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const signupSchema = z.object({
  fullName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(5),
  pin: z.string().min(4),
});

const loginSchema = z.object({
  identifier: z.string().min(1),
  pin: z.string().min(4),
});

export const registerUserAction = createServerFn({ method: "POST" })
  .inputValidator(signupSchema)
  .handler(async ({ data }) => {
    const { registerUser } = await import("./auth.server");
    return registerUser(data);
  });

export const loginUserAction = createServerFn({ method: "POST" })
  .inputValidator(loginSchema)
  .handler(async ({ data }) => {
    const { loginUser } = await import("./auth.server");
    return loginUser(data);
  });

export const getCurrentUserAction = createServerFn({ method: "GET" }).handler(async () => {
  const { getCurrentUser } = await import("./auth.server");
  return getCurrentUser();
});
