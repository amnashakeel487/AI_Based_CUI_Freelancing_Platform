/**
 * Freelancer Public Profile — /client/freelancers/:freelancerId
 *
 * Shows a read-only view of an approved freelancer's public profile.
 * Reuses the same GET /api/v1/client/freelancers endpoint, filtered to
 * find the single freelancer by id from the page list — or falls back to
 * calling /client/freelancers?page_size=50 and finding the right entry.
 *
 * We deliberately do NOT reuse the freelancer-only GET /freelancer/profile
 * endpoint because that endpoint (a) requires the caller to be a freelancer
 * and (b) only returns the caller's own data.
 *
 * Fields shown here are the same public fields returned by the discovery API:
 * name, headline, bio, avatar, city, experience, skills, avg_rating,
 * availability, budget_pref, work_mode — all from approved profiles only.
 * No email, phone, or private account information is ever fetched.
 */
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, Briefcase, Clock, MapPin, MessageSquare, Sparkles, Star,
} from 'lucide-react'
import {
  Badge, Button, Card, EmptyState, ErrorState, LoadingState, cn, useToast,
} from '../../components/ui'
import { searchFreelancers } from '../../services/freelancerDiscoveryService'
import { createDirectConversation } from '../../services/messagesService'
import { useAuth } from '../../context/AuthContext'

function Stars({ rating }) {
  const r = Math.round(rating * 2) / 2
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} className={cn('h-4 w-4', i <= r ? 'fill-amber-400 text-amber-400' : 'text-slate-300')} />
      ))}
      <span className="ml-1 text-sm font-semibold text-muted">
        {rating > 0 ? rating.toFixed(1) : 'No rating yet'}
      </span>
    </span>
  )
}

function InfoBadge({ icon: Icon, text }) {
  if (!text) return null
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-page px-3 py-1.5 text-sm text-navy">
      <Icon className="h-4 w-4 text-brand" />{text}
    </span>
  )
}

export default function FreelancerPublicProfile() {
  const { freelancerId } = useParams()
  const navigate = useNavigate()
  const toast    = useToast()
  const { user } = useAuth()

  const [profile,   setProfile]   = useState(null)
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState(null)
  const [messaging, setMessaging] = useState(false)   // loading state for Message button

  useEffect(() => {
    if (!freelancerId) return
    setLoading(true)
    // Fetch a large page and find this freelancer — avoids needing a separate
    // "get by id" endpoint while keeping the approach simple.
    searchFreelancers({ page_size: 50 })
      .then(res => {
        const found = (res.items ?? []).find(f => f.id === freelancerId)
        if (!found) throw new Error('Freelancer not found or not publicly visible.')
        setProfile(found)
      })
      .catch(e => setError(e?.message ?? 'Could not load profile.'))
      .finally(() => setLoading(false))
  }, [freelancerId])

  const handleMessage = async () => {
    if (!freelancerId || messaging) return
    setMessaging(true)
    try {
      const conv = await createDirectConversation(freelancerId)
      // Clients use /client/messages; freelancers use /freelancer/messages
      const base = user?.role === 'freelancer' ? '/freelancer' : '/client'
      navigate(`${base}/messages?conv=${conv.id}`)
    } catch (e) {
      toast(e?.message ?? 'Could not start conversation.', 'error')
    } finally {
      setMessaging(false)
    }
  }

  if (loading) return <LoadingState label="Loading profile…" />
  if (error)   return (
    <ErrorState title="Profile unavailable" text={error}
      onRetry={() => window.location.reload()} />
  )
  if (!profile) return (
    <EmptyState title="Freelancer not found"
      text="This profile is not publicly available."
      action={<Button to="/client/freelancers" variant="outline">Back to Find Freelancers</Button>} />
  )

  const initials = profile.full_name.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase()

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-rise">
      {/* Back */}
      <Link to="/client/freelancers"
        className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to Find Freelancers
      </Link>

      {/* Identity card */}
      <Card className="overflow-hidden">
        <div className="bg-navy p-6 text-white">
          <div className="flex items-center gap-4">
            {profile.avatar_url
              ? <img src={profile.avatar_url} alt={profile.full_name}
                  className="h-20 w-20 rounded-full object-cover ring-2 ring-white/30" />
              : <span className="flex h-20 w-20 items-center justify-center rounded-full bg-brand text-2xl font-bold text-white">
                  {initials}
                </span>
            }
            <div>
              <h1 className="text-2xl font-extrabold">{profile.full_name}</h1>
              {profile.headline && <p className="mt-1 text-slate-300">{profile.headline}</p>}
              {profile.city && (
                <p className="mt-1 flex items-center gap-1 text-sm text-slate-400">
                  <MapPin className="h-3.5 w-3.5" />{profile.city}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="p-6">
          <Stars rating={profile.avg_rating} />

          {/* Info badges */}
          <div className="mt-4 flex flex-wrap gap-2">
            <InfoBadge icon={Briefcase} text={profile.experience_level} />
            <InfoBadge icon={Clock}     text={profile.availability} />
            <InfoBadge icon={Sparkles}  text={profile.budget_pref} />
          </div>

          {/* Bio */}
          {profile.bio && (
            <div className="mt-5">
              <h2 className="mb-2 font-bold text-navy">About</h2>
              <p className="text-sm leading-relaxed text-muted">{profile.bio}</p>
            </div>
          )}

          {/* Skills */}
          {profile.skills?.length > 0 && (
            <div className="mt-5">
              <h2 className="mb-2 font-bold text-navy">Skills</h2>
              <div className="flex flex-wrap gap-2">
                {profile.skills.map(s => (
                  <span key={s.name}
                    className="rounded-md bg-brand-pale px-2.5 py-1 text-sm font-medium text-brand">
                    {s.name}
                    <span className="ml-1 text-xs text-blue-400">· {s.level}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Action CTAs */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="flex items-center justify-between gap-4 p-5">
          <div>
            <p className="font-bold text-navy">Send a message</p>
            <p className="text-sm text-muted">Start a direct conversation.</p>
          </div>
          <Button
            size="sm"
            onClick={handleMessage}
            loading={messaging}
            disabled={!freelancerId || messaging}
          >
            <MessageSquare className="h-4 w-4" /> Message
          </Button>
        </Card>

        <Card className="flex items-center justify-between gap-4 p-5">
          <div>
            <p className="font-bold text-navy">Want to hire {profile.full_name.split(' ')[0]}?</p>
            <p className="text-sm text-muted">Post a project and they can apply.</p>
          </div>
          <Button to="/client/projects/post" size="sm" variant="outline">Post a Project</Button>
        </Card>
      </div>
    </div>
  )
}
