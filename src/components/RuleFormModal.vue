<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import type { FormInstance } from 'ant-design-vue'
import type { AttachmentElement, AttachmentType, RuleInput, RuleRecord, SystemElement } from '../types'

const props = defineProps<{
  open: boolean
  rule?: RuleRecord | null
  attachmentTypes: AttachmentType[]
  attachmentElements: AttachmentElement[]
  systemElements: SystemElement[]
}>()

const emit = defineEmits<{
  cancel: []
  save: [value: RuleInput, id?: string]
}>()

const formRef = ref<FormInstance>()
const saving = ref(false)
const form = reactive<RuleInput>({
  name: '',
  description: '',
  attachmentTypeIds: [],
  attachmentElementIds: [],
  systemElementIds: [],
  status: 'enabled',
})

watch(
  () => props.open,
  (open) => {
    if (!open) return
    const rule = props.rule
    Object.assign(form, rule ? {
      name: rule.name,
      description: rule.description,
      attachmentTypeIds: [...rule.attachmentTypeIds],
      attachmentElementIds: [...rule.attachmentElementIds],
      systemElementIds: [...rule.systemElementIds],
      status: rule.status,
    } : {
      name: '',
      description: '',
      attachmentTypeIds: [],
      attachmentElementIds: [],
      systemElementIds: [],
      status: 'enabled',
    })
    setTimeout(() => formRef.value?.clearValidate())
  },
)

async function submit() {
  try {
    saving.value = true
    await formRef.value?.validate()
    emit('save', {
      name: form.name.trim(),
      description: form.description.trim(),
      attachmentTypeIds: [...form.attachmentTypeIds],
      attachmentElementIds: [...form.attachmentElementIds],
      systemElementIds: [...form.systemElementIds],
      status: form.status,
    }, props.rule?.id)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <a-modal
    :open="open"
    :title="rule ? '编辑规则' : '新建规则'"
    :width="560"
    :mask-closable="false"
    :keyboard="false"
    @cancel="emit('cancel')"
  >
    <a-form ref="formRef" class="modal-form" :model="form" layout="vertical">
      <a-form-item label="规则名称" name="name" :rules="[{ required: true, message: '请输入规则名称' }, { max: 50, message: '最多输入 50 个字符' }]">
        <a-input v-model:value="form.name" placeholder="如：中标金额不得超预算" :maxlength="50" />
      </a-form-item>
      <a-form-item label="规则描述" name="description" :rules="[{ required: true, message: '请输入规则描述' }, { max: 300, message: '最多输入 300 个字符' }]">
        <a-textarea v-model:value="form.description" placeholder="说明该规则校验的业务场景与风险点" :rows="3" :maxlength="300" show-count />
      </a-form-item>
      <a-form-item label="关联附件" name="attachmentTypeIds" :rules="[{ required: true, type: 'array', min: 1, message: '请选择至少一种关联附件' }]">
        <a-select v-model:value="form.attachmentTypeIds" mode="multiple" placeholder="请选择关联的附件类型（可多选）" :max-tag-count="3">
          <a-select-option v-for="item in attachmentTypes" :key="item.id" :value="item.id">{{ item.name }}</a-select-option>
        </a-select>
      </a-form-item>
      <a-form-item label="关联附件要素" name="attachmentElementIds">
        <a-select v-model:value="form.attachmentElementIds" mode="multiple" placeholder="可跨附件类型多选附件要素" :max-tag-count="3">
          <a-select-opt-group v-for="type in attachmentTypes" :key="type.id" :label="type.name">
            <a-select-option v-for="item in attachmentElements.filter((element) => element.attachmentTypeId === type.id)" :key="item.id" :value="item.id">
              {{ item.name }}
            </a-select-option>
          </a-select-opt-group>
        </a-select>
      </a-form-item>
      <a-form-item label="关联系统要素" name="systemElementIds">
        <a-select v-model:value="form.systemElementIds" mode="multiple" placeholder="可多选系统要素" :max-tag-count="3">
          <a-select-option v-for="item in systemElements" :key="item.id" :value="item.id">{{ item.name }}</a-select-option>
        </a-select>
      </a-form-item>
    </a-form>

    <template #footer>
      <a-button @click="emit('cancel')">取消</a-button>
      <a-button type="primary" :loading="saving" @click="submit">保存</a-button>
    </template>
  </a-modal>
</template>
