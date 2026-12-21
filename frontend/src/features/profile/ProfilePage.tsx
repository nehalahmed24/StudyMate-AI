import { useState } from 'react'
import { Bell, Camera, Check, LockKeyhole, Moon, ShieldCheck, User } from 'lucide-react'
import { Badge, Button, Card, Input, PageHeader } from '../../components/ui'
import { useUser } from './useUser'
import type { UserProfile } from './user-context'

function ProfileEditor({ profile, updateProfile, authError }: {
 profile: UserProfile
 updateProfile: (updates: Partial<UserProfile>) => Promise<boolean>
 authError: string | null
}) {
 const [saved,setSaved]=useState(false)
 const [form,setForm]=useState({name: profile.name, email: profile.email, learningGoal: profile.learningGoal})
 const [saving,setSaving]=useState(false)
 const initials = form.name.split(/\s+/).map(part=>part[0]).join('').slice(0,2).toUpperCase() || 'ST'
 const saveProfile = async () => {
   setSaving(true)
   const success = await updateProfile({name: form.name.trim() || 'Student', email: form.email.trim(), learningGoal: form.learningGoal.trim()})
   setSaved(success)
   setSaving(false)
 }
 return <Card className="p-6"><h2 className="font-semibold">Profile information</h2><p className="mt-1 text-xs text-slate-500">This information helps personalize your StudyMate experience.</p><div className="mt-6 flex items-center gap-5"><div className="relative grid size-20 place-items-center rounded-full bg-gradient-to-br from-electric to-cyan text-xl font-bold">{initials}<button aria-label="Change avatar" className="absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full border-4 border-navy-900 bg-slate-700"><Camera size={14}/></button></div><div><p className="font-semibold">Profile photo</p><p className="mt-1 text-xs text-slate-500">PNG or JPG · max 2MB</p></div></div><div className="mt-7 grid gap-5 sm:grid-cols-2"><label className="text-xs font-medium text-slate-400">Full name<Input className="mt-2" value={form.name} onChange={e=>{setForm({...form,name:e.target.value});setSaved(false)}}/></label><label className="text-xs font-medium text-slate-400">Email address<Input className="mt-2" value={form.email} onChange={e=>{setForm({...form,email:e.target.value});setSaved(false)}} type="email"/></label><label className="text-xs font-medium text-slate-400 sm:col-span-2">Learning goal<Input className="mt-2" value={form.learningGoal} onChange={e=>{setForm({...form,learningGoal:e.target.value});setSaved(false)}}/></label></div>{authError && <p role="alert" className="mt-4 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">{authError}</p>}<div className="mt-6 flex justify-end"><Button onClick={saveProfile} disabled={saving}>{saving?'Saving...':saved?<><Check size={16}/> Changes saved</>: 'Save changes'}</Button></div></Card>
}

export function ProfilePage(){
 const { profile, updateProfile, authError } = useUser()
 return <div className="animate-rise"><PageHeader eyebrow="Account" title="Settings & profile" description="Manage your personal details, learning preferences, and account security." />
 <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
  <div className="space-y-6">
   <ProfileEditor key={`${profile.name}-${profile.email}-${profile.learningGoal}`} profile={profile} updateProfile={updateProfile} authError={authError} />
   <Card className="p-6"><h2 className="font-semibold">Preferences</h2><div className="mt-5 divide-y divide-slate-800/70">{[{icon:Bell,t:'Study reminders',d:'Receive a gentle reminder to keep your streak.',on:true},{icon:Moon,t:'Dark theme',d:'Use the StudyMate dark interface.',on:true},{icon:ShieldCheck,t:'Learning insights',d:'Show progress insights on your dashboard.',on:true}].map(({icon:Icon,t,d,on})=><div key={t} className="flex items-center gap-4 py-4"><div className="grid size-10 place-items-center rounded-xl bg-slate-800 text-slate-400"><Icon size={18}/></div><div className="flex-1"><p className="text-sm font-medium">{t}</p><p className="mt-1 text-xs text-slate-500">{d}</p></div><button className={`relative h-6 w-11 rounded-full transition ${on?'bg-electric':'bg-slate-700'}`}><span className={`absolute top-1 size-4 rounded-full bg-white transition ${on?'left-6':'left-1'}`}/></button></div>)}</div></Card>
  </div>
  <div className="space-y-6"><Card className="p-6"><div className="grid size-12 place-items-center rounded-xl bg-cyan/10 text-cyan"><User/></div><h2 className="mt-5 font-semibold">Student plan</h2><p className="mt-2 text-sm leading-6 text-slate-500">Your workspace is active and ready for focused study.</p><div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-5"><span className="text-sm text-slate-400">Current plan</span><Badge tone="cyan">Free</Badge></div></Card><Card className="p-6"><div className="grid size-12 place-items-center rounded-xl bg-electric/10 text-blue-300"><LockKeyhole/></div><h2 className="mt-5 font-semibold">Security</h2><p className="mt-2 text-sm leading-6 text-slate-500">Keep your account protected with a strong, unique password.</p><Button variant="secondary" className="mt-5 w-full">Change password</Button></Card></div>
 </div>
 </div>
}
