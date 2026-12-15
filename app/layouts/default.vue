<template>
  <div class="flex min-h-screen flex-col bg-[#FAFBFD] text-[#232323]">
    <SiteHeader />
    <main class="flex-1">
      <slot />
    </main>
    <SiteFooter />
    <CartDrawer />
    <RegistrationModal />
  </div>
</template>
