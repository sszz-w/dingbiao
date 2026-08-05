export type RuleStatus = 'enabled' | 'disabled'

export interface RuleRecord {
  id: string
  name: string
  description: string
  attachmentTypeIds: string[]
  attachmentElementIds: string[]
  systemElementIds: string[]
  status: RuleStatus
  updatedAt: string
}

export type RuleInput = Omit<RuleRecord, 'id' | 'updatedAt'>

export interface SystemElement {
  id: string
  name: string
  fieldName: string
  endpoint: string
  description: string
  updatedAt: string
}

export type SystemElementInput = Omit<SystemElement, 'id' | 'updatedAt'>

export interface AttachmentType {
  id: string
  name: string
  example: string
  updatedAt: string
}

export type AttachmentTypeInput = Omit<AttachmentType, 'id' | 'updatedAt'>

export interface AttachmentElement {
  id: string
  name: string
  attachmentTypeId: string
  description: string
  updatedAt: string
}

export type AttachmentElementInput = Omit<AttachmentElement, 'id' | 'updatedAt'>

export type ConfigKind = 'system' | 'attachmentType' | 'attachmentElement'
