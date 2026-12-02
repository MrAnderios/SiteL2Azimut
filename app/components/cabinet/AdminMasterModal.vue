<script setup lang="ts">
import type { AdminMasterDetails } from '#shared/cabinet'
import { gameServerName, l2Classes } from '#shared/cabinet'

const open = defineModel<boolean>('open', { default: false })
const props = defineProps<{ masterId: number | null }>()

const { t, item, num, date, showError } = useCabinet()
const content = useContent()

const pending = ref(false)
const details = ref<AdminMasterDetails | null>(null)
const loadError = ref(false)

const referralTypes = computed(() => content.value.cabinet.referrals.types)

watch([open, () => props.masterId], async ([isOpen, id]) => {
  if (!isOpen || id === null) return
  pending.value = true
  loadError.value = false
  details.value = null
  try {
    details.value = await $fetch<AdminMasterDetails>(`/api/admin/masters/${id}`)
  }
  catch (e) {
    loadError.value = true
    showError(e)
  }
  finally {
    pending.value = false
  }
}, { immediate: true })

const title = computed(() => {
  if (details.value) return fmt(t.value.admin.masterModal.title, { login: details.value.login, id: details.value.id })
  if (props.masterId) return fmt(t.value.admin.masterModal.titleLoading, { id: props.masterId })
  return t.value.admin.masterModal.titleFallback
})

function actionLabel(action: string) {
  const map = t.value.admin.masterModal.actions as Record<string, string>
  return map[action] ?? action
}
</script>

<template>
  <UiModal v-model:open="open" class="admin-master-modal" :title="title" :close-label="t.common.close">
    <p v-if="pending" class="cab-empty">{{ t.common.loading }}</p>
    <p v-else-if="loadError" class="cab-empty">{{ t.common.loadError }}</p>
    <template v-else-if="details">
      <dl class="admin-master-dl">
        <div class="admin-master-dl__row">
          <dt>{{ t.admin.id }}</dt>
          <dd>{{ details.id }}</dd>
        </div>
        <div class="admin-master-dl__row">
          <dt>{{ t.admin.login }}</dt>
          <dd>{{ details.login }}</dd>
        </div>
        <div class="admin-master-dl__row">
          <dt>{{ t.admin.email }}</dt>
          <dd>{{ details.email }}</dd>
        </div>
        <div class="admin-master-dl__row">
          <dt>{{ t.admin.balance }}</dt>
          <dd class="cab-num">{{ num(details.coins) }} {{ item }}</dd>
        </div>
        <div class="admin-master-dl__row">
          <dt>{{ t.admin.masterModal.registered }}</dt>
          <dd class="cab-nowrap">{{ date(details.createdAt) }}</dd>
        </div>
        <div class="admin-master-dl__row">
          <dt>{{ t.admin.masterModal.regIp }}</dt>
          <dd>{{ details.regIp || t.common.empty }}</dd>
        </div>
        <template v-if="details.forum">
          <div class="admin-master-dl__row">
            <dt>{{ t.admin.masterModal.forum }}</dt>
            <dd>
              {{ details.forum.name }}
              <span v-if="details.forum.banned" class="cab-badge cab-badge--canceled">{{ t.admin.masterModal.forumBanned }}</span>
            </dd>
          </div>
        </template>
      </dl>

      <section class="admin-master-section">
        <h3 class="admin-master-section__title">{{ t.admin.masterModal.referralsTitle }}</h3>
        <dl class="admin-master-dl admin-master-dl--compact">
          <div class="admin-master-dl__row">
            <dt>{{ t.admin.masterModal.refCode }}</dt>
            <dd>{{ details.referrals.code || t.common.empty }}</dd>
          </div>
          <div class="admin-master-dl__row">
            <dt>{{ t.admin.masterModal.referredBy }}</dt>
            <dd>{{ details.referrals.referredBy || t.common.empty }}</dd>
          </div>
          <div class="admin-master-dl__row">
            <dt>{{ t.referrals.earned }}</dt>
            <dd class="cab-num">{{ num(details.referrals.earnings) }} {{ item }}</dd>
          </div>
        </dl>
        <div v-if="details.referrals.invites.length" class="cab-table-wrap">
          <table class="cab-table">
            <thead>
              <tr>
                <th>{{ t.fields.login }}</th>
                <th>{{ t.referrals.registered }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="inv in details.referrals.invites" :key="inv.login">
                <td>{{ inv.login }}</td>
                <td class="cab-nowrap">{{ date(inv.createdAt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="cab-hint">{{ t.referrals.noInvites }}</p>
      </section>

      <section class="admin-master-section">
        <h3 class="admin-master-section__title">{{ t.admin.masterModal.gameAccountsTitle }}</h3>
        <p v-if="!details.gameAccounts.length" class="cab-hint">{{ t.dashboard.noAccounts }}</p>
        <template v-else>
          <div v-for="acc in details.accounts" :key="acc.login" class="admin-master-account">
            <h4 class="admin-master-account__title">
              {{ acc.login }}
              <span
                v-if="(details.gameAccounts.find(g => g.login === acc.login)?.lastAccess ?? 0) > 0"
                class="admin-master-account__meta"
              >
                {{ t.admin.masterModal.lastAccess }}: {{ date(details.gameAccounts.find(g => g.login === acc.login)!.lastAccess) }}
              </span>
            </h4>
            <div v-for="server in acc.servers" :key="server.id" class="cab-server">
              <p v-if="acc.servers.length > 1" class="cab-server__title">{{ server.name }}</p>
              <p v-if="server.characters === null" class="cab-empty">{{ t.dashboard.serverUnavailable }}</p>
              <p v-else-if="!server.characters.length" class="cab-hint">{{ t.dashboard.noCharacters }}</p>
              <div v-else class="cab-table-wrap">
                <table class="cab-table">
                  <thead>
                    <tr>
                      <th>{{ t.dashboard.character }}</th>
                      <th>{{ t.dashboard.class }}</th>
                      <th>{{ t.dashboard.level }}</th>
                      <th>{{ t.dashboard.status }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="ch in server.characters" :key="ch.id">
                      <td class="cab-nowrap">{{ ch.name }}</td>
                      <td>{{ ch.classId !== null ? l2Classes[ch.classId] ?? ch.classId : t.common.empty }}</td>
                      <td class="cab-num">{{ ch.level ?? t.common.empty }}</td>
                      <td>
                        <span class="cab-badge" :class="ch.online ? 'cab-badge--online' : 'cab-badge--offline'">
                          {{ ch.online ? t.dashboard.online : t.dashboard.offline }}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </template>
      </section>

      <section class="admin-master-section">
        <h3 class="admin-master-section__title">{{ t.admin.masterModal.paymentsTitle }}</h3>
        <div v-if="details.payments.length" class="cab-table-wrap">
          <table class="cab-table">
            <thead>
              <tr>
                <th>{{ t.admin.code }}</th>
                <th class="cab-num">{{ t.admin.sum }}</th>
                <th class="cab-num">{{ item }}</th>
                <th>{{ t.admin.status }}</th>
                <th>{{ t.admin.created }}</th>
                <th>{{ t.admin.paid }}</th>
                <th>{{ t.admin.confirmedBy }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in details.payments" :key="p.id">
                <td class="cab-nowrap">{{ p.code }}</td>
                <td class="cab-num">{{ num(p.amountRub) }} ₽</td>
                <td class="cab-num">{{ num(p.amountCoins) }}</td>
                <td><span class="cab-badge" :class="`cab-badge--${p.status}`">{{ t.donate.statuses[p.status] }}</span></td>
                <td class="cab-nowrap">{{ date(p.createdAt) }}</td>
                <td class="cab-nowrap">{{ date(p.paidAt) }}</td>
                <td>{{ p.confirmedBy || t.common.empty }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="cab-hint">{{ t.admin.noHistory }}</p>
      </section>

      <section class="admin-master-section">
        <h3 class="admin-master-section__title">{{ fmt(t.admin.masterModal.operationsTitle, { item }) }}</h3>
        <div v-if="details.operations.length" class="cab-table-wrap">
          <table class="cab-table">
            <thead>
              <tr>
                <th>{{ t.admin.time }}</th>
                <th>{{ t.admin.operation }}</th>
                <th>{{ t.admin.target }}</th>
                <th>{{ t.admin.server }}</th>
                <th class="cab-num">{{ t.admin.count }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="op in details.operations" :key="op.id">
                <td class="cab-nowrap">{{ date(op.createdAt) }}</td>
                <td>{{ actionLabel(op.action) }}</td>
                <td>{{ op.target || t.common.empty }}</td>
                <td>{{ op.server ? gameServerName(op.server) : t.common.empty }}</td>
                <td class="cab-num">{{ num(op.amount) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="cab-hint">{{ t.admin.noLog }}</p>
      </section>

      <section v-if="details.referrals.log.length" class="admin-master-section">
        <h3 class="admin-master-section__title">{{ t.admin.masterModal.referralLogTitle }}</h3>
        <div class="cab-table-wrap">
          <table class="cab-table">
            <thead>
              <tr>
                <th>{{ t.referrals.reward }}</th>
                <th>{{ t.referrals.details }}</th>
                <th>{{ t.referrals.date }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in details.referrals.log" :key="row.id">
                <td>
                  {{ referralTypes[row.type] ?? row.type }}
                  <template v-if="row.kind !== 'commission'">
                    {{ row.kind === 'referrer' ? t.referrals.forInvited : t.referrals.forYou }}
                  </template>
                </td>
                <td class="cab-nowrap">
                  <template v-if="row.coinAmount > 0">+{{ num(row.coinAmount) }} {{ item }}</template>
                  <template v-else-if="row.itemCount > 0">{{ fmt(t.referrals.items, { count: num(row.itemCount), id: row.itemId }) }}</template>
                  <template v-else>{{ t.common.empty }}</template>
                </td>
                <td class="cab-nowrap">{{ date(row.createdAt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </UiModal>
</template>

<style scoped>
.admin-master-modal {
  --admin-master-modal-width: min(960px, calc(100% - 32px));
}

.admin-master-modal:deep(.modal) {
  width: var(--admin-master-modal-width);
}

.admin-master-dl {
  display: grid;
  gap: 8px 16px;
  margin: 0;
}

.admin-master-dl--compact {
  margin-bottom: 12px;
}

.admin-master-dl__row {
  display: grid;
  grid-template-columns: minmax(120px, 200px) 1fr;
  gap: 8px 16px;
  align-items: baseline;
}

.admin-master-dl dt {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 0.9rem;
}

.admin-master-dl dd {
  margin: 0;
  color: var(--color-text);
}

.admin-master-section {
  padding-top: 8px;
  border-top: 1px solid var(--color-line);
}

.admin-master-section__title {
  margin: 0 0 12px;
  font-size: 1.1rem;
  color: var(--gold-300);
}

.admin-master-account + .admin-master-account {
  margin-top: 16px;
}

.admin-master-account__title {
  margin: 0 0 8px;
  font-size: 1rem;
  font-weight: 600;
}

.admin-master-account__meta {
  margin-left: 8px;
  font-size: 0.85rem;
  font-weight: 400;
  color: var(--color-text-muted);
}
</style>