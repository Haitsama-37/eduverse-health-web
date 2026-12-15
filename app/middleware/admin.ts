export default defineNuxtRouteMiddleware(async () => {
  const fetchFn = import.meta.server ? useRequestFetch() : $fetch
  try {
    const res = await fetchFn<{ authenticated: boolean; email: string | null }>('/api/admin/auth/me')
    if (!res?.authenticated) {
      return navigateTo('/admin/login')
    }
  } catch {
    return navigateTo('/admin/login')
  }
})
