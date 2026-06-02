import { getRequestHeader, setResponseHeader } from "@tanstack/react-start/server";

const SESSION_COOKIE_NAME = process.env.NODE_ENV === "production" ? "__Host-session" : "chama-session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function getCookieAttributes() {
  const attributes = ["HttpOnly", "SameSite=Lax", "Path=/", `Max-Age=${SESSION_MAX_AGE_SECONDS}`];

  if (process.env.NODE_ENV === "production") {
    attributes.push("Secure");
  }

  return attributes;
}

export function readSessionToken() {
  const header = getRequestHeader("cookie");
  if (!header) {
    return null;
  }

  for (const part of header.split(/;\s*/)) {
    const equalsIndex = part.indexOf("=");
    if (equalsIndex === -1) {
      continue;
    }

    const name = part.slice(0, equalsIndex);
    if (name === SESSION_COOKIE_NAME) {
      return part.slice(equalsIndex + 1);
    }
  }

  return null;
}

export function setSessionCookie(token: string) {
  setResponseHeader(
    "Set-Cookie",
    [`${SESSION_COOKIE_NAME}=${token}`, ...getCookieAttributes()].join("; "),
  );
}

export function clearSessionCookie() {
  setResponseHeader(
    "Set-Cookie",
    [`${SESSION_COOKIE_NAME}=`, ...getCookieAttributes(), "Max-Age=0"].join("; "),
  );
}
