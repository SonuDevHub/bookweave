<template>
  <div class="business-data-table">
    <el-table
      v-loading="loading"
      :data="data"
      class="business-table"
      style="width: 100%"
      v-bind="$attrs"
    >
      <el-table-column
        v-if="showIndexColumn"
        :label="indexColumnLabel"
        type="index"
        :index="indexMethod"
        width="64"
        align="center"
      />

      <el-table-column
        v-for="(col, idx) in columns"
        :key="col.key || col.prop || col.slot || idx"
        :label="col.label"
        :prop="col.prop"
        :width="col.width"
        :min-width="col.minWidth"
        :align="col.align || 'center'"
        :header-align="col.headerAlign || col.align || 'center'"
        :show-overflow-tooltip="col.showOverflowTooltip !== undefined ? col.showOverflowTooltip : col.slot !== 'actions'"
      >
        <template #default="scope">
          <slot v-if="col.slot" :name="col.slot" :row="scope.row" :$index="scope.$index" />
          <span v-else-if="col.formatter" class="bw-cell-ellipsis" :title="col.formatter(scope.row, scope.$index)">
            {{ col.formatter(scope.row, scope.$index) }}
          </span>
          <span v-else class="bw-cell-ellipsis" :title="resolveTooltip(scope.row, col.prop)">
            {{ resolveCell(scope.row, col.prop) }}
          </span>
        </template>
      </el-table-column>

      <slot />

      <template #empty>
        <slot name="empty">
          <span class="bw-muted">No records found.</span>
        </slot>
      </template>
    </el-table>

    <footer v-if="showPagination && total > 0 && total > pageSize" class="business-pagination">
      <span class="bw-tabular">
        Showing {{ startRow }}–{{ endRow }} of {{ total }}
      </span>
      <el-pagination
        :current-page="currentPage"
        :page-size="pageSize"
        :page-sizes="[7, 10, 20, 30, 50]"
        :total="total"
        :layout="paginationLayout"
        background
        @current-change="$emit('current-change', $event)"
        @size-change="$emit('size-change', $event)"
      />
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export interface TableColumnDef {
  key?: string
  label: string
  prop?: string
  slot?: string
  width?: number | string
  minWidth?: number | string
  align?: 'left' | 'center' | 'right'
  headerAlign?: 'left' | 'center' | 'right'
  showOverflowTooltip?: boolean
  formatter?: (row: any, index: number) => string
}

defineOptions({ name: 'DataTable', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    data: any[]
    columns: TableColumnDef[]
    loading?: boolean
    showIndexColumn?: boolean
    indexColumnLabel?: string
    showPagination?: boolean
    currentPage?: number
    pageSize?: number
    total?: number
    paginationLayout?: string
  }>(),
  {
    loading: false,
    showIndexColumn: true,
    indexColumnLabel: 'S.N.',
    showPagination: true,
    currentPage: 1,
    pageSize: 10,
    total: 0,
    paginationLayout: 'total, sizes, prev, pager, next',
  }
)

defineEmits(['current-change', 'size-change'])

const startRow = computed(() => (props.total ? (props.currentPage - 1) * props.pageSize + 1 : 0))
const endRow = computed(() => Math.min(props.currentPage * props.pageSize, props.total))

function indexMethod(index: number) {
  return (props.currentPage - 1) * props.pageSize + index + 1
}

function resolveCell(row: any, prop?: string) {
  if (!row || !prop) return 'NA'
  const val = prop.split('.').reduce((acc, k) => (acc == null ? acc : acc[k]), row)
  return val === null || val === undefined || val === '' ? 'NA' : val
}

function resolveTooltip(row: any, prop?: string): string {
  const val = resolveCell(row, prop)
  return val === 'NA' ? '' : String(val)
}
</script>
