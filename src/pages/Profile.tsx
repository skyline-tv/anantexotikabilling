import { useState, useEffect } from 'react'
import { User, Mail, Phone, Shield, Calendar } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/layout/PageHeader'
import { USER_ROLES } from '@/types'

export function Profile() {
  const { profile, refreshProfile } = useAuth()
  const [fullName, setFullName] = useState(profile?.full_name ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name)
      setPhone(profile.phone ?? '')
    }
  }, [profile])

  if (!profile) return null

  const roleLabel = USER_ROLES.find((r) => r.value === profile.role)?.label ?? profile.role
  const joinedDate = new Date(profile.created_at).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMessage(null)

    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
      })
      .eq('id', profile.id)

    setSaving(false)

    if (error) {
      setMessage({ type: 'error', text: error.message })
      return
    }

    await refreshProfile()
    setMessage({ type: 'success', text: 'Profile updated successfully.' })
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="My Profile"
        description="View and update your account details"
        icon={User}
      />

      <Card>
        <CardHeader className="flex-row items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full gold-gradient font-brand text-2xl font-bold text-[var(--color-foreground)]">
            {profile.full_name.charAt(0).toUpperCase()}
          </div>
          <div>
            <CardTitle>{profile.full_name}</CardTitle>
            <CardDescription>{profile.email}</CardDescription>
            <Badge variant="default" className="mt-2">{roleLabel}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl bg-[var(--color-accent)]/60 px-4 py-3 ring-1 ring-[var(--color-border)]">
              <Mail className="h-4 w-4 text-[var(--color-gold-dark)]" />
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[var(--color-muted-foreground)]">Email</p>
                <p className="text-sm font-medium">{profile.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-[var(--color-accent)]/60 px-4 py-3 ring-1 ring-[var(--color-border)]">
              <Shield className="h-4 w-4 text-[var(--color-gold-dark)]" />
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[var(--color-muted-foreground)]">Role</p>
                <p className="text-sm font-medium capitalize">{profile.role}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-[var(--color-accent)]/60 px-4 py-3 ring-1 ring-[var(--color-border)] sm:col-span-2">
              <Calendar className="h-4 w-4 text-[var(--color-gold-dark)]" />
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[var(--color-muted-foreground)]">Member since</p>
                <p className="text-sm font-medium">{joinedDate}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Edit Profile</CardTitle>
          <CardDescription>Update your name and phone number</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="full_name">Full Name</Label>
              <Input
                id="full_name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted-foreground)]" />
                <Input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91..."
                  className="pl-9"
                />
              </div>
            </div>

            {message && (
              <p className={`text-sm ${message.type === 'success' ? 'text-[var(--color-gold-dark)]' : 'text-[var(--color-destructive)]'}`}>
                {message.text}
              </p>
            )}

            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
