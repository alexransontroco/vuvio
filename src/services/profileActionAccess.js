export function requireSignedInProfileAction(user, navigate, location) {
  if (user?.uid) return true;
  navigate('/login', {
    state: { returnTo: `${location.pathname}${location.search}` },
  });
  return false;
}
