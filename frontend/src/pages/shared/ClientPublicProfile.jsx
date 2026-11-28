/**
 * Client Public Profile — /client/profile/:userId  and  /freelancer/client-profile/:userId
 *
 * Read-only view of a client's public profile.
 * Shows only fields returned by GET /api/v1/users/clients/{userId}:
 *   full_name, headline, bio, avatar_url, city — no email, phone, or internals.
 *
 * Both clients and freelancers may view this page.
 * The Message button uses createDirectConversation(userId).
 */
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Briefcase, MapPin, MessageSquare } from 'lucide-react'
import {
  Button, Card, EmptyState, ErrorState, LoadingState, cn, useToast,
} from '../../components/ui'
import { getPublicClientProfile } from '../../services/userDiscoveryService'
import { createDirectConversation } from '../../services/messagesService'
import { useAuth } from '../../context/AuthContext'

function Initials({ name = '?', url }) {
  const init = (name || '?').split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase()
  if (url) return <img src={url} alt={name} className="h-20 w-20 rounded-full object-cover ring-2 ring-white/30" />
  return (
    <span className="flex h-20 w-20 items-center justify-center rounded-full bg-brand text-2xl font-bold text-white">
      {init}
    </span>
  )
}

export default function ClientPublicProfile() {
  const { userId }    = useParams()
  const navigate      = useNavigate()
  const toast         = useToast()
  const { user }      = useAuth()

  const [profile,   setProfile]   = useState(null)
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState(null)
  const [messaging, setMessaging] = useState(false)

  // Determine back-link and messages route based on role
  const isFreelancer = user?.role === 'freelancer'
  const backTo       = isFreelancer ? '/freelancer/find-users' : '/client/find-users'
  const messagesBase = isFreelancer ? '/freelancer' : '/client'

  useEffect(() => {
    if (!userId) return
    setLoading(true)
    setError(null)
    getPublicClientProfile(userId)
      .then(setProfile)
      .catch(e => setError(e?.message ?? 'Could not load profile.'))
      .finally(() => setLoading(false))
  }, [userId])

  const handleMessage = async () => {
    if (!userId || messaging) return
    setMessaging(true)
    try {
      const conv = await createDirectConversation(userId)
      navigate(`${messagesBase}/messages?conv=${conv.id}`)
    } catch (e) {
      toast(e?.message ?? 'Could not start conversation.', 'error')
    } finally {
      setMessaging(false)
    }
  }

  if (loading) return <LoadingState label="Loading profile…" />
  if (error)   return <ErrorState title="Profile unavailable" text={error} onRetry={() => window.location.reload()} />
  if (!profile) return (
    <EmptyState title="Client not found" text="This profile is not publicly available."
      action={<Button to={backTo} variant="outline">Go back</Button>} />
  )

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-rise">
      <Link to={backTo} className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>

      <Card className="overflow-hidden">
        {/* Header */}
        <div className="bg-navy p-6 text-white">
          <div className="flex items-center gap-4">
            <Initials name={profile.full_name} url={profile.avatar_url} />
            <div>
              <h1 className="text-2xl font-extrabold">{profile.full_name}</h1>
              {profile.headline && <p className="mt-1 text-slate-300">{profile.headline}</p>}
              {profile.city && (
                <p className="mt-1 flex items-center gap-1 text-sm text-slate-400">
                  <MapPin className="h-3.5 w-3.5" />{profile.city}
                </p>
              )}
              <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                <Briefcase className="h-3.5 w-3.5" /> Client
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {profile.bio && (
            <div>
              <h2 className="mb-1.5 font-bold text-navy">About</h2>
              <p className="text-sm leading-relaxed text-muted">{profile.bio}</p>
            </div>
          )}

          {/* Message CTA */}
          {userId !== user?.id && (
            <div className="pt-2">
              <Button onClick={handleMessage} loading={messaging} disabled={messaging} className="w-full sm:w-auto">
                <MessageSquare className="h-4 w-4" /> Send a Message
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
