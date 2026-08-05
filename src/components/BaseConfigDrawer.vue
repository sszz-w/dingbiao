<script setup lang="ts">
import { computed, ref } from 'vue'
import { message, Modal } from 'ant-design-vue'
import { CloseOutlined, CopyOutlined, DeleteOutlined, EditOutlined, PlusOutlined, SettingOutlined } from '@ant-design/icons-vue'
import ConfigFormModal from './ConfigFormModal.vue'
import { useConfigStore } from '../stores/configStore'
import type { AttachmentElementInput, AttachmentTypeInput, ConfigKind, SystemElementInput } from '../types'

defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const store = useConfigStore()
const activeTab = ref('system')
const modalOpen = ref(false)
const editingKind = ref<ConfigKind>('system')
const editingRecord = ref<any>(null)

const systemColumns = [
  { title: '系统要素名称', dataIndex: 'name', key: 'name', width: 150 },
  { title: 'Field Name', dataIndex: 'fieldName', key: 'fieldName', width: 145 },
  { title: '接口地址', dataIndex: 'endpoint', key: 'endpoint', width: 215 },
  { title: '系统要素描述', dataIndex: 'description', key: 'description', width: 160 },
  { title: '更新时间', dataIndex: 'updatedAt', key: 'updatedAt', width: 145, className: 'time-cell' },
  { title: '操作', key: 'actions', width: 120 },
]
const typeColumns = [
  { title: '附件类型名称', dataIndex: 'name', key: 'name', width: 165 },
  { title: '举例', dataIndex: 'example', key: 'example', width: 350 },
  { title: '附件要素数', key: 'elementCount', width: 95, align: 'center' },
  { title: '更新时间', dataIndex: 'updatedAt', key: 'updatedAt', width: 140, className: 'time-cell' },
  { title: '操作', key: 'actions', width: 120 },
]
const elementColumns = [
  { title: '附件要素名称', dataIndex: 'name', key: 'name', width: 170 },
  { title: '所属附件类型', key: 'typeName', width: 130 },
  { title: '附件要素描述', dataIndex: 'description', key: 'description', width: 370 },
  { title: '更新时间', dataIndex: 'updatedAt', key: 'updatedAt', width: 140, className: 'time-cell' },
  { title: '操作', key: 'actions', width: 120 },
]

const typeNameMap = computed(() => Object.fromEntries(store.attachmentTypes.value.map((item) => [item.id, item.name])))

function openEditor(kind: ConfigKind, record: any = null) {
  editingKind.value = kind
  editingRecord.value = record
  modalOpen.value = true
}

function saveConfig(kind: ConfigKind, value: SystemElementInput | AttachmentTypeInput | AttachmentElementInput, id?: string) {
  if (kind === 'system') store.upsertSystemElement(value as SystemElementInput, id)
  else if (kind === 'attachmentType') store.upsertAttachmentType(value as AttachmentTypeInput, id)
  else store.upsertAttachmentElement(value as AttachmentElementInput, id)
  modalOpen.value = false
  message.success(id ? '配置已更新' : '配置已创建')
}

function deleteConfig(kind: ConfigKind, record: any) {
  const extra = kind === 'attachmentType' ? '删除附件类型会同步移除其附件要素及规则关联。' : '删除后，已有规则中的关联关系将同步移除。'
  Modal.confirm({
    title: `确认删除“${record.name}”？`,
    content: extra,
    okText: '删除',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: () => {
      if (kind === 'system') store.removeSystemElement(record.id)
      else if (kind === 'attachmentType') store.removeAttachmentType(record.id)
      else store.removeAttachmentElement(record.id)
      message.success('配置已删除')
    },
  })
}

function copyText(value: string) {
  navigator.clipboard?.writeText(value)
  message.success('已复制')
}
</script>

<template>
  <a-drawer class="config-drawer" :open="open" width="min(1024px, 100vw)" :closable="false" placement="right" @close="emit('close')">
    <div class="drawer-header">
      <CloseOutlined class="drawer-close" tabindex="0" role="button" aria-label="关闭基础配置" @click="emit('close')" @keydown.enter="emit('close')" />
      <SettingOutlined />
      <span>基础配置管理</span>
    </div>

    <div class="drawer-body">
      <a-tabs v-model:active-key="activeTab" class="config-tabs">
        <a-tab-pane key="system" tab="系统取值配置">
          <div class="config-panel-header">
            <div><h3>系统取值配置</h3><p>配置可从业务系统接口取值的要素，供规则引用比对</p></div>
            <a-button type="primary" @click="openEditor('system')"><template #icon><PlusOutlined /></template>新建系统要素</a-button>
          </div>
          <a-table class="config-table" :columns="systemColumns" :data-source="store.systemElements.value" :pagination="false" row-key="id" :scroll="{ x: 935 }">
            <template #bodyCell="{ column, record }">
              <span v-if="column.key === 'fieldName'" class="field-code">{{ record.fieldName }}</span>
              <span v-else-if="column.key === 'endpoint'" class="endpoint-code">{{ record.endpoint }} <CopyOutlined role="button" @click="copyText(record.endpoint)" /></span>
              <div v-else-if="column.key === 'actions'" class="table-actions">
                <a-button class="action-button" type="link" @click="openEditor('system', record)"><EditOutlined />编辑</a-button>
                <a-button class="action-button" type="link" danger @click="deleteConfig('system', record)"><DeleteOutlined />删除</a-button>
              </div>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="attachmentType" tab="附件类型配置">
          <div class="config-panel-header">
            <div><h3>附件类型配置</h3><p>配置决标审批涉及的附件类别，如评标报告、招标文件、投标文件等</p></div>
            <a-button type="primary" @click="openEditor('attachmentType')"><template #icon><PlusOutlined /></template>新建附件类型</a-button>
          </div>
          <a-table class="config-table" :columns="typeColumns" :data-source="store.attachmentTypes.value" :pagination="false" row-key="id" :scroll="{ x: 870 }">
            <template #bodyCell="{ column, record }">
              <a-tag v-if="column.key === 'name'" class="tag-blue">{{ record.name }}</a-tag>
              <a-tag v-else-if="column.key === 'elementCount'" class="element-count">{{ store.attachmentElements.value.filter((item) => item.attachmentTypeId === record.id).length }}</a-tag>
              <div v-else-if="column.key === 'actions'" class="table-actions">
                <a-button class="action-button" type="link" @click="openEditor('attachmentType', record)"><EditOutlined />编辑</a-button>
                <a-button class="action-button" type="link" danger @click="deleteConfig('attachmentType', record)"><DeleteOutlined />删除</a-button>
              </div>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="attachmentElement" tab="附件要素配置">
          <div class="config-panel-header">
            <div><h3>附件要素配置</h3><p>配置各附件类型下的要素，每个附件要素必须归属一个附件类型</p></div>
            <a-button type="primary" @click="openEditor('attachmentElement')"><template #icon><PlusOutlined /></template>新建附件要素</a-button>
          </div>
          <a-table class="config-table" :columns="elementColumns" :data-source="store.attachmentElements.value" :pagination="false" row-key="id" :scroll="{ x: 930 }">
            <template #bodyCell="{ column, record }">
              <a-tag v-if="column.key === 'name'" class="tag-purple">{{ record.name }}</a-tag>
              <a-tag v-else-if="column.key === 'typeName'" class="tag-blue">{{ typeNameMap[record.attachmentTypeId] || '已删除' }}</a-tag>
              <div v-else-if="column.key === 'actions'" class="table-actions">
                <a-button class="action-button" type="link" @click="openEditor('attachmentElement', record)"><EditOutlined />编辑</a-button>
                <a-button class="action-button" type="link" danger @click="deleteConfig('attachmentElement', record)"><DeleteOutlined />删除</a-button>
              </div>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </div>

    <ConfigFormModal :open="modalOpen" :kind="editingKind" :record="editingRecord" :attachment-types="store.attachmentTypes.value" @cancel="modalOpen = false" @save="saveConfig" />
  </a-drawer>
</template>
