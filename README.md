# 决标审批规则配置

基于 Vue 3、TypeScript、Vite 和 Ant Design Vue 实现的决标审批规则配置前端。当前无后端依赖，数据由浏览器 `localStorage` 持久化，已覆盖原型中的规则管理和三类基础配置管理流程。

## 启动

```bash
npm install
npm run dev
```

生产构建：

```bash
npm run build
```

## 已实现功能

- 规则列表、状态统计、启用/停用、删除
- 新建与编辑规则
- 规则关联附件类型、附件要素、系统要素
- 基础配置侧边抽屉
- 系统取值、附件类型、附件要素的新增、编辑、删除
- 表单校验、删除确认、操作反馈
- 桌面端与移动端响应式布局
- 本地刷新后数据保留

后端接口清单与完整 JSON 契约见 [docs/backend-api.md](docs/backend-api.md)。
