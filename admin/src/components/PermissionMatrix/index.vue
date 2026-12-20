<template>
  <div class="bw-perm-matrix">
    <table class="bw-perm-table">
      <thead>
        <tr>
          <th class="bw-perm-table__module">Module</th>
          <th v-for="action in allActions" :key="action" class="bw-perm-table__action">
            <button
              v-if="!readonly"
              type="button"
              class="bw-col-toggle"
              @click="toggleColumn(action)"
            >
              {{ action }}
            </button>
            <span v-else>{{ action }}</span>
          </th>
          <th v-if="!readonly" class="bw-perm-table__all">All</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="mod in modules" :key="mod.key">
          <td class="bw-perm-table__module">
            <strong>{{ mod.label }}</strong>
            <small>{{ mod.description }}</small>
          </td>
          <td v-for="action in allActions" :key="action" class="bw-perm-table__action">
            <template v-if="mod.actions.includes(action)">
              <input
                type="checkbox"
                class="bw-perm-check"
                :checked="has(mod.key, action)"
                :disabled="readonly"
                @change="toggleCell(mod.key, action)"
              />
            </template>
            <span v-else class="bw-perm-na">—</span>
          </td>
          <td v-if="!readonly" class="bw-perm-table__all">
            <input
              type="checkbox"
              class="bw-perm-check"
              :checked="isRowFull(mod)"
              @change="toggleRow(mod)"
            />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
export interface PermModuleMeta {
  key: string
  label: string
  description: string
  actions: string[]
}

defineOptions({ name: 'PermissionMatrix' })

const props = withDefaults(
  defineProps<{
    modules: PermModuleMeta[]
    modelValue: Record<string, string[]>
    readonly?: boolean
  }>(),
  { readonly: false }
)

const emit = defineEmits<{
  'update:modelValue': [value: Record<string, string[]>]
}>()

const allActions = ['view', 'create', 'edit', 'delete', 'export', 'approve']

function has(modKey: string, action: string): boolean {
  return Array.isArray(props.modelValue?.[modKey]) && props.modelValue[modKey].includes(action)
}

function isRowFull(mod: PermModuleMeta): boolean {
  return mod.actions.every((a) => has(mod.key, a))
}

function emitClone(next: Record<string, string[]>) {
  emit('update:modelValue', next)
}

function toggleCell(modKey: string, action: string) {
  if (props.readonly) return
  const next: Record<string, string[]> = { ...props.modelValue }
  const current = new Set(next[modKey] || [])
  if (current.has(action)) current.delete(action)
  else {
    current.add(action)
    // Auto-grant 'view' when granting any mutating operation on a module
    if (action !== 'view') current.add('view')
  }
  next[modKey] = [...current]
  emitClone(next)
}

function toggleRow(mod: PermModuleMeta) {
  if (props.readonly) return
  const next: Record<string, string[]> = { ...props.modelValue }
  next[mod.key] = isRowFull(mod) ? [] : [...mod.actions]
  emitClone(next)
}

function toggleColumn(action: string) {
  if (props.readonly) return
  const eligible = props.modules.filter((m) => m.actions.includes(action))
  const allChecked = eligible.every((m) => has(m.key, action))
  const next: Record<string, string[]> = { ...props.modelValue }
  for (const mod of eligible) {
    const s = new Set(next[mod.key] || [])
    if (allChecked) s.delete(action)
    else {
      s.add(action)
      if (action !== 'view') s.add('view')
    }
    next[mod.key] = [...s]
  }
  emitClone(next)
}
</script>

<style scoped lang="scss">
.bw-perm-matrix {
  overflow-x: auto;
  border: 1px solid var(--bw-border);
  border-radius: 8px;
}

.bw-perm-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 680px;
}

.bw-perm-table th,
.bw-perm-table td {
  padding: 11px 12px;
  border-bottom: 1px solid var(--bw-border-light);
  border-right: 1px solid var(--bw-border-light);
}

.bw-perm-table th:last-child,
.bw-perm-table td:last-child {
  border-right: 0;
}

.bw-perm-table tr:last-child td {
  border-bottom: 0;
}

.bw-perm-table thead th {
  background: #f5f3ec;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #3f4b42;
}

.bw-perm-table__module {
  text-align: left;
  min-width: 220px;

  strong { display: block; font-size: 13.5px; color: var(--bw-ink); }
  small { display: block; font-size: 11.5px; color: var(--bw-muted); font-weight: 400; margin-top: 2px; }
}

.bw-perm-table__action,
.bw-perm-table__all {
  text-align: center;
  width: 88px;
}

.bw-col-toggle {
  background: transparent;
  border: 0;
  font: inherit;
  text-transform: uppercase;
  color: var(--bw-primary);
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 4px;

  &:hover { background: var(--bw-primary-soft); }
}

.bw-perm-check {
  width: 17px;
  height: 17px;
  accent-color: var(--bw-primary);
  cursor: pointer;

  &:disabled { cursor: not-allowed; opacity: 0.6; }
}

.bw-perm-na {
  color: #c2c8be;
}
</style>
