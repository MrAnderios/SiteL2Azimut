import type { AdminMasterDetails, AdminPayment, GameAccount, GameAccountServer } from '#shared/cabinet'
import { gameServers } from '#shared/cabinet'

// Карточка мастера: профиль, персонажи, платежи и журнал COL (только чтение существующих таблиц)
export default defineEventHandler(async (event): Promise<AdminMasterDetails> => {
  await requireAdmin(event)
  const id = int(getRouterParam(event, 'id'))
  if (!(id > 0)) fail(404, 'master_not_found')

  const db = cmsDb()
  const master = await row<MasterRow>(db,
    'SELECT id, login, email, coins, reg_ip, ref_code, created_at FROM master_accounts WHERE id = ?', [id])
  if (!master) fail(404, 'master_not_found')

  const login = master.login
  const email = master.email

  const [forum, referredBy, invites, earnings, referralLog, payments, operations, gameAccounts] = await Promise.all([
    row<ForumRow>(db, 'SELECT name, banned, created_at FROM forum_profiles WHERE master_id = ?', [id]),
    row<{ login: string }>(db,
      'SELECT m.login FROM referral_relations r JOIN master_accounts m ON m.id = r.referrer_id WHERE r.referred_id = ?', [id]),
    rows<{ login: string, created_at: number }>(db,
      `SELECT m.login, r.created_at FROM referral_relations r
         JOIN master_accounts m ON m.id = r.referred_id
        WHERE r.referrer_id = ? ORDER BY r.id DESC`, [id]),
    row<{ total: number }>(db,
      `SELECT COALESCE(SUM(coin_amount), 0) AS total FROM referral_rewards_log
        WHERE master_id = ? AND kind IN ('referrer', 'commission')`, [id]),
    rows<ReferralLogRow>(db, 'SELECT * FROM referral_rewards_log WHERE master_id = ? ORDER BY id DESC LIMIT 50', [id]),
    rows<PaymentRow>(db, 'SELECT * FROM payments WHERE master_id = ? ORDER BY id DESC LIMIT 100', [id]),
    // admin_* пишется с master_id админа, цель — в char_name (login мастера)
    rows<LogRow>(db,
      `SELECT * FROM donate_log
        WHERE master_id = ? OR (action IN ('admin_credit', 'admin_debit') AND char_name = ?)
        ORDER BY id DESC LIMIT 100`, [id, login]),
    rows<GameAccountRow>(db,
      'SELECT login, last_access, last_ip FROM accounts WHERE email = ? ORDER BY login', [email]),
  ])

  const logins = gameAccounts.map(a => a.login)
  const perServer = await Promise.all(gameServers.map(async (s) => {
    try {
      return { server: s, chars: await charactersOf(s.id, logins) }
    }
    catch (e) {
      console.error(`[admin] персонажи с сервера ${s.id} недоступны:`, e)
      return { server: s, chars: null as Awaited<ReturnType<typeof charactersOf>> | null }
    }
  }))

  const accounts: GameAccount[] = logins.map(accLogin => ({
    login: accLogin,
    servers: perServer.map((p): GameAccountServer => ({
      id: p.server.id,
      name: p.server.name,
      characters: p.chars
        ? p.chars.filter(c => sameLogin(c.account, accLogin)).map(({ account: _, ...c }) => c)
        : null,
    })),
  }))

  const toAdminPayment = (p: PaymentRow): AdminPayment => ({ ...toPayment(p), masterLogin: p.master_login, confirmedBy: p.confirmed_by })

  return {
    id: master.id,
    login,
    email,
    coins: Number(master.coins),
    createdAt: Number(master.created_at),
    regIp: master.reg_ip,
    forum: forum
      ? { name: forum.name, banned: Number(forum.banned) === 1, createdAt: Number(forum.created_at) }
      : null,
    gameAccounts: gameAccounts.map(a => ({
      login: a.login,
      lastAccess: Number(a.last_access),
      lastIp: String(a.last_ip || ''),
    })),
    accounts,
    payments: payments.map(toAdminPayment),
    operations: operations.map(l => ({
      id: l.id,
      masterLogin: l.master_login,
      target: l.char_name,
      server: l.server,
      amount: Number(l.amount),
      action: l.action,
      createdAt: Number(l.created_at),
    })),
    referrals: {
      code: master.ref_code,
      referredBy: referredBy?.login ?? null,
      invites: invites.map(i => ({ login: i.login, createdAt: Number(i.created_at) })),
      earnings: Number(earnings?.total ?? 0),
      log: referralLog.map(toReferralLogEntry),
    },
  }
})

interface MasterRow {
  id: number
  login: string
  email: string
  coins: number
  reg_ip: string
  ref_code: string | null
  created_at: number
}

interface ForumRow {
  name: string
  banned: number
  created_at: number
}

interface GameAccountRow {
  login: string
  last_access: number
  last_ip: string | null
}

interface LogRow {
  id: number
  master_login: string
  char_name: string
  server: string
  amount: number
  action: string
  created_at: number
}