import { useEffect, useState } from 'react'
import { getLocalUserId } from '@/lib/user/local-user-id'

export function useLocalUserId() {
  const [localUserId, setLocalUserId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    getLocalUserId().then(id => {
      setLocalUserId(id)
      setIsLoading(false)
    })
  }, [])

  return { localUserId, isLoading }
}
