export const loginFailedPath = (register = false) =>
  `/login?tab=${register ? "register" : "login"}&error=auth_failed`;
