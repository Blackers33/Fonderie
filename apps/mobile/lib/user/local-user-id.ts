import * as Crypto from 'expo-crypto'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

const LOCAL_USER_ID_KEY = 'local_user_id'

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return localStorage.getItem(key)
  }
  return SecureStore.getItemAsync(key)
}

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    localStorage.setItem(key, value)
    return
  }
  await SecureStore.setItemAsync(key, value)
}

export function getLocalUserId(): Promise<string | null> {
  return getItem(LOCAL_USER_ID_KEY)
}

export async function createLocalUserId(): Promise<string> {
  const newId = Crypto.randomUUID()
  await setItem(LOCAL_USER_ID_KEY, newId)
  return newId
}
