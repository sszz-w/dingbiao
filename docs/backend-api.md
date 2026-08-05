# 决标审批规则配置——后端接口契约

本文是前端当前所需的后端接口清单。建议统一前缀为 `/api/v1`，请求和响应均使用 `application/json; charset=utf-8`。

## 1. 通用约定

### 1.1 成功响应

单个对象：

```json
{
  "code": "OK",
  "message": "",
  "data": {}
}
```

分页列表：

```json
{
  "code": "OK",
  "message": "",
  "data": {
    "items": [],
    "page": 1,
    "pageSize": 8,
    "total": 1
  }
}
```

删除成功使用 HTTP `204 No Content`，不返回响应体。

### 1.2 错误响应

```json
{
  "code": "VALIDATION_ERROR",
  "message": "请求参数不合法",
  "requestId": "req_01J...",
  "fieldErrors": [
    {
      "field": "name",
      "message": "规则名称不能为空"
    }
  ]
}
```

建议错误码：

| HTTP | code | 说明 |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | 字段校验失败 |
| 404 | `NOT_FOUND` | 规则或配置项不存在 |
| 409 | `DUPLICATE_NAME` | 同类配置名称重复 |
| 409 | `VERSION_CONFLICT` | 数据已被他人更新 |
| 409 | `REFERENCE_CONFLICT` | 删除项仍被引用且后端不允许级联 |
| 500 | `INTERNAL_ERROR` | 未预期错误 |

### 1.3 字段约定

- 所有 ID 均为不可推断的字符串，例如 `rule_01J...`。
- 时间使用带时区的 ISO 8601，例如 `2026-08-05T15:28:00+08:00`；前端展示为 `YYYY-MM-DD HH:mm`。
- 更新接口建议带 `version`，成功更新后递增，用于防止多人覆盖。
- 名称前后空格由后端清理；同一资源类型下名称唯一。

## 2. 规则管理

### 2.1 查询规则列表

`GET /api/v1/decision-rules?page=1&pageSize=8&status=enabled&keyword=预算`

查询参数均可选：

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `page` | integer | 从 1 开始，默认 1 |
| `pageSize` | integer | 可选 8、16、32，默认 8 |
| `status` | `enabled \| disabled` | 状态筛选 |
| `keyword` | string | 按规则名称或描述搜索 |

响应中的 `items[]`：

```json
{
  "id": "rule_01J51Q2X",
  "name": "中标金额不得超预算",
  "description": "校验中标候选人的报价是否超出项目预算金额",
  "attachmentTypes": [
    { "id": "type_bid", "name": "投标文件" },
    { "id": "type_evaluation", "name": "评标报告" }
  ],
  "attachmentElements": [
    { "id": "att_bid_price", "name": "投标报价", "attachmentTypeId": "type_bid" }
  ],
  "systemElements": [
    { "id": "sys_budget", "name": "项目预算金额", "fieldName": "budgetAmount" },
    { "id": "sys_win", "name": "中标金额", "fieldName": "winAmount" }
  ],
  "status": "enabled",
  "updatedAt": "2026-08-05T15:28:00+08:00",
  "version": 3
}
```

列表直接返回关联项的 `id + name`，避免前端为了显示标签进行 N+1 查询。

### 2.2 查询规则统计

`GET /api/v1/decision-rules/stats`

```json
{
  "code": "OK",
  "message": "",
  "data": {
    "total": 12,
    "enabled": 9,
    "disabled": 3
  }
}
```

### 2.3 查询单条规则

`GET /api/v1/decision-rules/{ruleId}`

响应格式与列表项一致。

### 2.4 新建规则

`POST /api/v1/decision-rules`

```json
{
  "name": "中标金额不得超预算",
  "description": "校验中标候选人的报价是否超出项目预算金额",
  "attachmentTypeIds": ["type_bid", "type_evaluation"],
  "attachmentElementIds": ["att_bid_price", "att_candidate_rank"],
  "systemElementIds": ["sys_budget", "sys_win"],
  "status": "enabled"
}
```

校验：

- `name`：必填，1–50 字符。
- `description`：必填，1–300 字符。
- `attachmentTypeIds`：必填，至少 1 项，去重且 ID 必须存在。
- `attachmentElementIds`、`systemElementIds`：可为空数组，元素 ID 必须存在。
- `status`：必填，只能为 `enabled` 或 `disabled`。
- 所选附件要素允许跨附件类型；建议校验其所属附件类型已包含在 `attachmentTypeIds`，若未包含则返回字段错误。

成功返回 HTTP `201`，`data` 为完整规则对象。

### 2.5 编辑规则

`PUT /api/v1/decision-rules/{ruleId}`

请求体与新建一致，另加：

```json
{
  "version": 3
}
```

成功返回更新后的完整对象。

### 2.6 启用或停用规则

`PATCH /api/v1/decision-rules/{ruleId}/status`

```json
{
  "status": "disabled",
  "version": 3
}
```

响应：

```json
{
  "code": "OK",
  "message": "",
  "data": {
    "id": "rule_01J51Q2X",
    "status": "disabled",
    "updatedAt": "2026-08-05T15:31:00+08:00",
    "version": 4
  }
}
```

### 2.7 删除规则

`DELETE /api/v1/decision-rules/{ruleId}?version=4`

成功返回 HTTP `204`。

## 3. 系统取值配置

系统要素用于描述审核规则需要从业务系统读取的字段。`endpoint` 仅保存已审核的内部接口路径；后端必须使用接口白名单，不能让用户配置任意外部 URL。

### 3.1 查询列表

`GET /api/v1/system-elements?page=1&pageSize=8&keyword=金额`

列表项：

```json
{
  "id": "sys_budget",
  "name": "项目预算金额",
  "fieldName": "budgetAmount",
  "endpoint": "/api/project/budget",
  "description": "招标项目的批复预算金额",
  "updatedAt": "2026-08-05T13:36:00+08:00",
  "version": 1
}
```

### 3.2 新建

`POST /api/v1/system-elements`

```json
{
  "name": "项目预算金额",
  "fieldName": "budgetAmount",
  "endpoint": "/api/project/budget",
  "description": "招标项目的批复预算金额"
}
```

校验：`name` 必填且不超过 50 字符；`fieldName` 必填、全局唯一、匹配 `^[A-Za-z][A-Za-z0-9_]*$`；`endpoint` 必填、以 `/` 开头且在白名单内；`description` 不超过 200 字符。

### 3.3 编辑与删除

- `PUT /api/v1/system-elements/{id}`：请求字段同新建，增加 `version`。
- `DELETE /api/v1/system-elements/{id}?version=1`：成功返回 204。

删除时建议后端在同一事务内清理规则关联表；若业务要求禁止删除被引用项，则返回 `409 REFERENCE_CONFLICT` 并列出引用规则。

## 4. 附件类型配置

### 4.1 查询列表

`GET /api/v1/attachment-types?page=1&pageSize=8&keyword=报告`

```json
{
  "id": "type_evaluation",
  "name": "评标报告",
  "example": "评标委员会出具的评标结果汇总表、专家签字页",
  "elementCount": 2,
  "updatedAt": "2026-08-05T13:36:00+08:00",
  "version": 1
}
```

### 4.2 新建、编辑与删除

- `POST /api/v1/attachment-types`
- `PUT /api/v1/attachment-types/{id}`
- `DELETE /api/v1/attachment-types/{id}?version=1`

新建请求：

```json
{
  "name": "评标报告",
  "example": "评标委员会出具的评标结果汇总表、专家签字页"
}
```

校验：`name` 必填且不超过 50 字符；`example` 可空、不超过 200 字符。删除附件类型时需在同一事务内删除其附件要素，并清理所有规则的附件类型及附件要素关联。

## 5. 附件要素配置

### 5.1 查询列表

`GET /api/v1/attachment-elements?page=1&pageSize=8&attachmentTypeId=type_evaluation&keyword=排序`

```json
{
  "id": "att_candidate_rank",
  "name": "中标候选人排序",
  "attachmentType": {
    "id": "type_evaluation",
    "name": "评标报告"
  },
  "description": "评标报告中推荐的中标候选人顺序及得分",
  "updatedAt": "2026-08-05T13:36:00+08:00",
  "version": 1
}
```

### 5.2 新建、编辑与删除

- `POST /api/v1/attachment-elements`
- `PUT /api/v1/attachment-elements/{id}`
- `DELETE /api/v1/attachment-elements/{id}?version=1`

新建请求：

```json
{
  "name": "中标候选人排序",
  "attachmentTypeId": "type_evaluation",
  "description": "评标报告中推荐的中标候选人顺序及得分"
}
```

校验：`name` 必填且不超过 50 字符；`attachmentTypeId` 必填且必须存在；`description` 可空、不超过 200 字符。同一附件类型内 `name` 唯一。

## 6. 规则表单初始化接口（推荐）

为减少打开规则弹窗时的请求数，推荐提供聚合接口：

`GET /api/v1/decision-rules/options`

```json
{
  "code": "OK",
  "message": "",
  "data": {
    "attachmentTypes": [
      { "id": "type_evaluation", "name": "评标报告" }
    ],
    "attachmentElements": [
      { "id": "att_candidate_rank", "name": "中标候选人排序", "attachmentTypeId": "type_evaluation" }
    ],
    "systemElements": [
      { "id": "sys_budget", "name": "项目预算金额", "fieldName": "budgetAmount" }
    ]
  }
}
```

若不实现聚合接口，前端需要并行调用三类配置列表接口，并要求支持一次取完的 `pageSize` 或 `all=true`。

## 7. 后端实现必须保证的关系

1. 规则与附件类型、附件要素、系统要素均为多对多关系。
2. 附件要素必须且只能属于一个附件类型。
3. 删除配置项和清理规则关联必须处于同一数据库事务。
4. 规则列表、统计与状态更新应读到一致的数据。
5. 所有写操作记录操作者、时间、变更前后内容，便于决标审批审计。
6. `endpoint` 必须经过内部路径白名单校验，不能直接作为服务端任意网络请求地址。
