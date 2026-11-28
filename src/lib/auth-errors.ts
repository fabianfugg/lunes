export type AuthErrorKind =
  | "network"
  | "unconfirmed"
  | "rate-limit"
  | "weak-password"
  | "credentials"
  | "internal"
  | "invalid-email"
  | "signup-disabled"
  | "already-registered";

export function classifyAuthError(error: unknown): AuthErrorKind {
  if (!error || typeof error !== "object") return "internal";
  const detail = error as { code?: unknown; status?: unknown; name?: unknown; message?: unknown };
  const code = typeof detail.code === "string" ? detail.code : "";
  const message = typeof detail.message === "string" ? detail.message : "";
  if (
    detail.status === 429 ||
    ["over_request_rate_limit", "over_email_send_rate_limit", "over_sms_send_rate_limit"].includes(
      code,
    )
  )
    return "rate-limit";
  if (code === "email_not_confirmed") return "unconfirmed";
  if (
    code === "weak_password" ||
    /password is known to be weak|password should be at least/i.test(message)
  )
    return "weak-password";
  // Auth also wraps HTTP 5xx responses in AuthRetryableFetchError.
  // A received server failure is not a disconnected network.
  if (typeof detail.status === "number" && detail.status >= 500) return "internal";
  if (
    detail.name === "AuthRetryableFetchError" ||
    detail.status === 0 ||
    /failed to fetch|fetch failed|networkerror|network request failed|load failed/i.test(message)
  )
    return "network";
  if (code === "invalid_credentials") return "credentials";
  if (["email_address_invalid", "validation_failed"].includes(code)) return "invalid-email";
  if (code === "signup_disabled") return "signup-disabled";
  if (code === "user_already_exists") return "already-registered";
  return "internal";
}

const messages: Record<AuthErrorKind, string> = {
  network: "No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.",
  unconfirmed:
    "Tu correo aún no está confirmado. Abre el enlace de confirmación que te enviamos; revisa también spam.",
  "rate-limit":
    "Hubo demasiados intentos o envíos de correo. Espera unos minutos antes de volver a intentar.",
  "weak-password":
    "Esta contraseña es demasiado común o insegura. Elige una contraseña única y más larga para crear tu cuenta.",
  credentials:
    "Correo o contraseña incorrectos. Si tu registro fue rechazado, primero crea tu cuenta con una contraseña segura.",
  internal:
    "El servicio de acceso tuvo un fallo interno. Inténtalo más tarde; este error no indica que tu contraseña sea incorrecta.",
  "invalid-email": "Revisa que el correo tenga un formato válido.",
  "signup-disabled": "El registro no está disponible en este momento. Inténtalo más tarde.",
  "already-registered": "Este correo ya tiene una cuenta. Intenta entrar con ella.",
};

export function authErrorMessage(error: unknown): string {
  return messages[classifyAuthError(error)];
}
