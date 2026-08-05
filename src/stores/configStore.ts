import { computed, ref, watch } from 'vue'
import type {
  AttachmentElement,
  AttachmentElementInput,
  AttachmentType,
  AttachmentTypeInput,
  RuleInput,
  RuleRecord,
  SystemElement,
  SystemElementInput,
} from '../types'

const now = () => {
  const date = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const makeId = (prefix: string) =>
  `${prefix}_${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}_${Math.random().toString(36).slice(2)}`}`

const seedSystemElements: SystemElement[] = [
  { id: 'sys_budget', name: '项目预算金额', fieldName: 'budgetAmount', endpoint: '/api/project/budget', description: '招标项目的批复预算金额', updatedAt: '2026-08-05 13:36' },
  { id: 'sys_win', name: '中标金额', fieldName: 'winAmount', endpoint: '/api/project/win-amount', description: '中标候选人的最终报价金额', updatedAt: '2026-08-05 13:36' },
]

const seedAttachmentTypes: AttachmentType[] = [
  { id: 'type_evaluation', name: '评标报告', example: '评标委员会出具的评标结果汇总表、专家签字页', updatedAt: '2026-08-05 13:36' },
  { id: 'type_tender', name: '招标文件', example: '招标公告、投标人须知、技术需求与评分办法', updatedAt: '2026-08-05 13:36' },
  { id: 'type_bid', name: '投标文件', example: '商务标、技术标、报价文件', updatedAt: '2026-08-05 13:36' },
]

const seedAttachmentElements: AttachmentElement[] = [
  { id: 'att_candidate_rank', name: '中标候选人排序', attachmentTypeId: 'type_evaluation', description: '评标报告中推荐的中标候选人顺序及得分', updatedAt: '2026-08-05 13:36' },
  { id: 'att_expert_signature', name: '专家签字情况', attachmentTypeId: 'type_evaluation', description: '评标委员会成员签字是否齐全', updatedAt: '2026-08-05 13:36' },
  { id: 'att_scoring_method', name: '评分办法', attachmentTypeId: 'type_tender', description: '招标文件中明确的评标方法与分值权重', updatedAt: '2026-08-05 13:36' },
  { id: 'att_bid_price', name: '投标报价', attachmentTypeId: 'type_bid', description: '投标文件中的报价金额及明细', updatedAt: '2026-08-05 13:36' },
]

const seedRules: RuleRecord[] = [
  {
    id: 'rule_budget_limit',
    name: '中标金额不得超预算',
    description: '校验中标候选人的报价是否超出项目预算金额',
    attachmentTypeIds: ['type_bid'],
    attachmentElementIds: ['att_bid_price'],
    systemElementIds: ['sys_budget', 'sys_win'],
    status: 'enabled',
    updatedAt: '2026-08-05 15:28',
  },
]

const STORAGE_KEY = 'decision-rule-config:v3'

function readSeed<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    return ((JSON.parse(raw) as Record<string, unknown>)[key] as T) ?? fallback
  } catch {
    return fallback
  }
}

const rules = ref<RuleRecord[]>(readSeed('rules', seedRules))
const systemElements = ref<SystemElement[]>(readSeed('systemElements', seedSystemElements))
const attachmentTypes = ref<AttachmentType[]>(readSeed('attachmentTypes', seedAttachmentTypes))
const attachmentElements = ref<AttachmentElement[]>(readSeed('attachmentElements', seedAttachmentElements))

watch([rules, systemElements, attachmentTypes, attachmentElements], () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ rules: rules.value, systemElements: systemElements.value, attachmentTypes: attachmentTypes.value, attachmentElements: attachmentElements.value }))
}, { deep: true })

export function useConfigStore() {
  const enabledRuleCount = computed(() => rules.value.filter((rule) => rule.status === 'enabled').length)

  const upsertRule = (input: RuleInput, id?: string) => {
    const target = id ? rules.value.find((item) => item.id === id) : undefined
    if (target) Object.assign(target, input, { updatedAt: now() })
    else rules.value.unshift({ id: makeId('rule'), ...input, updatedAt: now() })
  }
  const removeRule = (id: string) => { rules.value = rules.value.filter((item) => item.id !== id) }
  const toggleRule = (id: string, enabled: boolean) => {
    const target = rules.value.find((item) => item.id === id)
    if (target) Object.assign(target, { status: enabled ? 'enabled' : 'disabled', updatedAt: now() })
  }
  const upsertSystemElement = (input: SystemElementInput, id?: string) => {
    const target = id ? systemElements.value.find((item) => item.id === id) : undefined
    if (target) Object.assign(target, input, { updatedAt: now() })
    else systemElements.value.unshift({ id: makeId('sys'), ...input, updatedAt: now() })
  }
  const removeSystemElement = (id: string) => {
    systemElements.value = systemElements.value.filter((item) => item.id !== id)
    rules.value.forEach((rule) => { rule.systemElementIds = rule.systemElementIds.filter((value) => value !== id) })
  }
  const upsertAttachmentType = (input: AttachmentTypeInput, id?: string) => {
    const target = id ? attachmentTypes.value.find((item) => item.id === id) : undefined
    if (target) Object.assign(target, input, { updatedAt: now() })
    else attachmentTypes.value.unshift({ id: makeId('type'), ...input, updatedAt: now() })
  }
  const removeAttachmentType = (id: string) => {
    attachmentTypes.value = attachmentTypes.value.filter((item) => item.id !== id)
    const removedIds = attachmentElements.value.filter((item) => item.attachmentTypeId === id).map((item) => item.id)
    attachmentElements.value = attachmentElements.value.filter((item) => item.attachmentTypeId !== id)
    rules.value.forEach((rule) => {
      rule.attachmentTypeIds = rule.attachmentTypeIds.filter((value) => value !== id)
      rule.attachmentElementIds = rule.attachmentElementIds.filter((value) => !removedIds.includes(value))
    })
  }
  const upsertAttachmentElement = (input: AttachmentElementInput, id?: string) => {
    const target = id ? attachmentElements.value.find((item) => item.id === id) : undefined
    if (target) Object.assign(target, input, { updatedAt: now() })
    else attachmentElements.value.unshift({ id: makeId('att'), ...input, updatedAt: now() })
  }
  const removeAttachmentElement = (id: string) => {
    attachmentElements.value = attachmentElements.value.filter((item) => item.id !== id)
    rules.value.forEach((rule) => { rule.attachmentElementIds = rule.attachmentElementIds.filter((value) => value !== id) })
  }

  return { rules, systemElements, attachmentTypes, attachmentElements, enabledRuleCount, upsertRule, removeRule, toggleRule, upsertSystemElement, removeSystemElement, upsertAttachmentType, removeAttachmentType, upsertAttachmentElement, removeAttachmentElement }
}
