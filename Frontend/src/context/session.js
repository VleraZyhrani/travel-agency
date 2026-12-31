const SESSION_KEY = "travelAgencySession";

export function tokenExpiry(token) {
  try {
    const payload = token.split(".")[1];

    const decoded = JSON.parse(
      atob(payload.replace(/-/g, "+").replace(/_/g, "/"))
    );

    return Number(decoded.exp) * 1000;
  } catch {
    return 0;
  }
}

export function readSession() {
  try {
    const session = JSON.parse(
      sessionStorage.getItem(SESSION_KEY)
    );

    if (
      !session?.token ||
      !session?.user ||
      !["ADMIN", "CLIENT"].includes(session.user.role) ||
      !(tokenExpiry(session.token) > Date.now())
    ) {
      return null;
    }

    return session;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  if (session) {
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify(session)
    );
  } else {
    sessionStorage.removeItem(SESSION_KEY);
  }
}