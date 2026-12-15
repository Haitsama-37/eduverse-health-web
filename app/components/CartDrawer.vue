<script setup lang="ts">
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-vue-next'
import { formatIdr } from '#shared/utils/calendar'

const { items, isOpen, totalCount, totalPrice, updateQty, removeItem, closeCart } = useCart()
const { open: openRegister } = useRegistrationModal()

function proceedCheckout() {
  if (items.value.length === 0) return
  const summaryTitle =
    items.value.length === 1
      ? items.value[0]!.title
      : `${items.value[0]!.title} (+${items.value.length - 1} program lainnya)`

  const detailLines = items.value
    .map(i => `• ${i.title} (${i.qty}x ${i.price > 0 ? formatIdr(i.price) : 'Hubungi Admin'})`)
    .join('\n')

  closeCart()
  openRegister({
    eventId: items.value.length === 1 && items.value[0]!.type === 'event' ? items.value[0]!.id : undefined,
    programSlug: items.value.length === 1 && items.value[0]!.type === 'program' ? items.value[0]!.slug : undefined,
    eventTitle: summaryTitle,
    category: items.value.length === 1 ? items.value[0]!.category : 'Cart Checkout',
    dateLabel: items.value.length === 1 ? items.value[0]!.scheduleLabel : `${totalCount.value} peserta/paket`,
    price: totalPrice.value,
    defaultNotes: `Rincian Keranjang:\n${detailLines}`,
    participantsCount: totalCount.value,
    fromCart: true,
  })
}
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isOpen"
        class="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-label="Keranjang Program"
        @click.self="closeCart"
      >
        <div class="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
          <!-- Header -->
          <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div class="flex items-center gap-2.5">
              <ShoppingBag class="h-5 w-5 text-[#068FED]" />
              <h3 class="font-heading text-base font-bold text-[#232323]">
                Keranjang Program
                <span class="ml-1 rounded-full bg-[#EEF7FE] px-2 py-0.5 text-xs font-semibold text-[#068FED]">
                  {{ totalCount }}
                </span>
              </h3>
            </div>
            <button
              type="button"
              class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Tutup keranjang"
              @click="closeCart"
            >
              <X class="h-5 w-5" />
            </button>
          </div>

          <!-- Body -->
          <div class="custom-scrollbar flex-1 overflow-y-auto p-6">
            <div v-if="items.length === 0" class="flex h-full flex-col items-center justify-center text-center">
              <div class="flex h-16 w-16 items-center justify-center rounded-full bg-[#F0F9F9] text-[#068FED]">
                <ShoppingBag class="h-7 w-7" />
              </div>
              <p class="mt-4 font-heading text-sm font-semibold text-[#232323]">
                No products in the cart
              </p>
              <p class="mt-1.5 max-w-xs text-xs leading-relaxed text-[#767D86]">
                Tambahkan program sertifikasi atau pelatihan pilihan Anda untuk melanjutkan pendaftaran.
              </p>
              <NuxtLink to="/programs" class="btn-primary mt-6 !py-2.5 !px-5 !text-xs" @click="closeCart">
                Browse Programs
                <ArrowRight class="h-3.5 w-3.5" />
              </NuxtLink>
            </div>

            <div v-else class="space-y-4">
              <div
                v-for="item in items"
                :key="item.key"
                class="flex gap-3.5 rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-3.5"
              >
                <img
                  :src="item.image"
                  :alt="item.title"
                  class="h-16 w-16 shrink-0 rounded-lg border border-slate-200 bg-white object-contain"
                />
                <div class="min-w-0 flex-1">
                  <div class="flex items-start justify-between gap-2">
                    <h4 class="line-clamp-2 font-heading text-xs font-bold leading-snug text-[#232323]">
                      {{ item.title }}
                    </h4>
                    <button
                      type="button"
                      class="shrink-0 rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      aria-label="Hapus item"
                      @click="removeItem(item.key)"
                    >
                      <Trash2 class="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p class="mt-0.5 text-[11px] text-[#767D86]">{{ item.scheduleLabel }}</p>

                  <div class="mt-2.5 flex items-center justify-between gap-2">
                    <div class="inline-flex items-center rounded-md border border-slate-200 bg-white">
                      <button
                        type="button"
                        class="px-2 py-1 text-slate-600 hover:bg-slate-50"
                        aria-label="Kurangi jumlah"
                        @click="updateQty(item.key, -1)"
                      >
                        <Minus class="h-3 w-3" />
                      </button>
                      <span class="px-2.5 font-heading text-xs font-semibold tabular-nums text-[#232323]">
                        {{ item.qty }}
                      </span>
                      <button
                        type="button"
                        class="px-2 py-1 text-slate-600 hover:bg-slate-50"
                        aria-label="Tambah jumlah"
                        @click="updateQty(item.key, 1)"
                      >
                        <Plus class="h-3 w-3" />
                      </button>
                    </div>

                    <p class="font-heading text-xs font-bold tabular-nums text-[#232323]">
                      {{ formatIdr(item.price * item.qty) }}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Footer Summary -->
          <div v-if="items.length > 0" class="border-t border-slate-200 bg-[#FAFBFD] p-6">
            <div class="flex items-center justify-between text-sm">
              <span class="text-[#54595F]">Estimasi Total ({{ totalCount }} item)</span>
              <span class="font-heading text-lg font-bold tabular-nums text-[#232323]">
                {{ formatIdr(totalPrice) }}
              </span>
            </div>
            <button
              type="button"
              class="btn-primary mt-4 w-full !py-3 !text-xs uppercase tracking-wider"
              @click="proceedCheckout"
            >
              Lanjut Pendaftaran / Checkout
              <ArrowRight class="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
