import { useState, useCallback, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Briefcase, Camera, CheckCircle2, Edit3, Eye,
  Github, Globe, Linkedin, Mail, MapPin, Pencil,
  Phone, Plus, Star, Trash2, User, Wrench, X,
} from 'lucide-react'
import {
  Avatar, Badge, Button, Card, ErrorState, Input,
  LoadingState, Progress, Select, StatusBadge, Tabs,
  Textarea, cn, useToast,
} from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { getProfile, updateProfile } from '../../services/profileService'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'

// ─── module-level profile cache (survives re-renders, cleared on save) ────────
let _cachedProfile = null

function cachedGetProfile() {
  if (_cachedProfile) return Promise.resolve(_cachedProfile)
  return getProfile().then(p => { _cachedProfile = p; return p })
}

function invalidateProfileCache() {
  _cachedProfile = null
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function SectionHeader({ title, onEdit, editLabel = 'Edit' }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h3 className="text-base font-bold text-navy">{title}</h3>
      {onEdit && (
        <button
          onClick={onEdit}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand hover:bg-brand-pale transition-colors"
        >
          <Edit3 className="h-3.5 w-3.5" />{editLabel}
        </button>
      )}
    </div>
  )
}

function InfoRow({ icon: Icon, label, value }) {
  if (!value) return null
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-pale text-brand">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div>
        <p className="text-xs text-muted">{label}</p>
        <p className="text-sm font-semibold text-navy">{value}</p>
      </div>
    </div>
  )
}

function PortfolioCard({ item }) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-line bg-white shadow-card transition-shadow hover:shadow-md">
      {item.image_url ? (
        <img src={item.image_url} alt={item.title} className="h-32 w-full object-cover" />
      ) : (
        <div className="flex h-32 items-center justify-center bg-brand-pale">
          <Briefcase className="h-8 w-8 text-brand/30" />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="font-bold text-navy">{item.title}</p>
        {item.description && (
          <p className="line-clamp-2 text-xs text-muted">{item.description}</p>
        )}
        {(item.technologies || []).length > 0 && (
          <div className="flex flex-wrap gap-1 mt-auto">
            {item.technologies.slice(0, 3).map(t => (
              <Badge key={t} tone="blue">{t}</Badge>
            ))}
            {item.technologies.length > 3 && (
              <span className="text-xs text-muted self-center">+{item.technologies.length - 3}</span>
            )}
          </div>
        )}
        {item.link && (
          <a
            href={item.link}
            target="_blank"
            rel="noreferrer"
            className="mt-1 text-xs font-semibold text-brand hover:underline"
          >
            View project →
          </a>
        )}
      </div>
    </div>
  )
}

// ─── OVERVIEW TAB ─────────────────────────────────────────────────────────────

function ProfileOverview({ profile, preview, onEditSection }) {
  const skills     = profile.skills    || []
  const portfolio  = profile.portfolio || []
  const experience = profile.experience_items || []

  return (
    <div className="grid gap-6 lg:grid-cols-3">

      {/* ── Sidebar (identity card) ── */}
      <div className="space-y-5 lg:col-span-1">

        {/* Identity card */}
        <Card className="overflow-hidden p-0">
          {/* Navy header strip */}
          <div className="bg-navy px-6 pb-10 pt-6 text-center">
            <div className="relative mx-auto mb-3 h-20 w-20">
              {profile.avatar_url
                ? <img src={profile.avatar_url} alt={profile.full_name} className="h-20 w-20 rounded-full border-2 border-white object-cover" />
                : <Avatar name={profile.full_name || '?'} size="lg" className="border-2 border-white" />
              }
              <span className="absolute bottom-0 right-0 h-5 w-5 rounded-full border-2 border-white bg-ok" title="Available" />
            </div>
            <h2 className="text-lg font-extrabold text-white">{profile.full_name}</h2>
            <p className="text-sm text-slate-300">{profile.headline || 'No headline yet'}</p>
          </div>

          {/* White body */}
          <div className="-mt-4 rounded-xl bg-white px-5 pb-5 pt-5">
            <div className="mb-4 grid grid-cols-3 divide-x divide-line text-center">
              <div>
                <p className="text-xl font-extrabold text-navy">{profile.avg_rating?.toFixed(1) ?? '—'}</p>
                <p className="text-[10px] text-muted uppercase tracking-wide">Rating</p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-navy">
                  {(profile.portfolio || []).length}
                </p>
                <p className="text-[10px] text-muted uppercase tracking-wide">Projects</p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-navy">{profile.profile_completion ?? 0}%</p>
                <p className="text-[10px] text-muted uppercase tracking-wide">Complete</p>
              </div>
            </div>

            {/* Completion bar */}
            <Progress value={profile.profile_completion ?? 0} />

            {/* Quick info */}
            <div className="mt-4 space-y-2.5">
              {profile.city && (
                <div className="flex items-center gap-2 text-sm text-muted">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span>{profile.city}</span>
                </div>
              )}
              {!preview && profile.email && (
                <div className="flex items-center gap-2 text-sm text-muted">
                  <Mail className="h-4 w-4 shrink-0" />
                  <span className="truncate">{profile.email}</span>
                </div>
              )}
              {profile.experience_level && (
                <div className="flex items-center gap-2 text-sm text-muted">
                  <Star className="h-4 w-4 shrink-0" />
                  <span>{profile.experience_level}</span>
                </div>
              )}
            </div>

            {/* Social links */}
            {(profile.github_url || profile.linkedin_url || profile.site_url) && (
              <div className="mt-4 flex justify-center gap-3 border-t border-line pt-4">
                {profile.github_url && (
                  <a href={profile.github_url} target="_blank" rel="noreferrer"
                    className="rounded-lg p-2 text-muted hover:bg-brand-pale hover:text-brand transition-colors"
                    aria-label="GitHub">
                    <Github className="h-5 w-5" />
                  </a>
                )}
                {profile.linkedin_url && (
                  <a href={profile.linkedin_url} target="_blank" rel="noreferrer"
                    className="rounded-lg p-2 text-muted hover:bg-brand-pale hover:text-brand transition-colors"
                    aria-label="LinkedIn">
                    <Linkedin className="h-5 w-5" />
                  </a>
                )}
                {profile.site_url && (
                  <a href={profile.site_url} target="_blank" rel="noreferrer"
                    className="rounded-lg p-2 text-muted hover:bg-brand-pale hover:text-brand transition-colors"
                    aria-label="Website">
                    <Globe className="h-5 w-5" />
                  </a>
                )}
              </div>
            )}

            {!preview && (
              <Button to="/freelancer/profile/edit" variant="outline" size="sm" className="mt-4 w-full">
                <Pencil className="h-3.5 w-3.5" /> Edit Profile
              </Button>
            )}
          </div>
        </Card>

        {/* Academic info */}
        {(profile.program || profile.campus || profile.department) && (
          <Card className="p-5">
            <SectionHeader title="Academic" onEdit={!preview ? () => onEditSection('academic') : null} />
            <div className="space-y-3">
              <InfoRow icon={Briefcase} label="Degree / Program" value={profile.program} />
              <InfoRow icon={User}      label="Department"       value={profile.department} />
              <InfoRow icon={MapPin}    label="Campus"           value={profile.campus} />
              {profile.semester && (
                <InfoRow icon={Star} label="Semester" value={profile.semester} />
              )}
            </div>
          </Card>
        )}
      </div>

      {/* ── Main content ── */}
      <div className="space-y-6 lg:col-span-2">

        {/* About */}
        <Card className="p-6">
          <SectionHeader title="About Me" onEdit={!preview ? () => onEditSection('bio') : null} />
          {profile.bio ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{profile.bio}</p>
          ) : (
            <div className="rounded-lg border border-dashed border-line py-6 text-center">
              <p className="text-sm text-muted">No bio added yet.</p>
              {!preview && (
                <Button variant="ghost" size="sm" className="mt-2" onClick={() => onEditSection('bio')}>
                  Add a bio
                </Button>
              )}
            </div>
          )}
        </Card>

        {/* Skills */}
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-navy">Skills</h3>
            {!preview && (
              <Button size="sm" variant="outline" to="/freelancer/skills">
                <Wrench className="h-3.5 w-3.5" /> Manage Skills
              </Button>
            )}
          </div>
          {skills.length === 0 ? (
            <div className="rounded-lg border border-dashed border-line py-6 text-center">
              <Wrench className="mx-auto mb-2 h-6 w-6 text-muted/50" />
              <p className="text-sm text-muted">No skills added yet.</p>
              {!preview && (
                <Button size="sm" variant="ghost" to="/freelancer/skills" className="mt-2">
                  Add skills
                </Button>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {skills.map(s => (
                <span
                  key={s.skill_id ?? s.name}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-brand-pale px-3 py-1 text-sm font-medium text-navy"
                >
                  {s.name}
                  {s.level && (
                    <span className="text-xs text-muted">· {s.level}</span>
                  )}
                </span>
              ))}
            </div>
          )}
        </Card>

        {/* Portfolio */}
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-navy">Portfolio</h3>
            {!preview && (
              <Button size="sm" variant="outline" to="/freelancer/portfolio">
                <Plus className="h-3.5 w-3.5" /> Add Project
              </Button>
            )}
          </div>
          {portfolio.length === 0 ? (
            <div className="rounded-lg border border-dashed border-line py-6 text-center">
              <Briefcase className="mx-auto mb-2 h-6 w-6 text-muted/50" />
              <p className="text-sm text-muted">No portfolio projects yet.</p>
              {!preview && (
                <Button size="sm" variant="ghost" to="/freelancer/portfolio" className="mt-2">
                  Add a project
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {portfolio.map(p => <PortfolioCard key={p.id} item={p} />)}
            </div>
          )}
        </Card>

        {/* Experience */}
        {experience.length > 0 && (
          <Card className="p-6">
            <SectionHeader title="Experience" />
            <div className="space-y-4">
              {experience.map(e => (
                <div key={e.id} className="flex gap-4">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-pale text-brand">
                    <Briefcase className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-semibold text-navy">{e.role}</p>
                    <p className="text-sm text-muted">{e.organization}</p>
                    <p className="text-xs text-muted">{e.period}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}

// ─── EDIT PROFILE ─────────────────────────────────────────────────────────────

export function EditProfile() {
  const nav = useNavigate()
  const toast = useToast()
  const { reloadUser } = useAuth()

  const { data: saved, loading, error, reload } = useAsync(getProfile)

  const [form, setForm]       = useState(null)
  const [err, setErr]         = useState({})
  const [saving, setSaving]   = useState(false)
  const [uploading, setUploading] = useState(false)

  if (saved && !form) {
    setForm({
      full_name:        saved.full_name        || '',
      headline:         saved.headline         || '',
      phone:            saved.phone            || '',
      city:             saved.city             || '',
      program:          saved.program          || '',
      department:       saved.department       || '',
      campus:           saved.campus           || '',
      semester:         saved.semester         || '',
      experience_level: saved.experience_level || '',
      bio:              saved.bio              || '',
      github_url:       saved.github_url       || '',
      linkedin_url:     saved.linkedin_url     || '',
      site_url:         saved.site_url         || '',
    })
  }

  const set = k => e => setForm({ ...form, [k]: e.target.value })

  const handleAvatarUpload = async e => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
      return toast('Only JPEG, PNG, or WebP images.', 'error')
    if (file.size > 5 * 1024 * 1024)
      return toast('Image must be under 5 MB.', 'error')

    setUploading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const ext  = file.name.split('.').pop()
      const path = `${user.id}/avatar.${ext}`
      const { error: upErr } = await supabase.storage
        .from('avatars').upload(path, file, { upsert: true })
      if (upErr) throw upErr
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path)
      await updateProfile({ avatar_url: publicUrl })
      toast('Photo updated.')
      reload()
    } catch (err) {
      toast(err.message || 'Upload failed.', 'error')
    } finally {
      setUploading(false)
    }
  }

  const save = async e => {
    e.preventDefault()
    const x = {}
    if (!form.full_name.trim()) x.full_name = 'Enter your name.'
    if (!form.headline.trim())  x.headline  = 'Add a headline.'
    if (form.bio && form.bio.length < 20)
      x.bio = 'Write at least 20 characters, or leave it empty.'
    for (const k of ['github_url', 'linkedin_url', 'site_url']) {
      if (form[k] && !/^https?:\/\//.test(form[k]))
        x[k] = 'Start with http:// or https://'
    }
    setErr(x)
    if (Object.keys(x).length) return

    setSaving(true)
    try {
      await updateProfile(form)
      invalidateProfileCache()   // force fresh fetch on next profile visit
      await reloadUser()
      toast('Profile saved.')
      nav('/freelancer/profile')
    } catch (err) {
      toast(err.message || 'Failed to save profile.', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingState label="Loading profile…" />
  if (error)   return <ErrorState title="Could not load profile" text={error.message} onRetry={reload} />
  if (!form)   return null

  return (
    <div className="animate-rise">
      {/* Page header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <button
            onClick={() => nav('/freelancer/profile')}
            className="mb-1 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline"
          >
            ← Back to profile
          </button>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">Edit Profile</h1>
          <p className="mt-1 text-sm text-muted">Update your professional information.</p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={() => nav('/freelancer/profile')}>
            Cancel
          </Button>
          <Button type="submit" form="edit-profile-form" loading={saving}>
            Save Changes
          </Button>
        </div>
      </div>

      <form id="edit-profile-form" onSubmit={save} noValidate className="space-y-5">

        {/* Avatar */}
        <Card className="p-6">
          <h3 className="mb-4 text-base font-bold text-navy">Profile Photo</h3>
          <div className="flex items-center gap-5">
            {saved?.avatar_url
              ? <img src={saved.avatar_url} alt="Avatar" className="h-20 w-20 rounded-full object-cover border-2 border-line" />
              : <Avatar name={form.full_name || '?'} size="lg" />
            }
            <div>
              <label className="cursor-pointer">
                <span className={cn(
                  'inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold text-navy hover:bg-brand-pale transition-colors',
                  uploading && 'opacity-60 pointer-events-none'
                )}>
                  <Camera className="h-4 w-4" />
                  {uploading ? 'Uploading…' : 'Change Photo'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={handleAvatarUpload}
                  disabled={uploading}
                />
              </label>
              <p className="mt-1.5 text-xs text-muted">JPEG, PNG, or WebP · max 5 MB</p>
            </div>
          </div>
        </Card>

        {/* Personal */}
        <Card className="p-6">
          <h3 className="mb-4 text-base font-bold text-navy">Personal Information</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Full name" required value={form.full_name} onChange={set('full_name')} error={err.full_name} />
            <Input label="Professional headline" required value={form.headline} onChange={set('headline')} error={err.headline} placeholder="e.g. Full-stack developer · React & Python" />
            <Input label="Phone" value={form.phone} onChange={set('phone')} placeholder="+92 300 0000000" />
            <Input label="City" value={form.city} onChange={set('city')} placeholder="Lahore" />
          </div>
          <div className="mt-4">
            <Textarea
              label="Bio"
              value={form.bio}
              onChange={set('bio')}
              error={err.bio}
              rows={4}
              hint="Shown on your public profile and used for AI matching. Leave blank or write at least 20 characters."
            />
          </div>
        </Card>

        {/* Academic */}
        <Card className="p-6">
          <h3 className="mb-4 text-base font-bold text-navy">Academic Information</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Degree / Program" value={form.program} onChange={set('program')} placeholder="BS Software Engineering" />
            <Input label="Department" value={form.department} onChange={set('department')} placeholder="Computer Science" />
            <Input label="Campus" value={form.campus} onChange={set('campus')} placeholder="Lahore" />
            <Select
              label="Semester"
              value={form.semester}
              onChange={set('semester')}
              placeholder="Select semester"
              options={['1st','2nd','3rd','4th','5th','6th','7th','8th','Graduated']}
            />
            <Select
              label="Experience level"
              value={form.experience_level}
              onChange={set('experience_level')}
              placeholder="Select level"
              options={['Beginner','Intermediate','Advanced']}
            />
          </div>
        </Card>

        {/* Social links */}
        <Card className="p-6">
          <h3 className="mb-4 text-base font-bold text-navy">Social &amp; Portfolio Links</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="relative">
              <Github className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                label="GitHub"
                value={form.github_url}
                onChange={set('github_url')}
                error={err.github_url}
                placeholder="https://github.com/you"
                className="pl-9"
              />
            </div>
            <div className="relative">
              <Linkedin className="pointer-events-none absolute left-3 top-10 h-4 w-4 text-muted" />
              <Input
                label="LinkedIn"
                value={form.linkedin_url}
                onChange={set('linkedin_url')}
                error={err.linkedin_url}
                placeholder="https://linkedin.com/in/you"
                className="pl-9"
              />
            </div>
            <div className="relative">
              <Globe className="pointer-events-none absolute left-3 top-10 h-4 w-4 text-muted" />
              <Input
                label="Portfolio site"
                value={form.site_url}
                onChange={set('site_url')}
                error={err.site_url}
                placeholder="https://yoursite.com"
                className="pl-9"
              />
            </div>
          </div>
        </Card>

        {/* Footer buttons (bottom) */}
        <div className="flex justify-end gap-2 pb-4">
          <Button type="button" variant="outline" onClick={() => nav('/freelancer/profile')}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  )
}

// ─── PROFILE VIEW ─────────────────────────────────────────────────────────────

function ProfileSkeleton() {
  const Bone = ({ className }) => (
    <div className={cn('animate-pulse rounded bg-slate-100', className)} />
  )
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-1">
        <Card className="overflow-hidden p-0">
          <div className="bg-navy px-6 pb-10 pt-6 text-center">
            <Bone className="mx-auto mb-3 h-20 w-20 rounded-full bg-white/20" />
            <Bone className="mx-auto h-5 w-36 bg-white/20" />
            <Bone className="mx-auto mt-2 h-3 w-24 bg-white/20" />
          </div>
          <div className="-mt-4 rounded-xl bg-white px-5 pb-5 pt-5 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {[0,1,2].map(i => <Bone key={i} className="h-10" />)}
            </div>
            <Bone className="h-2 w-full" />
            <Bone className="h-4 w-3/4" />
            <Bone className="h-4 w-1/2" />
          </div>
        </Card>
        <Card className="p-5 space-y-3">
          <Bone className="h-5 w-24" />
          <Bone className="h-4 w-full" />
          <Bone className="h-4 w-5/6" />
          <Bone className="h-4 w-4/6" />
        </Card>
      </div>
      <div className="space-y-6 lg:col-span-2">
        {[0,1,2].map(i => (
          <Card key={i} className="p-6 space-y-3">
            <Bone className="h-5 w-28" />
            <Bone className="h-4 w-full" />
            <Bone className="h-4 w-5/6" />
            <Bone className="h-4 w-4/6" />
          </Card>
        ))}
      </div>
    </div>
  )
}

export function Profile() {
  const [tab, setTab] = useState('overview')
  const { data: profile, loading, error, reload } = useAsync(cachedGetProfile)

  const handleEditSection = useCallback(() => {
    window.location.href = '/freelancer/profile/edit'
  }, [])

  // Show skeleton immediately while loading (looks like content, not a spinner)
  if (loading && !profile) return (
    <div className="animate-rise">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="animate-pulse h-7 w-32 rounded bg-slate-200 mb-2" />
          <div className="animate-pulse h-4 w-64 rounded bg-slate-100" />
        </div>
      </div>
      <ProfileSkeleton />
    </div>
  )

  if (error) return (
    <ErrorState
      title="Could not load profile"
      text={error.message || 'Check that the backend is running.'}
      onRetry={reload}
    />
  )

  if (!profile) return (
    <ErrorState
      title="Profile not found"
      text="Your profile data could not be retrieved."
      onRetry={reload}
    />
  )

  return (
    <div className="animate-rise">
      {/* Page header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">My Profile</h1>
          <p className="mt-1 text-sm text-muted">
            Manage your professional identity and showcase your experience.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="md" to="/freelancer/profile/edit">
            <Pencil className="h-4 w-4" /> Edit Profile
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-1 border-b border-line">
        {[
          { value: 'overview', label: 'Overview' },
          { value: 'public',   label: '👁 Public Preview' },
        ].map(t => (
          <button
            key={t.value}
            role="tab"
            aria-selected={tab === t.value}
            onClick={() => setTab(t.value)}
            className={cn(
              'whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors',
              tab === t.value
                ? 'border-brand text-brand'
                : 'border-transparent text-muted hover:text-navy'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'public' && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-brand/30 bg-brand-pale px-4 py-2.5 text-sm text-brand">
          <Eye className="h-4 w-4 shrink-0" />
          <span>This is how clients see your profile.</span>
        </div>
      )}

      <ProfileOverview
        profile={profile}
        preview={tab === 'public'}
        onEditSection={handleEditSection}
      />
    </div>
  )
}
