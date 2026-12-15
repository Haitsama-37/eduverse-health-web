import type { TrainingEvent } from '#shared/types/eduverse'

export interface RegistrationModalTarget {
  eventId?: string
  eventTitle: string
  programSlug?: string
  category?: string
  dateLabel?: string
  price?: number
  eventObj?: TrainingEvent
  defaultNotes?: string
  participantsCount?: number
  fromCart?: boolean
}

export function useRegistrationModal() {
  const isOpen = useState<boolean>('registration-modal-open', () => false)
  const target = useState<RegistrationModalTarget | null>('registration-modal-target', () => null)

  function open(payload: RegistrationModalTarget) {
    target.value = payload
    isOpen.value = true
  }

  function close() {
    isOpen.value = false
  }

  return {
    isOpen,
    target,
    open,
    close,
  }
}
