import { createRootRoute, Outlet } from '@tanstack/react-router'

export const rootRoute = createRootRoute({
  component: RootRouteComponent,
})

function RootRouteComponent() {
  return <Outlet />
}
