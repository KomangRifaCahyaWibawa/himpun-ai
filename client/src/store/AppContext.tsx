import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { listApprovals } from '../services/approvals'
import { ApiError, getErrorMessage } from '../services/api'
import { listIncomingInvitations } from '../services/invitations'
import {
  AuthFlowError,
  completeProfile as completeProfileRequest,
  getMe,
  signInWithEmail,
  signOut as signOutRequest,
  signUpWithEmail,
  type CompleteProfileInput,
} from '../services/auth'
import { supabase } from '../services/supabase'
import type { AuthUser, Business, MeResponse, Profile } from '../types'

export type AuthStatus =
  | 'loading'
  | 'anonymous'
  | 'incomplete'
  | 'authenticated'
  | 'error'

export interface RegisterInput {
  ownerName: string
  businessName: string
  businessType: string
  email: string
  password: string
}

interface AppContextValue {
  authStatus: AuthStatus
  authError: string | null
  user: AuthUser | null
  profile: Profile | null
  currentBusiness: Business | null
  pendingApprovalCount: number
  pendingInvitationCount: number
  login: (email: string, password: string) => Promise<'authenticated' | 'incomplete'>
  register: (input: RegisterInput) => Promise<void>
  completeProfile: (input: CompleteProfileInput) => Promise<void>
  logout: () => Promise<void>
  retryAuth: () => void
  refreshPendingApprovals: () => Promise<void>
  refreshPendingInvitations: () => Promise<void>
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [authStatus, setAuthStatus] = useState<AuthStatus>('loading')
  const [authError, setAuthError] = useState<string | null>(null)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [pendingApprovalCount, setPendingApprovalCount] = useState(0)
  const [pendingInvitationCount, setPendingInvitationCount] = useState(0)
  const businessIdRef = useRef<string | null>(null)
  const authRequestRef = useRef(0)

  const refreshPendingApprovals = useCallback(async () => {
    const businessId = businessIdRef.current
    if (!businessId) return
    try {
      const approvals = await listApprovals()
      if (businessIdRef.current !== businessId) return
      setPendingApprovalCount(
        approvals.filter(
          (approval) =>
            approval.businessId === businessId &&
            approval.status === 'pending' &&
            approval.groupOrder?.status === 'pending_approval',
        ).length,
      )
    } catch {
      // Badge jumlah persetujuan bersifat pelengkap; pertahankan angka terakhir.
    }
  }, [])

  const refreshPendingInvitations = useCallback(async () => {
    const businessId = businessIdRef.current
    if (!businessId) return
    try {
      const invitations = await listIncomingInvitations()
      if (businessIdRef.current !== businessId) return
      setPendingInvitationCount(
        invitations.filter(
          (invitation) =>
            invitation.status === 'pending' &&
            invitation.groupOrderStatus !== 'finalized',
        ).length,
      )
    } catch {
      // Badge jumlah undangan bersifat pelengkap; pertahankan angka terakhir.
    }
  }, [])

  const applyMe = useCallback(
    (me: MeResponse, fallbackUser: AuthUser) => {
      setUser(me.user ?? fallbackUser)
      if (me.profile) {
        setProfile(me.profile)
        businessIdRef.current = me.profile.businessId
        setAuthStatus('authenticated')
        setAuthError(null)
        void refreshPendingApprovals()
        void refreshPendingInvitations()
      } else {
        setProfile(null)
        businessIdRef.current = null
        setPendingApprovalCount(0)
        setPendingInvitationCount(0)
        setAuthStatus('incomplete')
        setAuthError(null)
      }
    },
    [refreshPendingApprovals, refreshPendingInvitations],
  )

  const hydrate = useCallback(async () => {
    const requestId = ++authRequestRef.current

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()
      if (requestId !== authRequestRef.current) return
      if (sessionError) throw sessionError

      if (!session) {
        businessIdRef.current = null
        setUser(null)
        setProfile(null)
        setPendingApprovalCount(0)
        setPendingInvitationCount(0)
        setAuthStatus('anonymous')
        return
      }

      let me: MeResponse
      try {
        me = await getMe()
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          try {
            await supabase.auth.signOut({ scope: 'local' })
          } catch {
            // Sesi lokal tetap dibersihkan di state aplikasi.
          }
          if (requestId !== authRequestRef.current) return
          businessIdRef.current = null
          setUser(null)
          setProfile(null)
          setPendingApprovalCount(0)
          setPendingInvitationCount(0)
          setAuthStatus('anonymous')
          return
        }
        throw error
      }

      if (requestId !== authRequestRef.current) return
      applyMe(me, {
        id: session.user.id,
        email: session.user.email ?? null,
      })
    } catch (error) {
      if (requestId !== authRequestRef.current) return
      businessIdRef.current = null
      setUser(null)
      setProfile(null)
      setPendingApprovalCount(0)
      setPendingInvitationCount(0)
      setAuthError(getErrorMessage(error, 'Gagal memeriksa sesi Anda.'))
      setAuthStatus('error')
    }
  }, [applyMe])

  useEffect(() => {
    let active = true
    // Beri jeda satu microtask agar setState hasil hidrasi tidak berjalan sinkron di dalam effect.
    void Promise.resolve().then(() => {
      if (active) void hydrate()
    })
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        businessIdRef.current = null
        setUser(null)
        setProfile(null)
        setPendingApprovalCount(0)
        setPendingInvitationCount(0)
        setAuthError(null)
        setAuthStatus((current) =>
          current === 'loading' ? current : 'anonymous',
        )
      }
    })

    return () => {
      active = false
      authRequestRef.current += 1
      subscription.unsubscribe()
    }
  }, [hydrate])

  const login = useCallback(
    async (
      email: string,
      password: string,
    ): Promise<'authenticated' | 'incomplete'> => {
      const { hasSession } = await signInWithEmail(email, password)
      if (!hasSession) {
        throw new AuthFlowError(
          'no_session',
          'Login berhasil, tetapi sesi tidak tersedia. Silakan coba lagi.',
        )
      }
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()
      if (sessionError) throw sessionError
      const fallbackUser: AuthUser = {
        id: session?.user.id ?? '',
        email: session?.user.email ?? null,
      }
      const me = await getMe()
      applyMe(me, fallbackUser)
      return me.profile ? 'authenticated' : 'incomplete'
    },
    [applyMe],
  )

  const completeProfile = useCallback(
    async (input: CompleteProfileInput) => {
      const updated = await completeProfileRequest(input)
      setProfile(updated)
      businessIdRef.current = updated.businessId
      setUser((prev) => prev ?? { id: updated.id, email: updated.email })
      setAuthStatus('authenticated')
      setAuthError(null)
      void refreshPendingApprovals()
      void refreshPendingInvitations()
    },
    [refreshPendingApprovals, refreshPendingInvitations],
  )

  const register = useCallback(
    async (input: RegisterInput) => {
      const { hasSession } = await signUpWithEmail(input.email, input.password)
      if (!hasSession) {
        throw new AuthFlowError(
          'email_confirmation_required',
          'Pendaftaran berhasil. Silakan periksa email Anda untuk konfirmasi akun, lalu masuk.',
        )
      }
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session?.user) {
        throw new AuthFlowError(
          'no_session',
          'Pendaftaran berhasil, tetapi sesi tidak tersedia. Silakan masuk.',
        )
      }
      setUser({
        id: session.user.id,
        email: session.user.email ?? null,
      })
      try {
        const created = await completeProfileRequest({
          ownerName: input.ownerName,
          businessName: input.businessName,
          businessType: input.businessType,
        })
        setProfile(created)
        businessIdRef.current = created.businessId
        setAuthStatus('authenticated')
        setAuthError(null)
        void refreshPendingApprovals()
        void refreshPendingInvitations()
      } catch (error) {
        setProfile(null)
        businessIdRef.current = null
        setPendingApprovalCount(0)
        setPendingInvitationCount(0)
        setAuthStatus('incomplete')
        setAuthError(getErrorMessage(error))
        throw error
      }
    },
    [refreshPendingApprovals, refreshPendingInvitations],
  )

  const logout = useCallback(async () => {
    await signOutRequest()
    businessIdRef.current = null
    setUser(null)
    setProfile(null)
    setPendingApprovalCount(0)
    setPendingInvitationCount(0)
    setAuthError(null)
    setAuthStatus('anonymous')
  }, [])

  const retryAuth = useCallback(() => {
    setAuthStatus('loading')
    setAuthError(null)
    void hydrate()
  }, [hydrate])

  const currentBusiness = profile?.business ?? null

  const value = useMemo<AppContextValue>(
    () => ({
      authStatus,
      authError,
      user,
      profile,
      currentBusiness,
      pendingApprovalCount,
      pendingInvitationCount,
      login,
      register,
      completeProfile,
      logout,
      retryAuth,
      refreshPendingApprovals,
      refreshPendingInvitations,
    }),
    [
      authStatus,
      authError,
      user,
      profile,
      currentBusiness,
      pendingApprovalCount,
      pendingInvitationCount,
      login,
      register,
      completeProfile,
      logout,
      retryAuth,
      refreshPendingApprovals,
      refreshPendingInvitations,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components -- hook co-located with its provider
export function useApp(): AppContextValue {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp harus dipakai di dalam AppProvider')
  }
  return context
}
