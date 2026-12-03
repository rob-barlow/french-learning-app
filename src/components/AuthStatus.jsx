// Top-right corner: "Sign in with Google", or the user's name and a sign-out button.
// Both just talk to the shared auth service, which does the real work.

import { AUTH_URL, useUser } from '../hooks/useUser.js';

export default function AuthStatus() {
  const { loaded, user } = useUser();
  const here = window.location.href; // where the auth service should send people back to

  return (
    <div id="auth" className="auth">
      {AUTH_URL && loaded && !user && (
        <a
          id="signin"
          className="btn ghost"
          href={`${AUTH_URL}/login?return_to=${encodeURIComponent(here)}`}
        >
          Sign in with Google
        </a>
      )}
      {user && (
        <>
          <span id="who" className="who">{user.name}</span>
          {/* A plain form post, so no cross-site fetch (and no CORS) is needed to sign out. */}
          <form id="signoutForm" method="POST" action={`${AUTH_URL}/logout`}>
            <input type="hidden" name="return_to" id="signoutReturn" value={here} readOnly />
            <button className="ghost" type="submit">Sign out</button>
          </form>
        </>
      )}
    </div>
  );
}
