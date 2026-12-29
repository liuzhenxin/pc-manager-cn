<template>
    <div class="navItem">
        <el-card>
            <el-row>
                <el-col :span="14">
                    <div class="boxStyle" style="margin-top:20px">已关联应用、证书申请或归档证书的密钥受保护。销毁前须由管理员二次确认。</div>
                </el-col>
                <el-col :span="10"><keyLogo :isMakeKey="1" /></el-col>
            </el-row>
            <div style="margin:24px 0 10px">
                <el-radio-group v-model="type" :disabled="busy" @change="firstPage">
                    <el-radio label="mldsa">ML-DSA 签名</el-radio>
                    <el-radio label="mlkem">ML-KEM 封装</el-radio>
                </el-radio-group>
                <el-button style="margin-left:24px" type="primary" size="mini" icon="el-icon-plus"
                    :disabled="!total || busy || !!error" @click="openForm()">批量生成</el-button>
                <el-button type="danger" plain size="mini" icon="el-icon-delete"
                    :disabled="busy || !!error || !selected.length" @click="destroyKeys(selected)">
                    批量销毁{{ selected.length ? '（' + selected.length + '）' : '' }}
                </el-button>
                <el-button size="mini" icon="el-icon-refresh" :disabled="busy" @click="load">刷新</el-button>
            </div>
        </el-card>
        <el-card v-loading="busy" :element-loading-text="deleteProgress">
            <el-alert v-if="result" :title="result" :type="resultType" show-icon style="margin-bottom:12px" @close="result = ''" />
            <el-alert v-if="error" :title="error" type="error" :closable="false" />
            <el-alert v-if="type === 'mlkem'" type="warning" :closable="false" show-icon
                title="系统无法识别外部保存的历史数字信封。销毁前请确认不再需要用这些密钥解封。" />
            <el-table :data="rows" border stripe :header-cell-style="header" :cell-style="{ textAlign: 'center' }"
                @selection-change="selected = $event">
                <el-table-column type="selection" width="55" align="center" :selectable="canSelect" />
                <el-table-column label="索引" prop="index" />
                <el-table-column label="用途">
                    <template slot-scope="scope">{{ scope.row.type === 'mldsa' ? '签名' : '密钥封装' }}</template>
                </el-table-column>
                <el-table-column label="参数集">
                    <template slot-scope="scope">{{ labels[scope.row.sig_bits] || '—' }}</template>
                </el-table-column>
                <el-table-column label="状态">
                    <template slot-scope="scope">{{ scope.row.sig_state ? '已生成' : '空闲' }}</template>
                </el-table-column>
                <el-table-column label="关联应用" width="100">
                    <template slot-scope="scope">{{ scope.row.usage.applications || '—' }}</template>
                </el-table-column>
                <el-table-column label="证书依赖" min-width="180">
                    <template slot-scope="{ row }">
                        <span v-if="!row.protected">无关联</span>
                        <span v-else>
                            <el-tag size="mini" type="warning">受保护</el-tag>
                            {{ usageSummary(row.usage) }}
                        </span>
                    </template>
                </el-table-column>
                <el-table-column label="操作">
                    <template slot-scope="scope">
                        <el-button v-if="scope.row.protected" disabled type="text" icon="el-icon-lock">已锁定</el-button>
                        <el-button v-else-if="scope.row.sig_state === 0" :disabled="busy" type="text" icon="el-icon-plus" @click="openForm(scope.row)">生成</el-button>
                        <el-button v-else :disabled="!canSelect(scope.row)" type="text" icon="el-icon-delete" style="color:#c53030" @click="destroyKey(scope.row)">销毁</el-button>
                    </template>
                </el-table-column>
            </el-table>
            <el-pagination :disabled="busy" :current-page="page" :page-sizes="[10,20,50]" :page-size="size" :total="total"
                layout="total, sizes, prev, pager, next, jumper" @size-change="resize" @current-change="changePage" />
        </el-card>
        <el-dialog :title="batch ? '批量生成抗量子密钥' : '生成抗量子密钥'" :visible.sync="visible" width="560px"
            :close-on-click-modal="false" :close-on-press-escape="!busy" :show-close="!busy">
            <el-form :disabled="busy" label-width="92px" @submit.native.prevent>
                <el-form-item label="存储方式"><span>原厂兼容</span></el-form-item>
                <el-form-item :label="batch ? '索引范围' : '索引'">
                    <span v-if="!batch">{{ start }}</span>
                    <template v-else>
                        <el-input-number v-model="start" aria-label="起始索引" size="small" :min="1" :max="total" :precision="0" @change="syncEnd" />
                        至
                        <el-input-number v-model="end" aria-label="结束索引" size="small" :min="start || 1" :max="total" :precision="0" />
                        <span style="margin-left:8px">共 {{ count }} 把</span>
                    </template>
                </el-form-item>
                <el-form-item label="参数集">
                    <el-radio-group v-model="bits">
                        <el-radio v-for="item in choices" :key="item" :label="item" style="margin-right:12px">{{ labels[item] }}</el-radio>
                    </el-radio-group>
                </el-form-item>
                <el-alert type="warning" :closable="false" show-icon
                    title="原厂格式使用固定访问码，私钥文件未加密。"
                    :description="batch ? '整段索引必须空闲。生成中断时，已生成的密钥会保留。' : ''" />
            </el-form>
            <div v-if="progress" role="status" aria-live="polite" style="margin-top:16px">
                {{ progress }}
                <el-progress v-if="batch" :percentage="Math.floor(completed * 100 / count)" />
            </div>
            <span slot="footer">
                <el-button :disabled="busy" @click="visible=false">取消</el-button>
                <el-button type="primary" :disabled="!count" :loading="busy" @click="generate">
                    {{ batch ? '批量生成' : '生成' }}
                </el-button>
            </span>
        </el-dialog>
    </div>
</template>

<script>
import keyLogo from './keyLogo.vue'

export default {
  components: { keyLogo },
  data () {
    return {
      type: 'mldsa',
      page: 1,
      size: 10,
      total: 0,
      rows: [],
      selected: [],
      deleting: false,
      deleteProgress: '',
      busy: false,
      error: '',
      visible: false,
      batch: false,
      start: 1,
      end: 1,
      bits: 2560,
      requestId: 0,
      progress: '',
      completed: 0,
      result: '',
      resultType: 'success',
      labels: {
        2560: 'ML-DSA-44',
        3168: 'ML-DSA-65',
        4896: 'ML-DSA-87',
        512: 'ML-KEM-512',
        768: 'ML-KEM-768',
        1024: 'ML-KEM-1024'
      },
      header: { textAlign: 'center', color: '#333', fontSize: '14px' }
    }
  },
  computed: {
    count () {
      if (!Number.isInteger(this.start) || this.start < 1 || this.start > this.total) return 0
      if (!this.batch) return 1
      if (!Number.isInteger(this.end) || this.end > this.total || this.end < this.start) return 0
      return this.end - this.start + 1
    },
    choices () { return this.type === 'mldsa' ? [2560, 3168, 4896] : [512, 768, 1024] }
  },
  created () { this.load() },
  beforeRouteLeave (to, from, next) {
    if (this.deleting || (this.visible && this.busy)) {
      this.$message.warning('请等待本次密钥操作完成')
      next(false)
    } else next()
  },
  deactivated () {
    this.requestId++
    this.busy = false
    this.visible = false
    this.deleting = false
    this.selected = []
    this.rows = []
  },
  activated () {
    if (!this.busy && !this.rows.length) this.load()
  },
  beforeDestroy () { this.deleting = false },
  methods: {
    async post (url, fields) {
      const response = await this.$http.post(url, new URLSearchParams(fields), { timeout: 90000 })
      if (Number(response.data.code) !== 100000) throw new Error(response.data.msg || '操作失败，请核对设备权限和密钥状态')
      return response.data.data
    },
    usageSummary (usage) {
      return [
        usage.appCerts && '应用证书及申请 ' + usage.appCerts,
        usage.userCerts && '用户证书 ' + usage.userCerts,
        usage.archives && '归档 ' + usage.archives
      ].filter(Boolean).join('、')
    },
    async getUsage (type, start, end) {
      const usage = await this.post(this.$url.PqcUsage, { type, start, end })
      const fields = ['applications', 'appCerts', 'userCerts', 'archives']
      if (!Array.isArray(usage) || usage.length !== end - start + 1 ||
          !usage.every((item, i) => item && item.type === type && item.index === start + i &&
            fields.every(key => Number.isInteger(item[key]) && item[key] >= 0))) {
        throw new Error('无法确认应用及证书依赖，操作已停止，请刷新后重试')
      }
      return usage.map(item => ({ usage: item, protected: fields.some(key => item[key] > 0) }))
    },
    async pageRows (type, pageNum, keyNum) {
      const start = (pageNum - 1) * keyNum + 1
      const end = Math.min(this.total, start + keyNum - 1)
      const [rows, usage] = await Promise.all([
        this.post(this.$url.GetKeyStateByType, { type, pageNum, keyNum }),
        this.getUsage(type, start, end)
      ])
      if (!Array.isArray(rows) || rows.length !== usage.length ||
          !rows.every((row, i) => row && row.type === type && row.index === start + i)) {
        throw new Error('密钥状态与索引不一致，请刷新后重试')
      }
      return rows.map((row, i) => ({ ...row, ...usage[i] }))
    },
    firstPage () { this.result = ''; this.page = 1; this.load() },
    resize (size) { this.size = size; this.firstPage() },
    changePage (page) { this.page = page; this.load() },
    async load () {
      const id = ++this.requestId
      this.busy = true
      this.error = ''
      this.rows = []
      this.selected = []
      try {
        const conf = await this.post(this.$url.DeviceConfGet, {})
        if (id !== this.requestId) return
        this.total = Number(conf && conf.mldsa_num)
        if (!Number.isSafeInteger(this.total) || this.total < 1) throw new Error('未获取到抗量子密钥容量')
        const rows = await this.pageRows(this.type, this.page, this.size)
        if (id === this.requestId) this.rows = rows
      } catch (err) {
        if (id === this.requestId) this.error = err.message || '密钥状态与依赖查询失败，请刷新后重试'
      } finally {
        if (id === this.requestId) this.busy = false
      }
    },
    syncEnd () {
      if (!this.end || this.start > this.end) this.end = this.start
    },
    openForm (row) {
      if (this.busy || this.error || (row && (row.protected !== false || row.sig_state !== 0))) return
      this.batch = !row
      this.start = row ? row.index : (this.page - 1) * this.size + 1
      this.end = this.start
      this.bits = this.choices[0]
      this.completed = 0
      this.progress = ''
      this.visible = true
    },
    async checkRange (type, start, end) {
      const keyNum = 10
      for (let pageNum = Math.ceil(start / keyNum); pageNum <= Math.ceil(end / keyNum); pageNum++) {
        const rows = await this.pageRows(type, pageNum, keyNum)
        const first = Math.max(start, (pageNum - 1) * keyNum + 1)
        for (let index = first; index <= Math.min(end, pageNum * keyNum); index++) {
          const row = Array.isArray(rows) && rows.find(item => item.index === index && item.type === type)
          if (row && row.protected) throw new Error('索引 ' + index + ' 已关联应用或证书')
          if (row && row.sig_state === 1) throw new Error('索引 ' + index + ' 已占用，请重新选择范围')
          if (!row || row.sig_state !== 0 || row.sig_bits !== 0) throw new Error('无法确认索引 ' + index + ' 的状态')
        }
      }
    },
    async generate () {
      if (this.busy || !this.visible) return
      const { type, start, bits, count, batch } = this
      if (!count || !this.choices.includes(bits)) return this.$message.error('请选择有效的索引和参数集')
      const end = start + count - 1
      const range = start === end ? String(start) : start + ' 至 ' + end
      const name = this.labels[bits] + '，索引 ' + range + '，共 ' + count + ' 把'
      this.busy = true
      let current = 0
      try {
        await this.$confirm(name + '。原厂格式使用固定访问码，私钥文件未加密。确认生成？',
          '确认原厂兼容模式', { type: 'warning', confirmButtonText: '接受并生成', cancelButtonText: '取消', closeOnClickModal: false })
        if (!this.visible) return
        this.result = ''
        this.completed = 0
        if (batch) {
          this.progress = '正在检查索引 ' + range
          await this.checkRange(type, start, end)
        }
        const url = this.$url.GenerateVendorPqcKey
        for (let index = start; index <= end; index++) {
          if (!this.visible) throw new Error('页面已关闭，已停止后续生成')
          current = index
          this.progress = '正在生成索引 ' + index + '，已完成 ' + this.completed + ' / ' + count
          await this.post(url, { type, uiKeyIndex: index, uiKeyBits: bits, acceptVendorStorage: true })
          this.completed++
        }
        this.resultType = 'success'
        this.result = '已生成 ' + name
        this.page = Math.ceil(start / this.size)
      } catch (err) {
        if (!this.progress && (err === 'cancel' || err === 'close')) return
        this.resultType = 'error'
        const reason = (err && err.message) || '请求未完成'
        this.result = current
          ? '已确认生成 ' + this.completed + ' / ' + count + ' 把。请先核对索引 ' + current + ' 再重试。' + reason
          : '未开始生成。' + reason
        this.page = Math.ceil((current || start) / this.size)
      } finally {
        this.busy = false
        if (this.progress) {
          this.visible = false
          this.progress = ''
          await this.load()
        }
      }
    },
    canSelect (row) {
      return !this.busy && !this.error && row.protected === false && row.type === this.type && row.sig_state === 1 &&
        this.choices.includes(row.sig_bits) && Number.isInteger(row.index) && row.index > 0 && row.index <= this.total
    },
    destroyKey (row) {
      return this.destroyKeys([row])
    },
    indexList (indices) {
      const parts = []
      for (let i = 0; i < indices.length; i++) {
        const start = indices[i]
        while (i + 1 < indices.length && indices[i + 1] === indices[i] + 1) i++
        if (indices[i] > start + 1) parts.push(start + '-' + indices[i])
        else if (indices[i] > start) parts.push(start, indices[i])
        else parts.push(start)
      }
      return parts.join(',')
    },
    async destroyKeys (rows) {
      if (this.busy || this.error || !rows.length) return
      if (new Set(rows.map(row => row.index)).size !== rows.length ||
        rows.some(row => !this.rows.includes(row) || !this.canSelect(row))) {
        return this.$message.error('选择已失效，请刷新后重新勾选')
      }
      // 固定确认时的目标，后续请求不再从表格读取选择。
      const targets = rows.map(row => ({
        type: row.type,
        uiKeyIndex: row.index,
        uiKeyBits: row.sig_bits
      })).sort((a, b) => a.uiKeyIndex - b.uiKeyIndex)
      const count = targets.length
      const batch = count > 1
      const family = this.type === 'mldsa' ? 'ML-DSA' : 'ML-KEM'
      const describe = t => this.labels[t.uiKeyBits] + '/' + t.uiKeyIndex
      const name = batch ? family + '/' + this.indexList(targets.map(t => t.uiKeyIndex)) : describe(targets[0])
      const h = this.$createElement
      const summary = () => h('div', { style: { maxHeight: '150px', overflowY: 'auto', margin: '8px 0', wordBreak: 'break-word' } },
        this.choices.map(bits => {
          const indices = targets.filter(t => t.uiKeyBits === bits).map(t => t.uiKeyIndex)
          return indices.length ? h('div', [h('b', this.labels[bits]), '　索引 ' + indices.join('、')]) : null
        }))
      const options = { type: 'warning', closeOnClickModal: false, cancelButtonText: '取消' }
      const ready = []
      const completed = []
      let current = null
      let refresh = false
      this.busy = true
      this.deleting = true
      try {
        const warning = batch
          ? h('div', [
            h('b', '将永久销毁以下 ' + count + ' 把密钥'),
            summary(),
            h('div', '操作无法撤销。遇到异常时将停止，已销毁的密钥无法恢复。')
          ])
          : '将永久销毁 ' + describe(targets[0]) + '。依赖该密钥的业务可能中断，此操作无法撤销。'
        await this.$confirm(warning, batch ? '确认批量销毁' : '确认销毁密钥', {
          ...options, confirmButtonText: '继续核对'
        })
        const deadline = Date.now() + 120000
        const checkActive = () => {
          if (!this.deleting || Date.now() >= deadline) throw new Error('确认已失效，请刷新后重新选择')
        }
        for (const target of targets) {
          checkActive()
          this.deleteProgress = '正在核对 ' + describe(target)
          const check = await this.post(this.$url.PreparePqcDelete, target)
          if (!check || check.confirmation !== describe(target) || !check.challenge || !check.fingerprint) {
            throw new Error(describe(target) + ' 信息已变化，请刷新后重试')
          }
          ready.push({ ...target, challenge: check.challenge, confirmation: check.confirmation })
        }
        checkActive()
        this.deleteProgress = ''
        const message = h('div', [
          batch ? h('b', '已选择 ' + count + ' 把密钥，请再次核对') : null,
          batch ? summary() : null,
          h('div', '请在 2 分钟内输入下方完整内容，区分大小写。'),
          h('strong', {
            style: {
              display: 'block',
              marginTop: '10px',
              padding: '10px 8px',
              border: '1px solid #f6c7bf',
              borderRadius: '4px',
              backgroundColor: '#fff5f3',
              color: '#a6271b',
              fontFamily: 'monospace',
              fontSize: '22px',
              lineHeight: '28px',
              textAlign: 'center',
              whiteSpace: batch ? 'normal' : 'nowrap',
              overflowWrap: 'anywhere',
              userSelect: 'all'
            }
          }, name)
        ])
        const input = await this.$prompt(message, batch ? '二次确认批量销毁' : '二次确认销毁', {
          ...options,
          confirmButtonText: batch ? '永久销毁 ' + count + ' 把' : '永久销毁',
          confirmButtonClass: 'el-button--danger',
          inputPlaceholder: '请输入上方高亮内容',
          inputValidator: value => value === name || (batch ? '请完整输入上方高亮内容' : '请输入 ' + name)
        })
        if (input.value !== name) return
        checkActive()
        this.deleteProgress = '正在复核应用及证书依赖'
        const first = targets[0].uiKeyIndex
        const usage = await this.getUsage(targets[0].type, first, targets[count - 1].uiKeyIndex)
        const bound = targets.find(t => usage[t.uiKeyIndex - first].protected)
        if (bound) throw new Error(describe(bound) + ' 已关联应用或证书，本次未执行销毁')
        refresh = true
        this.result = ''
        for (const item of ready) {
          checkActive()
          current = item
          this.deleteProgress = '正在销毁 ' + describe(item) + '，已完成 ' + completed.length + ' / ' + count
          await this.post(this.$url.ConfirmPqcDelete, item)
          completed.push(item.uiKeyIndex)
          current = null
        }
        if (batch) {
          this.resultType = 'success'
          this.result = '已销毁 ' + count + ' 把 ' + family + ' 密钥，索引 ' + completed.join('、')
        } else this.$message.success(name + ' 已销毁')
      } catch (err) {
        if (!refresh && (err === 'cancel' || err === 'close')) return
        refresh = true
        this.resultType = 'error'
        const done = completed.length ? '已确认销毁索引 ' + completed.join('、') + '。' : ''
        const pending = current ? '请刷新核对 ' + describe(current) + ' 的状态。' : ''
        const remaining = count - completed.length - (current ? 1 : 0)
        this.result = done + pending + (remaining ? '另有 ' + remaining + ' 把未提交销毁。' : '') +
          ((err && err.message) || '操作未完成，请核对密钥状态')
      } finally {
        this.deleting = false
        this.deleteProgress = ''
        this.busy = false
        if (refresh) await this.load()
      }
    }
  }
}
</script>
<style lang="less" scoped>
.boxStyle {
    line-height: 32px;
    border-left: 3px solid #4f7be2;
    padding-left: 10px;
    color: #e6a23c;
}
</style>
