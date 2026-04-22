/**
 * FFC PMS — Supabase Demo User Seed Script
 *
 * Usage (from project root):
 *   npm run seed
 *
 * Make sure .env is filled in with your Supabase values before running.
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl    = process.env.VITE_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceRoleKey) {
  console.error('\n❌  Missing environment variables.')
  console.error('    Make sure your .env file exists and contains:')
  console.error('    VITE_SUPABASE_URL=https://xxxx.supabase.co')
  console.error('    SUPABASE_SERVICE_ROLE_KEY=your_service_role_key\n')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const DEMO_USERS = [
  { email: 'requester@ffc.ae',  password: 'password123', full_name: 'Majeed Al-Rashidi',  role: 'requester',           department: 'Information Technology' },
  { email: 'manager@ffc.ae',    password: 'password123', full_name: 'Satham Hussain',      role: 'line_manager',        department: 'Information Technology' },
  { email: 'purchexec@ffc.ae',  password: 'password123', full_name: 'Omar Al-Hallab',      role: 'purchase_executive',  department: 'Procurement'            },
  { email: 'purchdept@ffc.ae',  password: 'password123', full_name: 'Purchase Department', role: 'purchase_department', department: 'Procurement'            },
  { email: 'admin@ffc.ae',      password: 'password123', full_name: 'IT Administrator',    role: 'admin',               department: 'Information Technology' },
]

async function seed() {
  console.log('\n🌱  Starting FFC PMS demo user seed...\n')
  const createdIds: Record<string, string> = {}

  for (const u of DEMO_USERS) {
    const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
      email: u.email, password: u.password, email_confirm: true,
    })

    let userId: string | null = null

    if (authErr) {
      if (authErr.message.toLowerCase().includes('already') || authErr.message.toLowerCase().includes('exists')) {
        const { data: list } = await supabase.auth.admin.listUsers()
        const existing = list?.users?.find(usr => usr.email === u.email)
        if (existing) { userId = existing.id; console.log(`⚠️   Already exists: ${u.email}`) }
        else { console.error(`❌  Auth error for ${u.email}: ${authErr.message}`); continue }
      } else { console.error(`❌  Auth error for ${u.email}: ${authErr.message}`); continue }
    } else {
      userId = authData.user!.id
    }

    if (!userId) continue
    createdIds[u.email] = userId

    const { error: profileErr } = await supabase.from('users').upsert({
      id: userId, email: u.email, full_name: u.full_name,
      role: u.role, department: u.department, is_active: true,
    }, { onConflict: 'id' })

    if (profileErr) console.error(`❌  Profile error for ${u.email}: ${profileErr.message}`)
    else console.log(`✅  ${u.full_name.padEnd(25)} ${u.email.padEnd(28)} [${u.role}]`)
  }

  const requesterId = createdIds['requester@ffc.ae']
  const managerId   = createdIds['manager@ffc.ae']
  if (requesterId && managerId) {
    const { error } = await supabase.from('users').update({ manager_id: managerId }).eq('id', requesterId)
    if (error) console.error('❌  Failed to link requester to manager:', error.message)
    else console.log('\n🔗  Linked Majeed → Satham (requester → manager)')
  }

  console.log('\n✨  Seed complete!')
  console.log('\nDemo credentials:')
  DEMO_USERS.forEach(u => console.log(`   ${u.email.padEnd(30)} / ${u.password}`))
  console.log('')
}

seed().catch(err => { console.error('\n❌  Unexpected error:', err.message); process.exit(1) })
