import { useCallback, useEffect, useState } from 'react'
import { Plus, Users, Loader2, UserPlus } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { PageHeader } from '@/components/layout/PageHeader'
import { StaffForm, type StaffFormValues } from '@/components/forms/StaffForm'
import { USER_ROLES, type Profile, type UserRole } from '@/types'

export function Staff() {
  const { user } = useAuth()
  const [staff, setStaff] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const loadStaff = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false })
    if (error) console.error(error)
    setStaff((data as Profile[]) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { loadStaff() }, [loadStaff])

  const activeCount = staff.filter((s) => s.is_active).length

  const handleCreateStaff = async (values: StaffFormValues) => {
    setSubmitting(true)
    const { data, error } = await supabase.functions.invoke('create-staff', {
      body: {
        full_name: values.full_name,
        email: values.email,
        password: values.password,
        phone: values.phone || null,
        role: values.role,
      },
    })
    if (error) {
      const deployHint =
        error.message.includes('Failed to send a request') || error.message.includes('404')
          ? '\n\nDeploy it once: run `npx supabase login`, then `npm run deploy:create-staff`.'
          : ''
      alert(`Failed to create staff: ${error.message}.${deployHint}`)
      setSubmitting(false)
      return
    }
    if (data?.error) {
      alert(data.error)
      setSubmitting(false)
      return
    }
    setSubmitting(false)
    setDialogOpen(false)
    loadStaff()
  }

  const handleRoleChange = async (staffId: string, role: UserRole) => {
    if (staffId === user?.id) { alert('You cannot change your own role.'); return }
    const { error } = await supabase.from('profiles').update({ role }).eq('id', staffId)
    if (error) alert(error.message)
    else loadStaff()
  }

  const handleToggleActive = async (member: Profile) => {
    if (member.id === user?.id) { alert('You cannot deactivate your own account.'); return }
    const { error } = await supabase.from('profiles').update({ is_active: !member.is_active }).eq('id', member.id)
    if (error) alert(error.message)
    else loadStaff()
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Staff"
        description="Manage team members, roles and access"
        icon={Users}
        action={
          <Button onClick={() => setDialogOpen(true)} className="gap-2">
            <UserPlus className="h-4 w-4" /> Add Staff
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Total Members', value: staff.length },
          { label: 'Active', value: activeCount },
          { label: 'Inactive', value: staff.length - activeCount },
        ].map((stat) => (
          <div key={stat.label} className="luxury-card p-5 text-center">
            <p className="text-xs uppercase tracking-wider text-[var(--color-muted-foreground)]">{stat.label}</p>
            <p className="mt-1 font-brand text-3xl font-bold gold-gradient-text">{stat.value}</p>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Team Members</CardTitle>
          <CardDescription>{staff.length} member(s) registered</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--color-gold)]" />
            </div>
          ) : staff.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No staff members"
              description="Add your first team member to get started."
              action={
                <Button onClick={() => setDialogOpen(true)} className="gap-2">
                  <Plus className="h-4 w-4" /> Add Staff
                </Button>
              }
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full gold-gradient font-brand text-xs font-bold text-[var(--color-foreground)]">
                          {member.full_name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium">{member.full_name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-[var(--color-muted-foreground)]">{member.email}</TableCell>
                    <TableCell>{member.phone ?? '—'}</TableCell>
                    <TableCell>
                      <Select
                        value={member.role}
                        onValueChange={(v) => handleRoleChange(member.id, v as UserRole)}
                        disabled={member.id === user?.id}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {USER_ROLES.map((r) => (
                            <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Badge variant={member.is_active ? 'default' : 'destructive'}>
                        {member.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={member.id === user?.id}
                        onClick={() => handleToggleActive(member)}
                      >
                        {member.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Staff Member</DialogTitle>
          </DialogHeader>
          <StaffForm onSubmit={handleCreateStaff} onCancel={() => setDialogOpen(false)} submitting={submitting} />
        </DialogContent>
      </Dialog>
    </div>
  )
}
