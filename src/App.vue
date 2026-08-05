<script setup lang="ts">
import { computed, ref } from 'vue'
import { message, Modal } from 'ant-design-vue'
import {
  DeleteOutlined,
  EditOutlined,
  FileProtectOutlined,
  PlusOutlined,
  SettingFilled,
  UserOutlined,
} from '@ant-design/icons-vue'
import BaseConfigDrawer from './components/BaseConfigDrawer.vue'
import RuleFormModal from './components/RuleFormModal.vue'
import { useConfigStore } from './stores/configStore'
import type { RuleInput, RuleRecord } from './types'

const store = useConfigStore()
const theme = { token: { colorPrimary: '#3370ff', borderRadius: 6, fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif' } }
const ruleModalOpen = ref(false)
const drawerOpen = ref(false)
const editingRule = ref<RuleRecord | null>(null)

const tableColumns = [
  { title: '规则名称', dataIndex: 'name', key: 'name', width: 170 },
  { title: '规则描述', dataIndex: 'description', key: 'description', width: 150 },
  { title: '关联附件', key: 'attachmentTypes', width: 130 },
  { title: '关联附件要素', key: 'attachmentElements', width: 170 },
  { title: '关联系统要素', key: 'systemElements', width: 170 },
  { title: '状态', key: 'status', width: 76 },
  { title: '更新时间', dataIndex: 'updatedAt', key: 'updatedAt', width: 140, className: 'time-cell' },
  { title: '操作', key: 'actions', width: 180 },
]

const attachmentTypeMap = computed(() => Object.fromEntries(store.attachmentTypes.value.map((item) => [item.id, item.name])))
const attachmentElementMap = computed(() => Object.fromEntries(store.attachmentElements.value.map((item) => [item.id, item.name])))
const systemElementMap = computed(() => Object.fromEntries(store.systemElements.value.map((item) => [item.id, item.name])))

function openRuleEditor(rule?: RuleRecord) {
  editingRule.value = rule ?? null
  ruleModalOpen.value = true
}

function saveRule(value: RuleInput, id?: string) {
  store.upsertRule(value, id)
  ruleModalOpen.value = false
  message.success(id ? '规则已更新' : '规则已创建')
}

function toggleRule(record: RuleRecord, enabled: boolean) {
  store.toggleRule(record.id, enabled)
  message.success(enabled ? '规则已启用' : '规则已停用')
}

function deleteRule(record: RuleRecord) {
  Modal.confirm({
    title: `确认删除“${record.name}”？`,
    content: '删除后无法恢复，且该规则将不再参与决标审批。',
    okText: '删除',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: () => {
      store.removeRule(record.id)
      message.success('规则已删除')
    },
  })
}
</script>

<template>
  <a-config-provider :theme="theme">
    <main class="app-shell">
      <header class="app-header">
        <div>
          <h1 class="brand-title">决标审批 · 规则配置</h1>
          <p class="brand-subtitle">招投标系统 · 评标完成后的决标审批环节，用于配置审核业务风险点所需的要素与规则</p>
        </div>
        <div class="header-actions">
          <span class="rule-count"><FileProtectOutlined />规则总数: {{ store.rules.value.length }} | 启用: {{ store.enabledRuleCount.value }}</span>
          <a-button size="large" @click="drawerOpen = true"><template #icon><SettingFilled /></template>基础配置</a-button>
        </div>
      </header>

      <section class="main-content" aria-labelledby="rule-list-title">
        <div class="content-toolbar">
          <div>
            <h2 id="rule-list-title" class="section-title">规则配置</h2>
            <p class="section-description">配置决标审批环节的风险审核规则，关联附件、附件要素与系统要素</p>
          </div>
          <a-button type="primary" @click="openRuleEditor()"><template #icon><PlusOutlined /></template>新建规则</a-button>
        </div>

        <a-table
          class="rules-table"
          :columns="tableColumns"
          :data-source="store.rules.value"
          :pagination="false"
          :scroll="{ x: 1186 }"
          row-key="id"
        >
          <template #bodyCell="{ column, record }">
            <span v-if="column.key === 'name'" class="rule-name">{{ record.name }}</span>
            <span v-else-if="column.key === 'description'" class="rule-description" :title="record.description">{{ record.description }}</span>
            <template v-else-if="column.key === 'attachmentTypes'">
              <a-tag v-for="id in record.attachmentTypeIds" :key="id" class="tag-blue">{{ attachmentTypeMap[id] || '已删除' }}</a-tag>
              <span v-if="!record.attachmentTypeIds.length">—</span>
            </template>
            <template v-else-if="column.key === 'attachmentElements'">
              <a-tag v-for="id in record.attachmentElementIds" :key="id" class="tag-purple">{{ attachmentElementMap[id] || '已删除' }}</a-tag>
              <span v-if="!record.attachmentElementIds.length">—</span>
            </template>
            <template v-else-if="column.key === 'systemElements'">
              <a-tag v-for="id in record.systemElementIds" :key="id" class="tag-blue">{{ systemElementMap[id] || '已删除' }}</a-tag>
              <span v-if="!record.systemElementIds.length">—</span>
            </template>
            <a-tag v-else-if="column.key === 'status'" :class="record.status === 'enabled' ? 'tag-green' : 'tag-gray'">{{ record.status === 'enabled' ? '已启用' : '已停用' }}</a-tag>
            <div v-else-if="column.key === 'actions'" class="table-actions">
              <a-switch :checked="record.status === 'enabled'" checked-children="启用" un-checked-children="停用" @change="(checked: boolean) => toggleRule(record, checked)" />
              <a-button class="action-button" type="link" @click="openRuleEditor(record)"><EditOutlined />编辑</a-button>
              <a-button class="action-button" type="link" danger @click="deleteRule(record)"><DeleteOutlined />删除</a-button>
            </div>
          </template>
          <template #emptyText>
            <a-empty description="暂无规则，点击“新建规则”开始配置" />
          </template>
        </a-table>
        <div class="pagination-row">
          <a-pagination :current="1" :page-size="8" :total="store.rules.value.length" :show-size-changer="true" :page-size-options="['8', '16', '32']" />
        </div>
      </section>

      <div class="floating-help" title="配置帮助"><UserOutlined /></div>

      <RuleFormModal
        :open="ruleModalOpen"
        :rule="editingRule"
        :attachment-types="store.attachmentTypes.value"
        :attachment-elements="store.attachmentElements.value"
        :system-elements="store.systemElements.value"
        @cancel="ruleModalOpen = false"
        @save="saveRule"
      />
      <BaseConfigDrawer :open="drawerOpen" @close="drawerOpen = false" />
    </main>
  </a-config-provider>
</template>
