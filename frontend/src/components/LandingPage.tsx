import { motion } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileSpreadsheet,
  MessageSquareText,
  Microscope,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import landingEvaluationImg from '@/assets/landing-evaluation.jpg'
import landingHeroImg from '@/assets/landing-hero.jpg'
import landingInsightsImg from '@/assets/landing-insights.jpg'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import FuzzyCritterFooter from '@/components/ui/fuzzy-critter-footer'

export interface LandingAuthState {
  configured: boolean
  authenticated: boolean
  user: { sub: string; email: string; name: string; picture?: string } | null
}

interface LandingPageProps {
  auth: LandingAuthState | null
  authError: string
}

const workflowSteps = [
  {
    step: '01',
    title: 'Clean & vectorize',
    description:
      'Strips HTML markup and URLs, normalizes whitespace, and converts review text into unigram and bigram TF-IDF features.',
    icon: FileSpreadsheet,
  },
  {
    step: '02',
    title: 'Stratified holdout',
    description:
      'Trains a class-balanced logistic-regression baseline and measures accuracy, macro precision, recall, and F1 across 20%–40% splits.',
    icon: BarChart3,
  },
  {
    step: '03',
    title: 'Score new reviews',
    description:
      'Fits on your full labeled collection and classifies any product review into positive, negative, or neutral probabilities.',
    icon: Microscope,
  },
]

export function LandingPage({ auth, authError }: LandingPageProps) {
  const configured = Boolean(auth?.configured)

  return (
    <div className="min-h-screen bg-[#f5f7f5] text-[#17231f]">
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="sticky top-0 z-40 border-b border-[#e6ebe7] bg-white/95 backdrop-blur-sm"
      >
        <div className="mx-auto flex w-full max-w-screen-2xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
          <a href="#top" className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#176b51] text-white shadow-sm">
              <MessageSquareText size={19} strokeWidth={2.2} />
            </span>
            <span>
              <span className="block text-sm font-bold tracking-tight">AmazSense</span>
              <span className="block text-[11px] text-[#78847e]">CUSTOMER VOICE, CLEARLY</span>
            </span>
          </a>

          <nav aria-label="Landing sections" className="hidden items-center gap-6 text-sm font-medium text-[#52655a] md:flex">
            <a href="#features" className="transition-colors hover:text-[#176b51]">Features</a>
            <a href="#workflow" className="transition-colors hover:text-[#176b51]">How it works</a>
            <a href="#access" className="transition-colors hover:text-[#176b51]">Access</a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {configured ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.location.assign('/api/auth/login')}
                >
                  Sign in
                </Button>
                <Button
                  size="sm"
                  onClick={() => window.location.assign('/api/auth/signup')}
                >
                  Get started <ArrowRight className="size-4" />
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => document.getElementById('access')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Setup guide
              </Button>
            )}
          </div>
        </div>
      </motion.header>

      <main id="top" className="mx-auto max-w-7xl px-5 pb-16 sm:px-8">
        <section className="grid items-center gap-10 pb-14 pt-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:pt-16">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          >
            <Badge
              variant="outline"
              className="mb-5 w-fit gap-2 rounded-full border-[#dce6df] bg-white px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#456354]"
            >
              <Sparkles className="size-3.5 text-[#208261]" />
              TF-IDF + Logistic Regression Workspace
            </Badge>

            <h1 className="max-w-2xl text-4xl font-semibold leading-[1.08] tracking-[-0.045em] text-[#14221c] sm:text-5xl lg:text-6xl">
              Make every <span className="text-[#208261]">product review</span> count.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-[#5d6c64] sm:text-lg">
              Explore labeled customer feedback, benchmark model accuracy and macro F1 on a stratified holdout, and score individual product reviews in seconds.
            </p>

            {authError && (
              <p
                role="alert"
                className="mt-5 rounded-xl border border-[#f0d9cb] bg-[#fff7f1] px-4 py-3 text-sm text-[#8b4a2b]"
              >
                {authError}
              </p>
            )}

            {configured ? (
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button className="h-11 px-5" onClick={() => window.location.assign('/api/auth/login')}>
                  Continue with Auth0 <ArrowRight className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  className="h-11 px-5"
                  onClick={() => window.location.assign('/api/auth/signup')}
                >
                  Create an account
                </Button>
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-[#e3eae5] bg-white p-4 text-sm leading-6 text-[#59675f]">
                Auth0 sign-in is not configured yet. Add the Auth0 domain, client credentials, and session secret from
                <code className="mx-1 rounded bg-[#f5f7f5] px-1.5 py-0.5 text-xs">.env.example</code>
                to your environment, then restart the API.
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#718078]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-[#208261]" />
                Auth0 session protected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-[#208261]" />
                Includes bundled 45-review demo set
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-[#208261]" />
                Supports custom UTF-8 CSV uploads
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.08, ease: 'easeOut' }}
            className="relative"
          >
            <div className="overflow-hidden rounded-3xl border border-[#dce6df] bg-white p-3 shadow-[0_28px_64px_-32px_rgba(23,59,44,0.35)]">
              <img
                src={landingHeroImg}
                alt="Illustration of product reviews flowing into a sentiment analytics dashboard"
                className="aspect-[4/3] w-full rounded-2xl object-cover"
              />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.28 }}
              className="mt-3 grid grid-cols-3 gap-2.5 sm:mt-4"
            >
              <div className="rounded-2xl border border-[#e3eae5] bg-white px-3.5 py-2.5 shadow-sm">
                <p className="text-[11px] font-medium text-[#7b8780]">Labels</p>
                <p className="mt-0.5 text-sm font-semibold text-[#17231f]">3 classes</p>
              </div>
              <div className="rounded-2xl border border-[#e3eae5] bg-white px-3.5 py-2.5 shadow-sm">
                <p className="text-[11px] font-medium text-[#7b8780]">Features</p>
                <p className="mt-0.5 text-sm font-semibold text-[#176b51]">1–2 gram TF-IDF</p>
              </div>
              <div className="rounded-2xl border border-[#e3eae5] bg-white px-3.5 py-2.5 shadow-sm">
                <p className="text-[11px] font-medium text-[#7b8780]">Holdout</p>
                <p className="mt-0.5 text-sm font-semibold text-[#17231f]">20%–40% split</p>
              </div>
            </motion.div>
          </motion.div>
        </section>

        <section id="features" className="scroll-mt-24 py-10">
          <div className="mb-8 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#658073]">
              Inside the workspace
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#14221c] sm:text-4xl">
              Visual diagnostics paired with fast single-review scoring
            </h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            >
              <Card className="h-full overflow-hidden border-[#e3eae5] transition-shadow hover:shadow-md">
                <div className="overflow-hidden border-b border-[#edf1ee] bg-[#f5f7f5]">
                  <img
                    src={landingEvaluationImg}
                    alt="Illustration of CSV dataset evaluation, confusion matrix, and precision chart"
                    className="aspect-video w-full object-cover"
                  />
                </div>
                <CardHeader>
                  <CardTitle className="text-xl">Evaluate datasets & confusion matrices</CardTitle>
                  <CardDescription className="text-sm leading-6">
                    Start with the included 45-example collection or upload any UTF-8 CSV (up to 10 MB) with
                    <code className="mx-1 rounded bg-[#f2f6f3] px-1.5 py-0.5 text-xs">review</code> and
                    <code className="mx-1 rounded bg-[#f2f6f3] px-1.5 py-0.5 text-xs">sentiment</code> columns.
                    Inspect accuracy, macro precision, macro recall, macro F1, and per-class results.
                  </CardDescription>
                </CardHeader>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.35, delay: 0.08, ease: 'easeOut' }}
            >
              <Card className="h-full overflow-hidden border-[#e3eae5] transition-shadow hover:shadow-md">
                <div className="overflow-hidden border-b border-[#edf1ee] bg-[#133126]">
                  <img
                    src={landingInsightsImg}
                    alt="Illustration of a customer review analyzed into positive, neutral, and negative confidence bars"
                    className="aspect-video w-full object-cover"
                  />
                </div>
                <CardHeader>
                  <CardTitle className="text-xl">Instant review sentiment breakdown</CardTitle>
                  <CardDescription className="text-sm leading-6">
                    Paste any customer review to test how the fitted logistic-regression model classifies it.
                    View the predicted sentiment alongside calibrated Positive, Negative, and Neutral probability bars.
                  </CardDescription>
                </CardHeader>
              </Card>
            </motion.div>
          </div>
        </section>

        <section id="workflow" className="scroll-mt-24 py-10">
          <div className="mb-8 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#658073]">
              How it works
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#14221c] sm:text-3xl">
              From raw review text to measurable metrics
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {workflowSteps.map(({ step, title, description, icon: Icon }) => (
              <Card key={step} className="border-[#e3eae5]">
                <CardContent className="p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="grid size-10 place-items-center rounded-xl bg-[#eaf4ee] text-[#176b51]">
                      <Icon className="size-5" />
                    </span>
                    <span className="text-xs font-semibold tracking-widest text-[#88958e]">{step}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#17231f]">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#68756e]">{description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section id="access" className="scroll-mt-24 pt-6">
          <Card className="overflow-hidden border-0 bg-[#173d30] text-white shadow-[0_24px_56px_-28px_rgba(16,44,34,0.65)]">
            <CardContent className="relative flex flex-col justify-between gap-6 p-7 sm:p-10 lg:flex-row lg:items-center">
              <div className="absolute -right-12 -top-12 size-56 rounded-full border border-white/10" />
              <div className="relative max-w-xl">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a6dfbf]">
                  Ready to start
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                  Sign in to launch the AmazSense workspace
                </h2>
                <p className="mt-2 text-sm leading-6 text-white/75">
                  AmazSense only requests your basic profile and email from Auth0 to protect your evaluation and prediction sessions.
                </p>
              </div>

              <div className="relative flex flex-wrap gap-3">
                {configured ? (
                  <>
                    <Button variant="light" className="h-11 px-5" onClick={() => window.location.assign('/api/auth/login')}>
                      Continue with Auth0 <ArrowRight className="size-4" />
                    </Button>
                    <Button variant="darkOutline" className="h-11 px-5" onClick={() => window.location.assign('/api/auth/signup')}>
                      Create an account
                    </Button>
                  </>
                ) : (
                  <p className="rounded-xl bg-white/10 px-4 py-3 text-sm text-white/90">
                    Configure Auth0 credentials in <code className="rounded bg-black/20 px-1.5 py-0.5 text-xs">.env</code> to enable sign-in.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </section>
        <div className="mt-12">
          <FuzzyCritterFooter
            wordmark="AmazSense"
            name="AmazSense"
            tagline="Clear signals from customer reviews."
            copyright="© 2026 AmazSense · Experimental sentiment analysis"
            sound={false}
            columns={[
              {
                title: 'Explore',
                links: [
                  { label: 'Features', href: '#features' },
                  { label: 'How it works', href: '#workflow' },
                  { label: 'Access', href: '#access' },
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
                title: 'Account',
                links: configured
                  ? [
                      { label: 'Sign in', href: '/api/auth/login' },
                      { label: 'Create an account', href: '/api/auth/signup' },
                    ]
                  : [{ label: 'Setup guide', href: '#access' }],
              },
            ]}
            legal={[]}
          />
        </div>
      </main>
    </div>
  )
}
