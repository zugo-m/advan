import ProfileSummaryCard from '@/components/dashboard/ProfileSummaryCard';
import CareerRecommendations from '@/components/dashboard/CareerRecommendations';
import SkillGapSection from '@/components/dashboard/SkillGapSection';
import LearningPlan from '@/components/dashboard/LearningPlan';
import InterviewPrep from '@/components/dashboard/InterviewPrep';
import Card from '@/components/ui/Card';
import { useApp } from '@/context/AppContext';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import ErrorBanner from '@/components/ui/ErrorBanner';
const ProgressSummary = dynamic(() => import('@/components/dashboard/ProgressSummary'), { ssr: false });
const TodayPanel = dynamic(() => import('@/components/dashboard/TodayPanel'), { ssr: false });
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
const InsightsCard = dynamic(() => import('@/components/dashboard/InsightsCard'), { ssr: false });

export default function DashboardPage(){
  const { profile, recommendations, loading, error, generate, addToast } = useApp();
  const [tab, setTab] = useState<'overview' | 'careers' | 'skill-gaps' | 'plan' | 'interview'>('overview');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Your Dashboard</h1>
        <div className="flex gap-3">
          <Link href="/onboarding" className="px-4 py-2 border rounded-md">Edit Profile</Link>
          <button onClick={() => profile && generate(profile)} disabled={loading}
                  className="px-4 py-2 bg-primary text-white rounded-md disabled:opacity-60">
            {loading ? 'Generating...' : 'Regenerate Plan'}
          </button>
        </div>
      </div>
      {error && (
        <ErrorBanner
          message={error}
          onRetry={async ()=>{ if (profile) { try { await generate(profile); } catch (e:any){ addToast({ type:'error', message: e?.message || 'Retry failed' }); } }}}
          className="mb-2"
        />
      )}
      {!profile && (
        <Card>
          <p className="text-slate-700">No profile found. Please <Link className="text-primary underline" href="/onboarding">complete onboarding</Link>.</p>
        </Card>
      )}

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'careers', label: 'Careers' },
            { id: 'skill-gaps', label: 'Skill Gaps' },
            { id: 'plan', label: 'Learning Plan' },
            { id: 'interview', label: 'Interview Prep' }
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`px-4 py-2 -mb-px border-b-2 ${tab===t.id ? 'border-primary text-primary font-medium' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Panels with animations */}
      <AnimatePresence mode="wait">
        {tab === 'overview' && (
          <motion.div key="overview" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18, ease: 'easeOut' }}>
            {/* Separated Summary Section (full width) */}
            <div className="mb-4">
              {loading ? (
                <div className="space-y-2">
                  <div className="h-6 w-56 bg-slate-200 animate-pulse rounded" />
                  <div className="h-24 w-full bg-slate-200 animate-pulse rounded" />
                </div>
              ) : (
                <ProfileSummaryCard summary={recommendations?.profileSummary} />
              )}
            </div>

            {/* Main Grid: Progress & Insights (bigger) + Today (smaller side panel) */}
            <div className="grid md:grid-cols-3 gap-6 items-start">
              <div className="md:col-span-2 space-y-4">
                {loading ? (
                  <div className="space-y-3">
                    <div className="h-36 w-full bg-slate-200 animate-pulse rounded" />
                    <div className="h-36 w-full bg-slate-200 animate-pulse rounded" />
                  </div>
                ) : (
                  <>
                    <ProgressSummary />
                    <InsightsCard />
                  </>
                )}
              </div>
              <div className="md:col-span-1">
                <div className="text-sm">
                  {loading ? (
                    <div className="h-64 w-full bg-slate-200 animate-pulse rounded" />
                  ) : (
                    <TodayPanel />
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
        {tab === 'careers' && (
          <motion.section key="careers" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18, ease: 'easeOut' }}>
            <h2 className="text-xl font-semibold mb-3">Career Recommendations</h2>
            <CareerRecommendations careers={recommendations?.careers} />
          </motion.section>
        )}
        {tab === 'skill-gaps' && (
          <motion.section key="skill-gaps" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18, ease: 'easeOut' }}>
            <h2 className="text-xl font-semibold mb-3">Skill Gaps</h2>
            <SkillGapSection careers={recommendations?.careers} />
          </motion.section>
        )}
        {tab === 'plan' && (
          <motion.section key="plan" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18, ease: 'easeOut' }}>
            <LearningPlan plan={recommendations?.learningPlan} />
          </motion.section>
        )}
        {tab === 'interview' && (
          <motion.section key="interview" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18, ease: 'easeOut' }}>
            <h2 className="text-xl font-semibold mb-3">Interview Preparation</h2>
            <InterviewPrep prep={recommendations?.interviewPrep} />
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
