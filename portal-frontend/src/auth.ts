export function isAuthenticated(): boolean {
  return Boolean(localStorage.getItem('auth_token'))
}
