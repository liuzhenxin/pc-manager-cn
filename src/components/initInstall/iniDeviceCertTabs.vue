<template>
    <div v-loading="loading">
        <el-row :gutter="20">
            <el-col :span="16" style="width:100%">
                <div style="margin-top:20px;margin-bottom:20px">
                    <el-button style="margin-left:10px;width:8%" type="primary" @click="openRootImport" size="mini"
                        v-if="certType == '1'">导入根证书</el-button>
                    <template v-if="certType != 1">
                        <el-alert title="先在设备密钥步骤生成签名密钥对，再下载一份签名证书申请（CSR）交给CA。CA按SKF 0016方式签发双证书并返回加密私钥封装文件后，一起导入。申请后请勿重新生成签名密钥。" type="info" :closable="false" style="margin-bottom:12px"></el-alert>
                        <el-button type="primary" @click="requestVisible = true" size="mini">生成证书申请（CSR）</el-button>
                        <el-button type="primary" @click="openDeviceImport" size="mini">导入双证书及加密私钥</el-button>
                    </template>
                </div>
                <el-table ref="multipleTable" style="margin-top:50px;height:400px" v-loading="loading"
                    :data="appcertData" tooltip-effect="dark" :header-cell-style="{
        'text-align': 'center',
        'color': '#333',
        'font-size': '14px',
    }" :cell-style="{ 'text-align': 'center' }" border stripe row-key="code"
                    :tree-props="{ children: 'children' }">

                    <el-table-column v-if="certType != 1" label="证书类型" width="120">
                        <template slot-scope="scope">{{ scope.row.cert_type == 'signature' ? '签名证书' : '加密证书' }}</template>
                    </el-table-column>
                    <el-table-column label="证书序列号" prop="serial_number" width="200"></el-table-column>
                    <el-table-column label="设备标识" prop="device_id"></el-table-column>
                    <el-table-column label="颁发者" prop="issuer" width="280"></el-table-column>
                    <el-table-column label="主题" prop="subject" width="280"></el-table-column>
                    <el-table-column label="算法" prop="key_algorithm" width="180"></el-table-column>
                    <el-table-column label="证书状态" prop="status" width="100">
                        <template slot-scope="scope">
                            <!-- 状态 20:启用【enabled】 10:停用【disable】 11:申请中 90:注销【revoked】 -->
                            <span style="" v-if="scope.row.status == '10'">停用</span>
                            <span style="" v-else-if="scope.row.status == '20'">启用</span>
                            <span style="" v-else-if="scope.row.status == '11'">申请中</span>
                            <span style="" v-else-if="scope.row.status == '90'">注销</span>
                        </template>
                    </el-table-column>
                    <el-table-column label="操作" width="100">
                        <template slot-scope="scope">
                            <el-button @click.native.stop="xiaZai(scope.row)" type="text" size="mini"
                                class="el-icon-upload" style="color: #1890ff;margin-left:0px">下载证书</el-button>
                        </template>
                    </el-table-column>
                    <div slot="empty" style="display: inline-grid; margin-bottom: 0px;">
                        <img style="width: 300px; margin-top: 50px" src="../../../public/img/noList.jpg" />
                        <p style="font-size: 14px; margin: 0; line-height: 30px"></p>
                    </div>
                </el-table>
            </el-col>
        </el-row>

        <el-dialog title="导入根证书" :visible.sync="rootImportVisible" width="50%" :close-on-click-modal="false">
            <el-form label-width="110px">
                <el-form-item label="设备标识">
                    <el-input v-model.trim="rootDeviceId" maxlength="32" placeholder="请输入32位设备唯一标识"></el-input>
                </el-form-item>
                <el-form-item label="根证书文件">
                    <input ref="rootCertificateFile" type="file" accept=".cer,.crt,.pem,.der" @change="chooseRootFile">
                    <div style="color:#909399;font-size:12px">支持单张PEM或DER格式自签名CA根证书，最大64KB，不包含私钥。</div>
                </el-form-item>
                <el-alert title="导入将更新当前根证书，请确认选择的证书正确。" type="warning" :closable="false"></el-alert>
            </el-form>
            <div slot="footer">
                <el-button size="mini" :disabled="rootImportLoading" @click="rootImportVisible = false">取消</el-button>
                <el-button size="mini" type="primary" :loading="rootImportLoading" @click="importRootCertificate">导入</el-button>
            </div>
        </el-dialog>

        <el-dialog title="生成设备证书申请" :visible.sync="requestVisible" width="50%" :close-on-click-modal="false">
            <el-form label-width="110px">
                <el-form-item label="证书主题">
                    <el-input v-model.trim="requestSubject" maxlength="1024" placeholder="例如 CN=设备标识,O=单位名称,C=CN"></el-input>
                </el-form-item>
                <el-alert title="使用设备索引1的现有签名密钥生成PKCS#10申请。仅将此CSR提交CA申请双证书。CA按UKey的SKF 0016方式，返回签名证书、加密证书及由此签名公钥保护的加密私钥。" type="info" :closable="false"></el-alert>
            </el-form>
            <div slot="footer">
                <el-button size="mini" :disabled="requestLoading" @click="requestVisible = false">取消</el-button>
                <el-button size="mini" type="primary" :loading="requestLoading" @click="downloadCertificateRequest">生成并下载CSR</el-button>
            </div>
        </el-dialog>
        <el-dialog title="导入双证书及加密私钥" :visible.sync="deviceImportVisible" width="50%" :close-on-click-modal="false">
            <el-form label-width="110px">
                <el-form-item label="设备标识">
                    <el-input v-model.trim="deviceImportId" maxlength="32" placeholder="请输入32位设备唯一标识"></el-input>
                </el-form-item>
                <el-form-item label="签名证书">
                    <input ref="signatureCertificateFile" type="file" accept=".cer,.crt,.pem,.der" @change="chooseDeviceFile($event, 'signature')">
                </el-form-item>
                <el-form-item label="加密证书">
                    <input ref="encryptionCertificateFile" type="file" accept=".cer,.crt,.pem,.der" @change="chooseDeviceFile($event, 'encrypt')">
                    <div style="color:#909399;font-size:12px">请同时上传两张PEM或DER证书，每张最大64KB。签名证书须匹配设备签名密钥，加密证书须匹配CA返回的加密私钥。两张证书均由当前根证书签发。</div>
                </el-form-item>
                <el-form-item label="加密私钥封装">
                    <input ref="encryptionKeyFile" type="file" @change="chooseEncryptionKey">
                    <div style="color:#909399;font-size:12px">上传CA返回的SKF 0016加密私钥封装（SM4 ECB），支持Base64文本或二进制，最大64KB。使用设备签名私钥解封后存入设备。</div>
                </el-form-item>
                <el-form-item label="私钥访问码">
                    <el-input v-model="encryptionKeyPassword" type="password" maxlength="128" autocomplete="new-password" placeholder="设置导入设备加密私钥的访问控制码"></el-input>
                </el-form-item>
                <el-form-item label="确认访问码">
                    <el-input v-model="encryptionKeyPasswordConfirm" type="password" maxlength="128" autocomplete="new-password"></el-input>
                </el-form-item>
                <el-alert title="先校验证书及封装私钥，再写入加密密钥并保存双证书。若写入后保存失败，请保留签名密钥，使用同一套材料重试。" type="warning" :closable="false"></el-alert>
            </el-form>
            <div slot="footer">
                <el-button size="mini" :disabled="deviceImportLoading" @click="deviceImportVisible = false">取消</el-button>
                <el-button size="mini" type="primary" :loading="deviceImportLoading" @click="importDeviceCertificates">导入</el-button>
            </div>
        </el-dialog>
    </div>
</template>
<script>
export default {
    components: {},
    props: {
        keyTypeStr: {
            type: String
        },
        certType: {
            type: Number
        },
        Refresh: {
            type: String
        }
    },
    data() {
        return {
            requestVisible: false,
            requestLoading: false,
            requestSubject: "",
            encryptionKeyFile: null,
            encryptionKeyPassword: "",
            encryptionKeyPasswordConfirm: "",
            deviceImportVisible: false,
            deviceImportLoading: false,
            deviceImportId: "",
            signatureCertificateFile: null,
            encryptionCertificateFile: null,
            rootImportVisible: false,
            rootImportLoading: false,
            rootDeviceId: "",
            rootCertificateFile: null,
            flag: true,
            loading: false,
            appcertData: [],
            cert_Type: ""

        }
    },
    created() {
        this.getCertList()
    },
    methods: {
        downloadText(text, filename) {
            const link = document.createElement("a")
            link.href = window.URL.createObjectURL(new Blob([text], { type: "text/plain" }))
            link.download = filename
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(link.href)
        },
        async downloadCertificateRequest() {
            if (this.requestLoading) return
            if (!this.requestSubject || this.requestSubject.length > 1024) {
                this.$message.error("请填写包含CN的证书主题")
                return
            }
            this.requestLoading = true
            try {
                const res = await this.$http.post(this.$url.HSMInitDeviceCertRequest, null, {
                    params: { subject: this.requestSubject },
                    timeout: 30000,
                    headers: { Authorization: window.sessionStorage.getItem("Authorization") || "" }
                })
                if (res.data.code != 100000) { this.$message.error(res.data.msg || "生成证书申请失败"); return }
                this.downloadText(res.data.data, "device-sign.csr")
                this.requestVisible = false
                this.$message.success("签名证书申请已下载，请将此CSR提交CA签发双证书")
            } catch (error) {
                if (error.code === "ECONNABORTED") {
                    this.$message.error("生成证书申请超时，请稍后重试")
                } else if (error.response && error.response.status === 404) {
                    this.$message.error("证书申请服务不可用，请联系管理员")
                } else {
                    this.$message.error("生成证书申请失败，请检查设备签名密钥状态")
                }
            }
            finally { this.requestLoading = false }
        },
        chooseEncryptionKey(event) {
            const file = event.target.files[0]
            this.encryptionKeyFile = null
            if (!file) return
            if (!file.size || file.size > 64 * 1024) {
                this.$message.error("请选择非空CA加密私钥封装文件，最大64KB")
                event.target.value = ""
                return
            }
            this.encryptionKeyFile = file
        },
        openDeviceImport() {
            this.encryptionKeyFile = null
            this.encryptionKeyPassword = ""
            this.encryptionKeyPasswordConfirm = ""
            this.deviceImportId = ""
            this.signatureCertificateFile = null
            this.encryptionCertificateFile = null
            this.deviceImportVisible = true
            this.$nextTick(() => {
                if (this.$refs.encryptionKeyFile) this.$refs.encryptionKeyFile.value = ""
                if (this.$refs.signatureCertificateFile) this.$refs.signatureCertificateFile.value = ""
                if (this.$refs.encryptionCertificateFile) this.$refs.encryptionCertificateFile.value = ""
            })
        },
        chooseDeviceFile(event, type) {
            const field = type == "signature" ? "signatureCertificateFile" : "encryptionCertificateFile"
            const file = event.target.files[0]
            this[field] = null
            if (!file) return
            if (!file.size || file.size > 64 * 1024) {
                this.$message.error("请选择非空证书文件，大小不能超过64KB")
                event.target.value = ""
                return
            }
            this[field] = file
        },
        async importDeviceCertificates() {
            if (this.deviceImportLoading) return
            if (!/^[A-Za-z0-9_-]{32}$/.test(this.deviceImportId)) {
                this.$message.error("设备标识必须为32位字母、数字、下划线或短横线")
                return
            }
            if (!this.signatureCertificateFile || !this.encryptionCertificateFile) {
                this.$message.error("请同时选择签名证书和加密证书")
                return
            }
            if (!this.encryptionKeyFile || !this.encryptionKeyPassword) {
                this.$message.error("请选择加密私钥封装文件并填写访问控制码")
                return
            }
            if (this.encryptionKeyPassword != this.encryptionKeyPasswordConfirm) {
                this.$message.error("两次输入的私钥访问控制码不一致")
                return
            }
            const formData = new FormData()
            formData.append("device_id", this.deviceImportId)
            formData.append("signatureCertFile", this.signatureCertificateFile)
            formData.append("encryptionCertFile", this.encryptionCertificateFile)
            formData.append("encryptionKeyFile", this.encryptionKeyFile)
            formData.append("encPucPassword", this.encryptionKeyPassword)
            this.deviceImportLoading = true
            try {
                const res = await this.$http.post(this.$url.HSMInitImportDevice, formData, {
                    headers: { Authorization: window.sessionStorage.getItem("Authorization") || "" }
                })
                if (res.data.code == 100000) {
                    this.encryptionKeyPassword = ""
                    this.encryptionKeyPasswordConfirm = ""
                    this.encryptionKeyFile = null
                    this.$message.success("双证书及加密私钥导入成功")
                    this.deviceImportVisible = false
                    this.getCertList()
                } else {
                    this.$message.error(res.data.msg || "设备证书导入失败")
                }
            } catch (error) {
                this.$message.error("设备证书导入失败，请检查网络或联系管理员")
            } finally {
                this.deviceImportLoading = false
            }
        },
        openRootImport() {
            this.rootDeviceId = ""
            this.rootCertificateFile = null
            this.rootImportVisible = true
            this.$nextTick(() => {
                if (this.$refs.rootCertificateFile) this.$refs.rootCertificateFile.value = ""
            })
        },
        chooseRootFile(event) {
            const file = event.target.files[0]
            this.rootCertificateFile = null
            if (!file) return
            if (!file.size || file.size > 64 * 1024) {
                this.$message.error("请选择非空证书文件，大小不能超过64KB")
                event.target.value = ""
                return
            }
            this.rootCertificateFile = file
        },
        async importRootCertificate() {
            if (this.rootImportLoading) return
            if (!/^[A-Za-z0-9_-]{32}$/.test(this.rootDeviceId)) {
                this.$message.error("设备标识必须为32位字母、数字、下划线或短横线")
                return
            }
            if (!this.rootCertificateFile) {
                this.$message.error("请选择根证书文件")
                return
            }
            const formData = new FormData()
            formData.append("device_id", this.rootDeviceId)
            formData.append("certFile", this.rootCertificateFile)
            this.rootImportLoading = true
            try {
                const res = await this.$http.post(this.$url.HSMInitImportRoot, formData, {
                    headers: { Authorization: window.sessionStorage.getItem("Authorization") || "" }
                })
                if (res.data.code == 100000) {
                    this.$message.success("根证书导入成功")
                    this.rootImportVisible = false
                    this.getCertList()
                } else {
                    this.$message.error(res.data.msg || "根证书导入失败")
                }
            } catch (error) {
                this.$message.error("根证书导入失败，请检查网络或联系管理员")
            } finally {
                this.rootImportLoading = false
            }
        },
        // 查询列表
        getCertList() {
            // let data = form;
            this.loading = true
            if (this.certType == "1") {
                this.cert_Type = "root"
            } else {
                this.cert_Type = "device"
            }
            this.$commonJs
                .getMethodData(this.$url.HSMInitGetListByCertType, "POST", {
                    cert_type: this.cert_Type
                })
                .then((res) => {
                    if (res.data.code == 100000) {
                        this.appcertData = res.data.data
                        this.$emit("certAllNum", res.data.data.length)
                    } else if (res.data.code != 800000) {
                        this.$message.error(res.data.msg)
                    }
                    this.loading = false
                })
        },

        xiaZai(row) {
            this.$commonJs.getLoading()
            this.$commonJs
                .downLoadMethodData(this.$url.HSMInitExportDeviceCert, "POST", {
                    id: row.id
                })
                .then((res) => {
                    const link = document.createElement("a")
                    try {
                        let blob = res.data //如果后台返回的直接是blob对象类型，直接获取数据
                        let _fileName = (row.cert_type || "device") + ".cer"
                        link.style.display = "none"
                        const url =
                            window.URL || window.webkitURL || window.moxURL
                        link.href = window.URL.createObjectURL(blob)
                        link.download = _fileName //下载的文件名称
                        link.click()
                        window.URL.revokeObjectURL(url) // #URL.revokeObjectURL()方法会释放一个通过URL.createObjectURL()创建E
                        this.isXiaZai = true
                    } catch (error) {
                        this.$message.error("下载失败!")
                    }
                    this.$commonJs.getCloseLoading()
                    // console.log(res, "res");
                })
        },

    }
}
</script>
<style lang="less" scoped>
/deep/ .el-dialog {
    //height: 300px;
    margin-top: 23vh !important;
    padding: 0 !important;
    border-radius: 5px !important;

    .el-dialog__body {
        padding: 0px 16px !important;
        padding-top: 5px !important;
    }

    .el-dialog__header {
        padding: 13px 15px 10px !important;
    }
}

/deep/ .colorStyle .el-input__inner {
    color: #d0cdcd;
}

.dialogDiv {
    text-align: center;
}
</style>