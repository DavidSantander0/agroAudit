import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { User } from 'firebase/auth'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '../services/firebase'
import type { UserProfile, UserRole } from '../types/agroaudit'

type AuthContextValue = {
  user: User | null
  role: UserRole | null
  userName: string | null
  isAdmin: boolean
  roleError: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function mapAuthError(errorCode: string) {
  switch (errorCode) {
    case 'auth/too-many-requests':
      return 'Demasiados intentos fallidos. Intenta nuevamente en unos minutos.'
    case 'auth/network-request-failed':
      return 'No se pudo conectar con Firebase. Verifica tu conexión a internet.'
    case 'auth/invalid-credential':
    default:
      return 'Credenciales inválidas. Verifica el correo y la contraseña.'
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [role, setRole] = useState<UserRole | null>(null)
  const [userName, setUserName] = useState<string | null>(null)
  const [roleError, setRoleError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser)
      setRole(null)
      setUserName(null)
      setRoleError(null)
      if (!currentUser) {
        setLoading(false)
        return
      }
      try {
        const snapshot = await getDoc(doc(db, 'usuarios', currentUser.uid))
        const profile = snapshot.exists() ? snapshot.data() as Partial<UserProfile> : null
        if (profile && (profile.rol === 'admin' || profile.rol === 'dueno')) {
          setRole(profile.rol)
          setUserName(typeof profile.nombre === 'string' && profile.nombre.trim() ? profile.nombre : currentUser.email ?? null)
        } else {
          setRole(null)
          setUserName(null)
          setRoleError('Tu cuenta no tiene un rol asignado en el sistema. Contacta al administrador.')
          await signOut(auth)
        }
      } finally {
        setLoading(false)
      }
    })
    return unsubscribe
  }, [])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    role,
    userName,
    isAdmin: role === 'admin',
    roleError,
    loading,
    login: async (email, password) => {
      try {
        await signInWithEmailAndPassword(auth, email, password)
      } catch (error) {
        const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : 'auth/invalid-credential'
        throw new Error(mapAuthError(code))
      }
    },
    logout: async () => {
      await signOut(auth)
    },
  }), [loading, role, roleError, user, userName])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider')
  }
  return context
}