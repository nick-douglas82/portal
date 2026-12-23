import { Outlet } from '@tanstack/react-router'

export function AuthLayout() {
  return (
    <main className="mx-auto w-full max-w-sm space-y-4 p-6">
      <Outlet />
    </main>
  )
}
