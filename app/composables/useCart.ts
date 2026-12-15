import { computed, onMounted, watch } from 'vue'

export interface CartItem {
  key: string
  type: 'program' | 'event'
  id?: string
  slug: string
  title: string
  category: string
  scheduleLabel: string
  price: number
  image: string
  qty: number
}

const STORAGE_KEY = 'eduverse_health_cart_v1'

export function useCart() {
  const items = useState<CartItem[]>('eduverse-cart-items', () => [])
  const isOpen = useState<boolean>('eduverse-cart-open', () => false)
  const hydrated = useState<boolean>('eduverse-cart-hydrated', () => false)

  if (import.meta.client) {
    onMounted(() => {
      if (!hydrated.value) {
        try {
          const raw = localStorage.getItem(STORAGE_KEY)
          if (raw) {
            const parsed = JSON.parse(raw)
            if (Array.isArray(parsed)) items.value = parsed
          }
        } catch {
          // ignore corrupted storage
        }
        hydrated.value = true
      }
    })

    watch(
      items,
      (val) => {
        if (!hydrated.value) return
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(val))
        } catch {
          // ignore quota error
        }
      },
      { deep: true },
    )
  }

  const totalCount = computed(() => items.value.reduce((acc, item) => acc + item.qty, 0))
  const totalPrice = computed(() => items.value.reduce((acc, item) => acc + item.price * item.qty, 0))

  function addItem(payload: Omit<CartItem, 'qty'>, qty = 1) {
    const existing = items.value.find(i => i.key === payload.key)
    if (existing) {
      existing.qty += qty
    } else {
      items.value.push({ ...payload, qty })
    }
    isOpen.value = true
  }

  function updateQty(key: string, delta: number) {
    const idx = items.value.findIndex(i => i.key === key)
    if (idx === -1) return
    const nextQty = items.value[idx]!.qty + delta
    if (nextQty <= 0) {
      items.value.splice(idx, 1)
    } else {
      items.value[idx]!.qty = nextQty
    }
  }

  function removeItem(key: string) {
    items.value = items.value.filter(i => i.key !== key)
  }

  function clearCart() {
    items.value = []
  }

  function openCart() {
    isOpen.value = true
  }

  function closeCart() {
    isOpen.value = false
  }

  return {
    items,
    isOpen,
    totalCount,
    totalPrice,
    addItem,
    updateQty,
    removeItem,
    clearCart,
    openCart,
    closeCart,
  }
}
