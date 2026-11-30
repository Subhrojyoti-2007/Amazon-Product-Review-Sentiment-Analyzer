import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronRight,
  CircleAlert,
  FileSpreadsheet,
  Heart,
  Layers3,
  LoaderCircle,
  LogOut,
  Menu,
  MessageSquareText,
  Microscope,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Upload,
  UserRound,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent, RefObject } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import FuzzyCritterFooter from '@/components/ui/fuzzy-critter-footer'
import LiquidGlassExpandableSidebar, { type GlassNavGroup } from '@/components/ui/liquid-glass-expandable-sidebar'
import { cn } from '@/lib/utils'

type Section = 'overview' | 'evaluate' | 'analyze' | 'profile'
type Sentiment = 'positive' | 'negative' | 'neutral'
type TestPercent = 20 | 25 | 30 | 35 | 40

interface Evaluation {
  source: string
  review_count: number
  counts: Record<Sentiment, number>
  metrics: Record<string, number>
  report: Record<string, Record<string, number> | number>
  labels: Sentiment[]
  confusion: number[][]
}

interface Prediction {
  sentiment: Sentiment
  confidence: number
  probabilities: Record<Sentiment, number>
}

interface AuthState {
  configured: boolean
  authenticated: boolean
  user: { sub: string; email: string; name: string; picture?: string } | null
}

const sentimentStyles: Record<Sentiment, { label: string; color: string; bg: string }> = {
  positive: { label: 'Positive', color: 'text-emerald-700', bg: 'bg-emerald-500' },
  negative: { label: 'Negative', color: 'text-rose-700', bg: 'bg-rose-500' },
  neutral: { label: 'Neutral', color: 'text-amber-700', bg: 'bg-amber-400' },
}

const percentOptions: TestPercent[] = [20, 25, 30, 35, 40]

const sidebarGroups: GlassNavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { id: 'overview', label: 'Overview', href: '#overview', icon: <Layers3 /> },
      { id: 'evaluate', label: 'Evaluation', href: '#evaluate', icon: <BarChart3 /> },
      { id: 'analyze', label: 'Analyze a review', href: '#analyze', icon: <Microscope /> },
    ],
  },
]

function App() {
  const [auth, setAuth] = useState<AuthState | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authError, setAuthError] = useState('')
  const [section, setSection] = useState<Section>('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [testPercent, setTestPercent] = useState<TestPercent>(25)
  const [evaluationLoading, setEvaluationLoading] = useState(true)
  const [evaluationError, setEvaluationError] = useState('')
  const [review, setReview] = useState('')
  const [prediction, setPrediction] = useState<Prediction | null>(null)
  const [predictionLoading, setPredictionLoading] = useState(false)
  const [predictionError, setPredictionError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const evaluationRequest = useRef(0)

  useEffect(() => {
    if (!sidebarOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSidebarOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [sidebarOpen])

  useEffect(() => {
    const queryError = new URLSearchParams(window.location.search).get('auth_error')
    if (queryError) {
      setAuthError(
        queryError === 'auth0_profile_unavailable'
          ? 'Auth0 did not return a user profile. Check the enabled identity attributes in your Auth0 connection.'
          : queryError === 'auth0_connection_failed'
            ? 'AmazSense could not reach your Auth0 tenant. Check your internet connection and the AUTH0_DOMAIN value in .env, then try again.'
          : 'Auth0 sign-in did not complete. Please try again.',
      )
      window.history.replaceState({}, document.title, window.location.pathname)
    }

    let active = true
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not check your sign-in status.')
        return (await response.json()) as AuthState
      })
      .then((state) => {
        if (active) setAuth(state)
      })
      .catch(() => {
        if (active) {
          setAuth({ configured: false, authenticated: false, user: null })
          setAuthError('Could not connect to AmazSense. Check that the API server is running.')
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  function navigateFromFooter(nextSection: Section) {
    setSection(nextSection)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const loadEvaluation = useCallback(async (file: File | null, percent: TestPercent) => {
    const requestId = ++evaluationRequest.current
    const form = new FormData()
    form.append('test_percent', String(percent))
    if (file) form.append('file', file)

    try {
      const response = await fetch('/api/evaluate', { method: 'POST', body: form })
      const body = (await response.json()) as Evaluation | { detail?: string }
      if (!response.ok) {
        throw new Error('detail' in body && body.detail ? body.detail : 'Could not evaluate this dataset.')
      }
      if (requestId === evaluationRequest.current) setEvaluation(body as Evaluation)
    } catch (error) {
      if (requestId === evaluationRequest.current) {
        setEvaluationError(error instanceof Error ? error.message : 'Could not reach the review API.')
        setEvaluation(null)
      }
    } finally {
      if (requestId === evaluationRequest.current) setEvaluationLoading(false)
    }
  }, [])

  useEffect(() => {
    if (auth?.authenticated) void loadEvaluation(null, 25)
  }, [loadEvaluation, auth?.authenticated])

  async function signOut() {
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
      if (!response.ok) throw new Error('Could not sign out.')
      const result = (await response.json()) as { logout_url?: string | null }
      setAuth((current) => current ? { ...current, authenticated: false, user: null } : current)
      setEvaluation(null)
      setSelectedFile(null)
      setPrediction(null)
      if (result.logout_url) window.location.assign(result.logout_url)
    } catch {
      setAuthError('Could not sign out. Please try again.')
    }
  }

  function chooseFile(file: File | undefined) {
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setEvaluationError('Choose a CSV file with review and sentiment columns.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setEvaluationError('CSV uploads must be 10 MB or smaller.')
      return
    }
    setSelectedFile(file)
    setEvaluationLoading(true)
    setEvaluationError('')
    void loadEvaluation(file, testPercent)
  }

  function updateTestPercent(value: string) {
    const next = Number(value) as TestPercent
    setTestPercent(next)
    setEvaluationLoading(true)
    setEvaluationError('')
    void loadEvaluation(selectedFile, next)
  }

  async function analyzeReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!review.trim()) {
      setPredictionError('Write a few words from a review to get started.')
      return
    }

    const form = new FormData()
    form.append('review', review)
    form.append('test_percent', String(testPercent))
    if (selectedFile) form.append('file', selectedFile)

    setPredictionLoading(true)
    setPredictionError('')
    setPrediction(null)
    try {
      const response = await fetch('/api/predict', { method: 'POST', body: form })
      const body = (await response.json()) as Prediction | { detail?: string }
      if (!response.ok) {
        throw new Error('detail' in body && body.detail ? body.detail : 'Could not analyze this review.')
      }
      setPrediction(body as Prediction)
    } catch (error) {
      setPredictionError(error instanceof Error ? error.message : 'Could not reach the review API.')
    } finally {
      setPredictionLoading(false)
    }
  }

  if (authLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f5f7f5] text-[#68756e]">
        <div className="flex items-center gap-3 text-sm"><LoaderCircle className="size-5 animate-spin" /> Checking your sign-in…</div>
      </main>
    )
  }

  if (!auth || !auth.authenticated || !auth.user) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f5f7f5] px-5 py-12 text-[#17231f]">
        <section className="w-full max-w-md rounded-3xl border border-[#e5ebe6] bg-white p-7 shadow-[0_16px_48px_-32px_rgba(27,52,39,0.45)] sm:p-9">
          <div className="mb-6 flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-[#176b51] text-white">
              <MessageSquareText size={20} />
            </span>
            <div>
              <h1 className="font-bold tracking-tight">AmazSense</h1>
              <p className="text-xs text-[#78847e]">CUSTOMER VOICE, CLEARLY</p>
            </div>
          </div>
          <div className="mb-5 grid size-12 place-items-center rounded-2xl bg-[#eaf4ee] text-[#176b51]">
            <ShieldCheck className="size-6" />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">Sign in to continue</h2>
          <p className="mt-2 text-sm leading-6 text-[#68756e]">
            Use your Auth0 account to access review analysis and model evaluation.
          </p>
          {authError && (
            <p role="alert" className="mt-5 rounded-xl border border-[#f0d9cb] bg-[#fff7f1] px-4 py-3 text-sm text-[#8b4a2b]">
              {authError}
            </p>
          )}
          {auth?.configured ? (
            <>
              <Button className="mt-6 w-full justify-center" onClick={() => window.location.assign('/api/auth/login')}>
                Continue with Auth0 <ArrowRight className="size-4" />
              </Button>
              <p className="mt-5 text-center text-sm text-[#68756e]">
                Don&apos;t have an account?{' '}
                <a className="font-semibold text-[#176b51] underline-offset-4 hover:underline" href="/api/auth/signup">
                  Create an account
                </a>
              </p>
            </>
          ) : (
            <div className="mt-6 rounded-xl bg-[#f5f7f5] p-4 text-sm leading-6 text-[#59675f]">
              Auth0 sign-in is not configured yet. Add the Auth0 domain, client credentials, and session secret from
              <code className="mx-1 rounded bg-white px-1.5 py-0.5 text-xs">.env.example</code>
              to your environment, then restart the API.
            </div>
          )}
          <p className="mt-5 text-xs leading-5 text-[#89948d]">
            AmazSense only requests your basic profile and email from Auth0.
          </p>
        </section>
      </main>
    )
  }

  return (
    <div className="min-h-screen bg-[#f5f7f5] text-[#17231f]">
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="sticky top-0 z-40 border-b border-[#e6ebe7] bg-white/95 backdrop-blur-sm"
      >
        <div className="mx-auto grid w-full max-w-screen-2xl grid-cols-2 items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] 2xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] 2xl:gap-5">
          <a className="col-span-2 row-start-1 flex min-w-0 items-center gap-3 lg:col-span-1 lg:col-start-1" href="#" onClick={() => setSection('overview')}>
            <span className="grid size-10 place-items-center rounded-xl bg-[#176b51] text-white shadow-sm">
              <MessageSquareText size={19} strokeWidth={2.2} />
            </span>
            <span>
              <span className="block text-sm font-bold tracking-tight">AmazSense</span>
              <span className="block text-[11px] text-[#78847e]">CUSTOMER VOICE, CLEARLY</span>
            </span>
          </a>
          <Button
            variant="outline"
            aria-label="Open navigation sidebar"
            aria-controls="workspace-sidebar"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen(true)}
            className="col-span-2 row-start-3 h-11 w-11 justify-self-center rounded-full p-0 lg:col-span-2 lg:col-start-1 lg:row-start-2 2xl:col-span-1 2xl:col-start-2 2xl:row-start-1"
          >
            <Menu aria-hidden="true" className="size-5" />
          </Button>
          <motion.div className="col-span-2 row-start-2 flex min-w-0 flex-wrap items-center justify-end gap-3 whitespace-nowrap lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:flex-nowrap lg:justify-self-end">
            <motion.span
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.24, delay: 0.08 }}
              className="hidden max-w-[min(16rem,34vw)] min-w-0 items-center gap-2 whitespace-nowrap rounded-full bg-[#f1f5f2] px-3 py-2 text-xs text-[#617169] md:flex"
            >
              <span className="size-2 shrink-0 rounded-full bg-emerald-500" />
              <span className="truncate">TF-IDF + logistic regression</span>
            </motion.span>
            <motion.button
              type="button"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.24, delay: 0.14 }}
              onClick={() => {
                setSection('profile')
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
              aria-label={`Open profile for ${auth.user.name}`}
              aria-current={section === 'profile' ? 'page' : undefined}
              title="Profile"
              className="inline-flex max-w-[min(12rem,40vw)] min-w-0 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#dce5df] bg-white px-3 py-2 text-xs text-[#41554a] transition-colors hover:bg-[#f4f7f4]"
            >
              <UserRound aria-hidden="true" className="size-4 shrink-0" />
              <span className="truncate">{auth.user.name}</span>
            </motion.button>
            <motion.div
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.24, delay: 0.2 }}
              className="shrink-0"
            >
              <Button variant="outline" size="sm" onClick={signOut} aria-label="Sign out" className="whitespace-nowrap">
                <LogOut className="size-4" /><span>Sign out</span>
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </motion.header>

      <AnimatePresence>
        {sidebarOpen && (
          <motion.div key="workspace-sidebar-overlay" className="fixed inset-0 z-[100]">
            <motion.button
              type="button"
              aria-label="Close navigation sidebar"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="absolute inset-0 h-full w-full border-0 bg-[#102119]/35 p-0 backdrop-blur-[2px]"
            />
            <motion.aside
              id="workspace-sidebar"
              role="dialog"
              aria-modal="true"
              aria-label="AmazSense navigation"
              initial={{ x: -300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -300, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 280 }}
              className="absolute inset-y-0 left-0 flex items-center p-3 sm:p-5"
            >
              <LiquidGlassExpandableSidebar
                groups={sidebarGroups}
                brand="AmazSense"
                brandDetail="Customer voice, clearly"
                brandIcon={<MessageSquareText />}
                account={{
                  id: 'profile',
                  name: auth.user.name,
                  detail: auth.user.email || 'Signed-in profile',
                  initials: auth.user.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'A',
                  href: '#profile',
                }}
                activeId={section}
                defaultExpanded
                theme="light"
                accent="#176b51"
                glass={{ blur: 16, opacity: 0.18, saturation: 1.25, tint: '#f4faf6', edge: 0.85, distortion: 18 }}
                onNavigate={(item, event) => {
                  event.preventDefault()
                  setSection(item.id as Section)
                  setSidebarOpen(false)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
              />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mx-auto max-w-7xl px-5 pb-12 sm:px-8">
        <section className="pb-7 pt-10 sm:pt-14">
          <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#658073]">
            {section === 'profile' ? <UserRound size={14} /> : <Sparkles size={14} />}
            {section === 'profile' ? 'Your account' : 'Sentiment workspace'}
          </div>
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <h1 className="max-w-3xl text-3xl font-semibold leading-tight tracking-[-0.045em] text-[#14221c] sm:text-5xl">
                {section === 'profile' ? (
                  <>Your <span className="text-[#208261]">profile.</span></>
                ) : (
                  <>Make every review <span className="text-[#208261]">count.</span></>
                )}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-[#68756e] sm:text-base">
                {section === 'profile'
                  ? 'View the account details connected to your AmazSense sign-in.'
                  : 'Explore customer sentiment, measure your model, and get a quick read on any review.'}
              </p>
            </div>
            <Badge variant="outline" className="w-fit gap-2 rounded-full border-[#dce6df] bg-white px-3 py-1.5 text-[#53645b]">
              <span className="size-1.5 rounded-full bg-[#52a77c]" />
              {evaluation?.source ?? 'Connecting to the review API'}
            </Badge>
          </div>
        </section>

        <AnimatePresence mode="wait" initial={false}>
          <motion.main
            id="workspace"
            key={section}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            {section === 'overview' && (
              <Overview
                evaluation={evaluation}
                loading={evaluationLoading}
                error={evaluationError}
                onNavigate={setSection}
              />
            )}
            {section === 'evaluate' && (
              <EvaluationPage
                evaluation={evaluation}
                loading={evaluationLoading}
                error={evaluationError}
                file={selectedFile}
                inputRef={fileInput}
                testPercent={testPercent}
                onChooseFile={chooseFile}
                onTestPercentChange={updateTestPercent}
                onClearFile={() => {
                  setSelectedFile(null)
                  setEvaluationLoading(true)
                  setEvaluationError('')
                  void loadEvaluation(null, testPercent)
                }}
              />
            )}
            {section === 'analyze' && (
              <AnalyzePage
                review={review}
                prediction={prediction}
                loading={predictionLoading}
                error={predictionError}
                onReviewChange={(value) => {
                  setReview(value)
                  setPrediction(null)
                  setPredictionError('')
                }}
                onSubmit={analyzeReview}
              />
            )}
            {section === 'profile' && <ProfilePage user={auth.user} onSignOut={signOut} />}
          </motion.main>
        </AnimatePresence>

        <FuzzyCritterFooter
          wordmark="AmazSense"
          name="AmazSense"
          tagline="Clear signals from customer reviews."
          copyright="© 2026 AmazSense · Experimental sentiment analysis"
          sound={false}
          columns={[
            {
              title: 'Workspace',
              links: [
                { label: 'Overview', href: '#workspace', onClick: () => navigateFromFooter('overview') },
                { label: 'Evaluation', href: '#workspace', onClick: () => navigateFromFooter('evaluate') },
                { label: 'Analyze a review', href: '#workspace', onClick: () => navigateFromFooter('analyze') },
                { label: 'Profile', href: '#workspace', onClick: () => navigateFromFooter('profile') },
              ],
            },
            {
              title: 'Model',
              links: [
                { label: 'TF-IDF text features', href: 'https://scikit-learn.org/stable/modules/feature_extraction.html#text-feature-extraction' },
                { label: 'Logistic regression', href: 'https://scikit-learn.org/stable/modules/linear_model.html#logistic-regression' },
                { label: 'Model evaluation', href: 'https://scikit-learn.org/stable/modules/model_evaluation.html' },
              ],
            },
            {
              title: 'Your data',
              links: [
                { label: 'Upload labeled reviews', href: '#workspace', onClick: () => navigateFromFooter('evaluate') },
                { label: 'Example collection', href: '#workspace', onClick: () => navigateFromFooter('overview') },
              ],
            },
          ]}
          legal={[]}
        />
      </div>
    </div>
  )
}

function ProfilePage({
  user,
  onSignOut,
}: {
  user: NonNullable<AuthState['user']>
  onSignOut: () => void
}) {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.7fr)]">
      <Card>
        <CardHeader>
          <CardTitle>Profile information</CardTitle>
          <CardDescription>Your identity from the account you used to sign in.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center gap-4">
            {user.picture ? (
              <img src={user.picture} alt="" className="size-14 rounded-full object-cover" />
            ) : (
              <span className="grid size-14 place-items-center rounded-full bg-[#eaf4ee] text-[#176b51]">
                <UserRound className="size-6" />
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-[#17231f]">{user.name}</p>
              <p className="truncate text-sm text-[#68756e]">{user.email || 'No email provided'}</p>
            </div>
          </div>
          <dl className="grid gap-4 border-t border-[#edf0ed] pt-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-[#87928b]">Name</dt>
              <dd className="mt-1 text-sm text-[#34463c]">{user.name}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-[#87928b]">Email</dt>
              <dd className="mt-1 break-all text-sm text-[#34463c]">{user.email || 'No email provided'}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Account access</CardTitle>
          <CardDescription>Manage your current AmazSense session.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-6 text-[#68756e]">
            Your sign-in is managed securely through Auth0. Signing out ends this session on AmazSense.
          </p>
          <Button variant="outline" onClick={onSignOut}>
            <LogOut className="size-4" /> Sign out
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

function Overview({
  evaluation,
  loading,
  error,
  onNavigate,
}: {
  evaluation: Evaluation | null
  loading: boolean
  error: string
  onNavigate: (section: Section) => void
}) {
  const total = evaluation?.review_count ?? 0
  const positive = evaluation?.counts.positive ?? 0
  const positiveShare = total ? Math.round((positive / total) * 100) : 0

  return (
    <div className="space-y-5">
      {error && <ErrorBanner message={error} />}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Reviews in dataset" value={loading ? '—' : total.toLocaleString()} detail="Labeled examples" icon={MessageSquareText} />
        <StatCard label="Positive reviews" value={loading ? '—' : positive.toLocaleString()} detail={`${positiveShare}% of all reviews`} icon={Heart} accent="green" />
        <StatCard label="Model accuracy" value={loading ? '—' : formatPercent(evaluation?.metrics.accuracy)} detail="Stratified holdout" icon={Target} />
        <StatCard label="Macro F1" value={loading ? '—' : formatPercent(evaluation?.metrics.f1_macro)} detail="Balanced class score" icon={Star} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
        <Card>
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle>Sentiment mix</CardTitle>
              <CardDescription>How the labeled reviews are distributed.</CardDescription>
            </div>
            <span className="rounded-xl bg-[#f0f5f1] p-2.5 text-[#408366]"><BarChart3 size={18} /></span>
          </CardHeader>
          <CardContent>
            {loading ? (
              <LoadingLine />
            ) : evaluation ? (
              <div className="space-y-5">
                {evaluation.labels.map((sentiment) => {
                  const count = evaluation.counts[sentiment]
                  const share = total ? (count / total) * 100 : 0
                  const style = sentimentStyles[sentiment]
                  return (
                    <div key={sentiment}>
                      <div className="mb-2 flex items-center justify-between text-sm">
                        <span className={cn('font-medium', style.color)}>{style.label}</span>
                        <span className="text-[#69766f]">{count} <span className="text-[#9aa49e]">· {share.toFixed(0)}%</span></span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#edf1ee]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${share}%` }}
                          transition={{ duration: 0.55, ease: 'easeOut' }}
                          className={cn('h-full rounded-full', style.bg)}
                        />
                      </div>
                    </div>
                  )
                })}
                <p className="border-t border-[#edf0ed] pt-4 text-xs leading-5 text-[#87928b]">
                  The bundled examples are synthetic. Treat these proportions as a demo, not a market estimate.
                </p>
              </div>
            ) : (
              <EmptyState message="Dataset insights will appear when the API is available." />
            )}
          </CardContent>
        </Card>

        <Card className="overflow-hidden bg-[#173d30] text-white">
          <CardContent className="relative flex h-full min-h-[260px] flex-col items-start p-6 sm:p-7">
            <div className="absolute -right-10 -top-10 size-44 rounded-full border border-white/10" />
            <div className="absolute -right-1 top-0 size-28 rounded-full border border-white/10" />
            <span className="mb-5 grid size-10 place-items-center rounded-xl bg-white/10 text-[#a6dfbf]"><Sparkles size={19} /></span>
            <h2 className="max-w-xs text-xl font-semibold tracking-tight">A little context goes a long way.</h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-white/70">
              Run a review through the model or bring your own labeled CSV to see how it performs.
            </p>
            <div className="mt-auto flex flex-wrap gap-2 pt-6">
              <Button variant="light" onClick={() => onNavigate('analyze')}>
                Analyze a review <ArrowRight className="size-4" />
              </Button>
              <Button variant="darkOutline" onClick={() => onNavigate('evaluate')}>
                Explore evaluation
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 rounded-xl bg-[#f3f5f3] p-2.5 text-[#738078]"><FileSpreadsheet size={18} /></span>
            <div>
              <p className="font-semibold text-[#25352d]">Want to use your own data?</p>
              <p className="mt-1 text-sm text-[#7b8780]">Upload a labeled CSV and compare the holdout results.</p>
            </div>
          </div>
          <Button variant="outline" onClick={() => onNavigate('evaluate')}>
            Set up evaluation <ChevronRight className="size-4" />
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

function EvaluationPage({
  evaluation,
  loading,
  error,
  file,
  inputRef,
  testPercent,
  onChooseFile,
  onTestPercentChange,
  onClearFile,
}: {
  evaluation: Evaluation | null
  loading: boolean
  error: string
  file: File | null
  inputRef: RefObject<HTMLInputElement | null>
  testPercent: TestPercent
  onChooseFile: (file: File | undefined) => void
  onTestPercentChange: (value: string) => void
  onClearFile: () => void
}) {
  return (
    <div className="space-y-5">
      <section className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#71877b]">Model performance</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#1b2c23]">Evaluation report</h2>
        </div>
        <p className="text-sm text-[#77847c]">Stratified train/test split · Logistic regression</p>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Choose your dataset</CardTitle>
          <CardDescription>Use the included example or upload a CSV with <code>review</code> and <code>sentiment</code> columns.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-[1fr_220px]">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              aria-label="Choose a labeled CSV file"
              onChange={(event) => {
                onChooseFile(event.currentTarget.files?.[0])
                event.currentTarget.value = ''
              }}
            />
            <Button onClick={() => inputRef.current?.click()} disabled={loading}>
              <Upload className="size-4" /> Upload CSV
            </Button>
            {file ? (
              <div className="flex min-w-0 items-center gap-2 text-sm text-[#52655a]">
                <FileSpreadsheet className="size-4 shrink-0 text-[#4c9873]" />
                <span className="truncate">{file.name}</span>
                <button type="button" className="shrink-0 text-xs text-[#738078] underline underline-offset-2" onClick={onClearFile}>Use example</button>
              </div>
            ) : (
              <span className="text-sm text-[#76837b]">Using the bundled example dataset</span>
            )}
          </div>
          <label className="flex flex-col gap-1.5 text-xs font-medium text-[#67756d]">
            Holdout set
            <select
              value={testPercent}
              onChange={(event) => onTestPercentChange(event.currentTarget.value)}
              className="h-10 rounded-lg border border-[#dfe6e1] bg-white px-3 text-sm text-[#26372e] outline-none transition focus:border-[#60a27d] focus:ring-2 focus:ring-[#60a27d]/15"
            >
              {percentOptions.map((percent) => <option value={percent} key={percent}>{percent}% of reviews</option>)}
            </select>
          </label>
        </CardContent>
      </Card>

      {error && <ErrorBanner message={error} />}
      {loading ? <Card><CardContent className="p-6"><LoadingLine label="Training and evaluating the model…" /></CardContent></Card> : evaluation ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Accuracy" value={evaluation.metrics.accuracy} note="Correct predictions" />
            <MetricCard label="Macro precision" value={evaluation.metrics.precision_macro} note="Across all sentiments" />
            <MetricCard label="Macro recall" value={evaluation.metrics.recall_macro} note="Across all sentiments" />
            <MetricCard label="Macro F1" value={evaluation.metrics.f1_macro} note="Balanced summary score" />
          </div>
          <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
            <Card>
              <CardHeader>
                <CardTitle>Per-sentiment results</CardTitle>
                <CardDescription>Precision, recall, and F1 on held-out reviews.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[400px] text-left text-sm">
                    <thead className="border-b border-[#edf0ed] text-[11px] uppercase tracking-wide text-[#859189]">
                      <tr><th className="pb-3 font-medium">Sentiment</th><th className="pb-3 font-medium">Precision</th><th className="pb-3 font-medium">Recall</th><th className="pb-3 font-medium">F1 score</th></tr>
                    </thead>
                    <tbody>
                      {evaluation.labels.map((label) => {
                        const row = evaluation.report[label]
                        return (
                          <tr key={label} className="border-b border-[#f0f2f0] last:border-0">
                            <th className={cn('py-3.5 font-medium', sentimentStyles[label].color)}>{sentimentStyles[label].label}</th>
                            <td className="py-3.5 text-[#5d6a62]">{formatPercent(typeof row === 'object' ? row.precision : undefined)}</td>
                            <td className="py-3.5 text-[#5d6a62]">{formatPercent(typeof row === 'object' ? row.recall : undefined)}</td>
                            <td className="py-3.5 font-medium text-[#26372e]">{formatPercent(typeof row === 'object' ? row['f1-score'] : undefined)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Confusion matrix</CardTitle>
                <CardDescription>Rows are actual labels; columns are model predictions.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[390px] border-separate border-spacing-1.5 text-center text-sm">
                    <thead>
                      <tr><th className="text-left text-[11px] font-medium text-[#87928b]">Actual ↓</th>{evaluation.labels.map((label) => <th key={label} className={cn('pb-2 text-xs font-medium', sentimentStyles[label].color)}>{sentimentStyles[label].label}</th>)}</tr>
                    </thead>
                    <tbody>
                      {evaluation.confusion.map((row, rowIndex) => (
                        <tr key={evaluation.labels[rowIndex]}>
                          <th className={cn('pr-2 text-left text-xs font-medium', sentimentStyles[evaluation.labels[rowIndex]].color)}>{sentimentStyles[evaluation.labels[rowIndex]].label}</th>
                          {row.map((count, columnIndex) => (
                            <td key={`${rowIndex}-${columnIndex}`} className={cn('h-12 rounded-lg font-semibold', rowIndex === columnIndex ? 'bg-[#e7f2eb] text-[#246b4d]' : 'bg-[#f3f5f3] text-[#57635b]')}>
                              {count}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-xs leading-5 text-[#8a958e]">A stronger diagonal indicates more correct predictions. Results vary with the dataset and split.</p>
              </CardContent>
            </Card>
          </div>
        </>
      ) : (
        <Card><CardContent className="p-6"><EmptyState message="Evaluation results will appear here after a valid dataset is loaded." /></CardContent></Card>
      )}
    </div>
  )
}

function AnalyzePage({
  review,
  prediction,
  loading,
  error,
  onReviewChange,
  onSubmit,
}: {
  review: string
  prediction: Prediction | null
  loading: boolean
  error: string
  onReviewChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}) {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1.05fr_0.95fr]">
      <Card>
        <CardHeader>
          <div className="mb-1 flex size-10 items-center justify-center rounded-xl bg-[#eaf4ee] text-[#32825f]"><Microscope size={19} /></div>
          <CardTitle>Analyze a review</CardTitle>
          <CardDescription>Enter a review to estimate its sentiment using the current dataset.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <label htmlFor="review-text" className="text-xs font-semibold uppercase tracking-wide text-[#7c8981]">Review text</label>
            <textarea
              id="review-text"
              value={review}
              onChange={(event) => onReviewChange(event.currentTarget.value)}
              maxLength={5000}
              placeholder="The sound quality is clear and the battery lasts all day..."
              className="mt-2 min-h-44 w-full resize-y rounded-xl border border-[#dfe6e1] bg-[#fcfdfc] p-4 text-sm leading-6 text-[#26372e] outline-none transition placeholder:text-[#a1aaa4] focus:border-[#65a681] focus:ring-4 focus:ring-[#65a681]/10"
            />
            <div className="flex items-center justify-between text-xs text-[#98a29c]">
              <span>Up to 5,000 characters</span>
              <span>{review.length}/5000</span>
            </div>
            {error && <ErrorBanner message={error} />}
            <Button type="submit" className="w-full justify-center" disabled={loading}>
              {loading ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {loading ? 'Analyzing review…' : 'Get sentiment'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="min-h-[350px]">
        <CardHeader>
          <CardTitle>Prediction</CardTitle>
          <CardDescription>Sentiment and class probabilities from the fitted model.</CardDescription>
        </CardHeader>
        <CardContent>
          {prediction ? (
            <div className="space-y-6">
              <div className="rounded-2xl bg-[#f2f7f3] p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[#6d7a72]">Estimated sentiment</span>
                  <Badge variant="outline" className="gap-1.5 rounded-full border-[#d8e6dc] bg-white text-[#52685b]"><Check className="size-3.5" /> Model result</Badge>
                </div>
                <div className={cn('mt-3 text-3xl font-semibold capitalize tracking-tight', sentimentStyles[prediction.sentiment].color)}>
                  {prediction.sentiment}
                </div>
                <p className="mt-1 text-sm text-[#77847c]">Top class score: {formatPercent(prediction.confidence)}</p>
              </div>
              <div className="space-y-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#7b8980]">Class probabilities</h3>
                {(['positive', 'neutral', 'negative'] as Sentiment[]).map((sentiment) => {
                  const probability = prediction.probabilities[sentiment] ?? 0
                  const style = sentimentStyles[sentiment]
                  return (
                    <div key={sentiment}>
                      <div className="mb-1.5 flex justify-between text-sm">
                        <span className={cn('font-medium', style.color)}>{style.label}</span>
                        <span className="text-[#647169]">{formatPercent(probability)}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#edf1ee]">
                        <motion.div initial={{ width: 0 }} animate={{ width: `${probability * 100}%` }} transition={{ duration: 0.45 }} className={cn('h-full rounded-full', style.bg)} />
                      </div>
                    </div>
                  )
                })}
              </div>
              <p className="flex gap-2 border-t border-[#edf0ed] pt-4 text-xs leading-5 text-[#8a958e]">
                <CircleAlert className="mt-0.5 size-4 shrink-0" />
                Confidence is not a guarantee of correctness. This simple model can miss context, sarcasm, or nuance.
              </p>
            </div>
          ) : (
            <div className="flex min-h-[245px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#dfe6e1] bg-[#fafcfb] px-6 text-center">
              <span className="mb-3 grid size-12 place-items-center rounded-full bg-[#edf4ef] text-[#6d9d7f]"><MessageSquareText size={20} /></span>
              <p className="text-sm font-medium text-[#506057]">Your result will appear here</p>
              <p className="mt-1 max-w-xs text-xs leading-5 text-[#8b9690]">Enter a review and run the sentiment model to see the estimate.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  accent,
}: {
  label: string
  value: string
  detail: string
  icon: typeof BarChart3
  accent?: 'green'
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#7b8880]">{label}</p>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-[#24352c]">{value}</p>
          </div>
          <span className={cn('rounded-xl p-2.5', accent === 'green' ? 'bg-[#eaf4ee] text-[#31805e]' : 'bg-[#f2f5f2] text-[#718078]')}>
            <Icon className="size-[18px]" />
          </span>
        </div>
        <p className="mt-2 text-xs text-[#97a19b]">{detail}</p>
      </CardContent>
    </Card>
  )
}

function MetricCard({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-xs font-medium text-[#7b8880]">{label}</p>
        <p className="mt-3 text-2xl font-semibold tracking-tight text-[#24352c]">{formatPercent(value)}</p>
        <p className="mt-2 text-xs text-[#97a19b]">{note}</p>
      </CardContent>
    </Card>
  )
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      <CircleAlert className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  )
}

function LoadingLine({ label = 'Loading dataset insights…' }: { label?: string }) {
  return <div className="flex items-center gap-2 py-5 text-sm text-[#718078]"><LoaderCircle className="size-4 animate-spin text-[#4f9672]" />{label}</div>
}

function EmptyState({ message }: { message: string }) {
  return <p className="rounded-xl bg-[#f7f9f7] px-4 py-5 text-sm leading-6 text-[#7e8982]">{message}</p>
}

function formatPercent(value: number | undefined) {
  return typeof value === 'number' && Number.isFinite(value) ? `${(value * 100).toFixed(1)}%` : '—'
}

export default App
