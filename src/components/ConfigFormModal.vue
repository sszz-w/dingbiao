<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import type { FormInstance } from 'ant-design-vue'
import type { AttachmentElement, AttachmentElementInput, AttachmentType, AttachmentTypeInput, ConfigKind, SystemElement, SystemElementInput } from '../types'

type EditingRecord = SystemElement | AttachmentType | AttachmentElement

const props = defineProps<{
  open: boolean
  kind: ConfigKind
  record?: EditingRecord | null
  attachmentTypes: AttachmentType[]
}>()

const emit = defineEmits<{
  cancel: []
  save: [kind: ConfigKind, value: SystemElementInput | AttachmentTypeInput | AttachmentElementInput, id?: string]
}>()

const formRef = ref<FormInstance>()
const saving = ref(false)
const form = reactive({ name: '', fieldName: '', endpoint: '', description: '', example: '', attachmentTypeId: '' })

const titles: Record<ConfigKind, string> = {
  system: '系统要素',
  attachmentType: '附件类型',
  attachmentElement: '附件要素',
}

watch(() => props.open, (open) => {
  if (!open) return
  const record = props.record
  Object.assign(form, { name: '', fieldName: '', endpoint: '', description: '', example: '', attachmentTypeId: '' })
  if (record) {
    form.name = record.name
    if ('fieldName' in record) {
      form.fieldName = record.fieldName
      form.endpoint = record.endpoint
      form.description = record.description
    } else if ('example' in record) {
      form.example = record.example
    } else {
      form.attachmentTypeId = record.attachmentTypeId
      form.description = record.description
    }
  }
  setTimeout(() => formRef.value?.clearValidate())
})

async function submit() {
  try {
    saving.value = true
    await formRef.value?.validate()
    if (props.kind === 'system') {
      emit('save', props.kind, { name: form.name.trim(), fieldName: form.fieldName.trim(), endpoint: form.endpoint.trim(), description: form.description.trim() }, props.record?.id)
    } else if (props.kind === 'attachmentType') {
      emit('save', props.kind, { name: form.name.trim(), example: form.example.trim() }, props.record?.id)
    } else {
      emit('save', props.kind, { name: form.name.trim(), attachmentTypeId: form.attachmentTypeId, description: form.description.trim() }, props.record?.id)
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <a-modal :open="open" :title="`${record ? '编辑' : '新建'}${titles[kind]}`" :width="480" :mask-closable="false" @cancel="emit('cancel')">
    <a-form ref="formRef" class="modal-form" :model="form" layout="vertical">
      <a-form-item :label="`${titles[kind]}名称`" name="name" :rules="[{ required: true, message: `请输入${titles[kind]}名称` }, { max: 50, message: '最多输入 50 个字符' }]">
        <a-input v-model:value="form.name" :placeholder="kind === 'system' ? '如：项目预算金额' : kind === 'attachmentType' ? '如：评标报告' : '如：中标候选人排序'" />
      </a-form-item>

      <template v-if="kind === 'system'">
        <a-form-item label="Field Name" name="fieldName" :rules="[{ required: true, message: '请输入 Field Name' }, { pattern: /^[A-Za-z][A-Za-z0-9_]*$/, message: '请输入合法的英文字段名' }]">
          <a-input v-model:value="form.fieldName" placeholder="如：budgetAmount" />
        </a-form-item>
        <a-form-item label="接口地址" name="endpoint" :rules="[{ required: true, message: '请输入接口地址' }, { pattern: /^\//, message: '接口地址应以 / 开头' }]">
          <a-input v-model:value="form.endpoint" placeholder="如：/api/project/budget" />
        </a-form-item>
        <a-form-item label="系统要素描述" name="description" :rules="[{ max: 200, message: '最多输入 200 个字符' }]">
          <a-textarea v-model:value="form.description" placeholder="说明该要素的业务含义、取值口径等" :rows="3" :maxlength="200" show-count />
        </a-form-item>
      </template>

      <template v-else-if="kind === 'attachmentType'">
        <a-form-item label="举例" name="example" :rules="[{ max: 200, message: '最多输入 200 个字符' }]">
          <a-textarea v-model:value="form.example" placeholder="对该附件类型的示例说明，便于理解" :rows="3" :maxlength="200" show-count />
        </a-form-item>
      </template>

      <template v-else>
        <a-form-item label="所属附件类型" name="attachmentTypeId" :rules="[{ required: true, message: '请选择所属附件类型' }]">
          <a-select v-model:value="form.attachmentTypeId" placeholder="请选择该要素所属的附件类型">
            <a-select-option v-for="item in attachmentTypes" :key="item.id" :value="item.id">{{ item.name }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="附件要素描述" name="description" :rules="[{ max: 200, message: '最多输入 200 个字符' }]">
          <a-textarea v-model:value="form.description" placeholder="说明该要素的含义、取值方式等" :rows="3" :maxlength="200" show-count />
        </a-form-item>
      </template>
    </a-form>
    <template #footer>
      <a-button @click="emit('cancel')">取消</a-button>
      <a-button type="primary" :loading="saving" @click="submit">保存</a-button>
    </template>
  </a-modal>
</template>
