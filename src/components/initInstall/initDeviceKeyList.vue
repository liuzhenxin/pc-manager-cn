<template>
    <div>
        <div>
            <el-table style="height:400px" ref="symmetricTable" :data="deviceKeyList" v-loading="loading"
                :span-method="objectSpanMethod" tooltip-effect="dark" :header-cell-style="{
                    'text-align': 'center',
                    'color': '#333',
                    'font-size': '14px',
                }" :cell-style="{ 'text-align': 'center' }" border stripe>
                <el-table-column label="索引">1</el-table-column>
                <el-table-column label="用途">
                    <template slot-scope="scope">
                        <span v-if="scope.row.SDFE_USK_DEV == undefined && scope.row.SDFE_UEK_DEV == undefined">对称密钥</span>
                        <span v-else-if="scope.row.SDFE_USK_DEV == undefined">加密</span>
                        <span v-else-if="scope.row.SDFE_UEK_DEV == undefined">签名</span>
                    </template>
                </el-table-column>
                <el-table-column label="密钥长度">
                    <template slot-scope="scope">
                        <span v-if="scope.row.SDFE_USK_DEV == undefined && scope.row.SDFE_UEK_DEV == undefined">
                            <span v-if="scope.row.UIKeyLen_enc == 0">-</span>
                            <span v-else>{{ scope.row.UIKeyLen_enc }}</span>
                        </span>
                        <span v-else-if="scope.row.SDFE_USK_DEV == undefined">
                            <span v-if="!scope.row.encImported"></span>
                            <span v-else>{{ scope.row.UIKeyLen_enc }}</span>
                        </span>
                        <span v-else-if="scope.row.SDFE_UEK_DEV == undefined">
                            <span v-if="scope.row.UIKeyLen_sig == 0">-</span>
                            <span v-else>{{ scope.row.UIKeyLen_sig }}</span>
                        </span>
                    </template>
                </el-table-column>
                <el-table-column label="操作" width="220">
                    <template slot-scope="scope">
                        <div v-if="!isInit && scope.row.SDFE_USK_DEV == undefined && scope.row.SDFE_UEK_DEV != undefined" style="text-align:left">
                            <el-button :disabled="scope.row.UIKeyLen_sig == 0" @click.native.stop="encKeyRequest(scope.row)"
                                type="text" size="mini" class="el-icon-plus" style="color: #409EFF">生成请求</el-button>
                            <el-button :disabled="scope.row.UIKeyLen_sig == 0" @click.native.stop="importEnc(scope.row)"
                                type="text" size="mini" class="el-icon-plus" style="color: #409EFF">导入</el-button>
                        </div>
                    </template>
                </el-table-column>
                <div slot="empty" style="display: inline-grid; margin-bottom: 50px">
                    <img style="width: 300px; margin-top: 5px" src="../../../public/img/noList.jpg" />
                    <p style="font-size: 14px; margin: 0; line-height: 30px"></p>
                </div>
            </el-table>
        </div>
        <el-dialog title="加密密钥导入" :visible.sync="importEncDialog" width="65%">
            <el-form label-position="right" label-width="21%" style="margin-bottom:20px">
                <el-row :gutter="20">
                    <el-col :span="12" :offset="6" style="margin-top:20px;">
                        <el-form-item label="加密密钥:" label-width="30%">
                            <el-upload action="" class="upload-demo" :show-file-list="true" :on-remove="handleRemove"
                                :on-exceed="handleExceed" :on-change="changeFile" :file-list="fileList" :limit="1"
                                :auto-upload="false">
                                <el-button slot="trigger" icon="el-icon-plus" plain size="mini"
                                    type="primary">选择加密密钥文件</el-button>
                            </el-upload>
                        </el-form-item>
                    </el-col>
                    <el-col :span="12" :offset="6" style="margin-top:20px">
                        <el-form-item label="私钥访问控制码:" label-width="30%">
                            <el-input v-model="formKey.pucPassword" type="password" placeholder="请输入私钥访问控制码"></el-input>
                        </el-form-item>
                    </el-col>
                    <el-col :span="12" :offset="6" style="margin-top:20px">
                        <el-form-item label="确认私钥访问控制码:" label-width="30%">
                            <el-input v-model="formKey.pucPassword1" type="password" placeholder="请输入确认私钥访问控制码"></el-input>
                        </el-form-item>
                    </el-col>
                    <el-col :span="12" :offset="6">
                        <el-form-item label-width="10%" style="margin-top:35px;margin-left:30%;">
                            <el-button size="mini" type="primary" @click="openPin()" style="margin-bottom:20px">确定</el-button>
                        </el-form-item>
                    </el-col>
                </el-row>
            </el-form>
        </el-dialog>
    </div>
</template>
<script>
export default {
    props: {
        Refresh: {
            type: String
        },
        isInit: {
            type: Boolean,
            default: true
        }
    },
    data() {
        return {
            loading: false,
            pageNow: 1,
            pageSize: 10,
            deviceKeyList: [],
            keyTypeStr: "",
            importEncDialog: false,
            fileList: [],
            formKey: {
                KeyIndex: 1,
                encKey_base64: "",
                pucPassword: "",
                pucPassword1: ""
            }
        }
    },
    created() {
        this.getKeyState()
    },
    methods: {
        getKeyState() {
            this.loading = true
            this.deviceKeyList = []
            this.$emit("keyAllNum", 0)
            this.$commonJs
                .getMethodData(this.$url.HSMInitGetKeyStateByDevType, "POST", {
                    // keynum *密钥个数
                    keyNum: this.pageSize,
                    pageNum: this.pageNow,
                    type: "dev"
                })
                .then((res) => {
                    if (res.data.code == 100000) {
                        // this.deviceKeyList = res.data.data
                        const dataList = res.data.data || []
                        const visibleDataList = dataList.filter(
                            (element) => element.sig_bits != 0 || element.enc_bits != 0
                        )
                        const importedIndexes = this.getImportedIndexes()
                        // this.deviceKeyList = res.data.data;
                        visibleDataList.forEach((element) => {
                            const encImported = importedIndexes.includes(element.index)
                            this.deviceKeyList.push(
                                {
                                    KeyIndex: element.index,
                                    KeyType: element.type,
                                    SDFE_USK_DEV: element.sig_state,
                                    UIKeyLen_sig: element.sig_bits
                                },
                                {
                                    KeyIndex: element.index,
                                    KeyType: element.type,
                                    SDFE_UEK_DEV: element.enc_state,
                                    UIKeyLen_enc: element.enc_bits,
                                    UIKeyLen_sig: element.sig_bits,
                                    encImported: encImported
                                }
                            )
                        })
                        const completedKeyNum = visibleDataList.filter(
                            (element) => this.isInit ? element.sig_bits != 0 : element.sig_bits != 0 &&
                                element.enc_bits != 0 &&
                                importedIndexes.includes(element.index)
                        ).length
                        this.$emit("keyAllNum", completedKeyNum)
                    } else if (res.data.code != 800000) {
                        //this.$message.error(res.data.msg)
                    }
                    this.loading = false
                })
                .catch(() => {
                    this.loading = false
                })
        },

        encKeyRequest(row) {
            const url = this.isInit ? this.$url.HSMInitDevEncKeyRequest : this.$url.EncKeyRequest
            const data = this.isInit
                ? { uiKeyIndex: row.KeyIndex }
                : { type: "dev", uiKeyIndex: row.KeyIndex }
            this.$confirm("是否确定生成加密密钥请求?", "提示", {
                confirmButtonText: "确定",
                cancelButtonText: "取消",
                type: "warning"
            }).then(() => {
                this.loading = true
                this.$commonJs.getMethodData(url, "POST", data).then((res) => {
                    this.loading = false
                    if (res.data.code == 100000) {
                        this.$message.success("生成请求成功.")
                        const link = document.createElement("a")
                        const blob = new Blob([res.data.data], { type: "text/plain" })
                        link.style.display = "none"
                        link.href = window.URL.createObjectURL(blob)
                        link.download = "request.dad"
                        link.click()
                        window.URL.revokeObjectURL(link.href)
                    } else if (res.data.code != 800000) {
                        this.$message.error(res.data.msg)
                    }
                })
            }).catch(() => {})
        },
        importEnc(row) {
            this.formKey.KeyIndex = row.KeyIndex
            this.fileList = []
            this.formKey.encKey_base64 = ""
            this.formKey.pucPassword = ""
            this.formKey.pucPassword1 = ""
            this.importEncDialog = true
        },
        openPin() {
            if (this.formKey.encKey_base64 == "") {
                this.$message.error("请上传文件！")
                return
            }
            if (this.formKey.pucPassword == "") {
                this.$message.error("请输入私钥访问控制码！")
                return
            }
            if (this.formKey.pucPassword != this.formKey.pucPassword1) {
                this.$message.error("两次输入的私钥访问控制码不一致！")
                return
            }
            const url = this.isInit ? this.$url.HSMInitDevEncKeyImport : this.$url.EncKeyImport
            const data = this.isInit
                ? {
                    uiKeyIndex: this.formKey.KeyIndex,
                    encPucPassword: this.formKey.pucPassword,
                    reqb64: this.formKey.encKey_base64
                }
                : {
                    type: "dev",
                    uiKeyIndex: this.formKey.KeyIndex,
                    encPucPassword: this.formKey.pucPassword,
                    reqb64: this.formKey.encKey_base64
                }
            this.$confirm("确定导入加密密钥?", "提示", {
                confirmButtonText: "确定",
                cancelButtonText: "取消",
                type: "warning"
            }).then(() => {
                this.loading = true
                this.$commonJs.getMethodData(url, "POST", data).then((res) => {
                    this.loading = false
                    if (res.data.code == 100000) {
                        this.$message.success("导入成功.")
                        const importedIndexes = this.getImportedIndexes()
                        if (!importedIndexes.includes(this.formKey.KeyIndex)) {
                            importedIndexes.push(this.formKey.KeyIndex)
                            window.localStorage.setItem(
                                "initDeviceEncKeyImportedIndexes",
                                JSON.stringify(importedIndexes)
                            )
                        }
                        this.importEncDialog = false
                        this.getKeyState()
                    } else if (res.data.code != 800000) {
                        this.$message.error(res.data.msg)
                    }
                })
            }).catch(() => {})
        },
        changeFile(file, fileList) {
            this.fileList = fileList
            const reader = new FileReader()
            reader.readAsText(fileList[0].raw, "UTF-8")
            reader.onload = (evt) => {
                this.formKey.encKey_base64 = evt.target.result
            }
        },
        handleRemove() {
            this.fileList = []
            this.formKey.encKey_base64 = ""
        },
        handleExceed() {
            this.$message.error("只能上传一个文件!")
        },
        getImportedIndexes() {
            try {
                return JSON.parse(
                    window.localStorage.getItem("initDeviceEncKeyImportedIndexes") || "[]"
                )
            } catch (error) {
                return []
            }
        },
        objectSpanMethod({ row, column, rowIndex, columnIndex }) {
            if (this.keyType != 3) {
                if (columnIndex === 0) {
                    if (rowIndex % 2 === 0) {
                        return {
                            rowspan: 2,
                            colspan: 1
                        }
                    } else {
                        return {
                            rowspan: 0,
                            colspan: 0
                        }
                    }
                }
            }
        }
    }
}
</script>
<style lang="less" scoped></style>
