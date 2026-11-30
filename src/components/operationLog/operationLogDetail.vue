<template>
    <div v-loading="loading">
        <el-card class="navDetailItem">
            <span class="h1">{{ name }}</span>
            <router-link :to="{ path: '/operationLogList' }">
                <el-button size="mini" class="el-button1" type="warning" style="float: right;margin-bottom:15px">返回</el-button>
            </router-link>
        </el-card>
        <el-card class="intanle">
            <el-form ref="form" :model="form" :rules="rules" label-position="right" label-width="21%" style="margin-bottom:20px">

                <el-row>
                    <el-col :span="12">
                        <el-form-item label="模块标题:" label-width="21%" prop="title">
                            <el-input class="inputwid" v-model="form.title" placeholder="请输入模块标题" :disabled="isDisable"></el-input>
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="业务类型:" label-width="21%" prop="business_type">
                            <el-select v-model="form.business_type" placeholder="请选择业务类型" style="width: 60%" :disabled="isDisable">
                                <el-option v-for="item in businessTypeList" :key="item.value" :label="item.label" :value="item.value">
                                </el-option>
                            </el-select>
                        </el-form-item>
                    </el-col>
                </el-row>
                <el-row>
                    <el-col :span="12">
                        <el-form-item label="操作类别:" label-width="21%" prop="operator_type">
                            <el-select v-model="form.operator_type" placeholder="请选择操作类别" style="width: 60%" :disabled="isDisable">
                                <el-option v-for="item in operatorTypeList" :key="item.value" :label="item.label" :value="item.value">
                                </el-option>
                            </el-select>
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="请求参数:" label-width="21%" prop="operator_param">
                            <el-input class="inputwid" v-model="form.operator_param" placeholder="请输入请求参数" :disabled="isDisable"></el-input>
                        </el-form-item>
                    </el-col>

                </el-row>
                <el-row>
                    <el-col :span="12">
                        <el-form-item label="请求方式:" label-width="21%" prop="request_method">
                            <el-input class="inputwid" v-model="form.request_method" placeholder="请输入请求方式" :disabled="isDisable"></el-input>
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="用户ID:" label-width="21%" prop="user_id">
                            <el-input class="inputwid" v-model="form.user_id" placeholder="请输入用户ID" :disabled="isDisable"></el-input>
                        </el-form-item>
                    </el-col>
                </el-row>
                <el-row>
                    <el-col :span="12">
                        <el-form-item label="昵称:" label-width="21%" prop="nickname">
                            <el-input class="inputwid" v-model="form.nickname" placeholder="请输入昵称" :disabled="isDisable"></el-input>
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="请求URL:" label-width="21%" prop="operator_url">
                            <el-input class="inputwid" v-model="form.operator_url" placeholder="请输入请求URL" :disabled="isDisable"></el-input>
                        </el-form-item>
                    </el-col>
                </el-row>
                <el-row>
                    <el-col :span="12">
                        <el-form-item label="主机地址:" label-width="21%" prop="operator_ip">
                            <el-input class="inputwid" v-model="form.operator_ip" placeholder="请输入主机地址" :disabled="isDisable"></el-input>
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="客户端信息:" label-width="21%" prop="user_agent">
                            <el-input class="inputwid" v-model="form.user_agent" placeholder="请输入客户端信息" :disabled="isDisable"></el-input>
                        </el-form-item>
                    </el-col>
                </el-row>
                <el-row>
                    <el-col :span="12">
                        <el-form-item label="浏览器型号:" label-width="21%" prop="browser">
                            <el-input class="inputwid" v-model="form.browser" placeholder="请输入浏览器型号" :disabled="isDisable"></el-input>
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="系统平台:" label-width="21%" prop="os">
                            <el-input class="inputwid" v-model="form.os" placeholder="请输入系统平台" :disabled="isDisable"></el-input>
                        </el-form-item>
                    </el-col>
                </el-row>
                <el-row>
                    <el-col :span="12">
                        <el-form-item label=" 日志等级:" label-width="21%" prop="log_level">
                            <el-select v-model="form.log_level" placeholder="请选择状态" style="width: 60%" :disabled="isDisable">
                                <el-option v-for="item in logLevelList" :key="item.value" :label="item.label" :value="item.value">
                                </el-option>
                            </el-select>
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="操作时间:" label-width="21%" prop="log_time">
                            <el-input class="inputwid" v-model="form.log_time" placeholder="请输入操作时间" :disabled="isDisable"></el-input>
                        </el-form-item>
                    </el-col>
                </el-row>
                <el-row>
                    <el-col :span="12">
                        <el-form-item label="状态:" label-width="21%" prop="status">
                            <el-select v-model="form.status" placeholder="请选择状态" style="width: 60%" :disabled="isDisable">
                                <el-option v-for="item in statusList" :key="item.value" :label="item.label" :value="item.value">
                                </el-option>
                            </el-select>
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="审计人:" label-width="21%" prop="audit_user">
                            <el-input class="inputwid" v-model="form.audit_user" placeholder="请输入审计人" :disabled="isDisable"></el-input>
                        </el-form-item>
                    </el-col>
                </el-row>
                <el-row>
                    <el-col :span="12">
                        <el-form-item label="内容:" label-width="21%" prop="log_content">
                            <el-input class="inputwid" type="textarea" v-model="form.log_content" placeholder="请输入浏览器型号" :disabled="isDisable"></el-input>
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="方法名称:" label-width="21%" prop="method">
                            <el-input class="inputwid" v-model="form.method" type="textarea" placeholder="请输入方法名称" :disabled="isDisable"></el-input>
                        </el-form-item>
                    </el-col>

                </el-row>
                <el-row>
                    <el-col :span="12">
                        <el-form-item label="返回参数:" label-width="21%" prop="result_param">
                            <el-input class="inputwid" type="textarea" v-model="form.result_param" placeholder="请输入返回参数" :disabled="isDisable"></el-input>
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="错误信息:" label-width="21%" prop="error_msg">
                            <el-input class="inputwid" v-model="form.error_msg" placeholder="请输入错误参数" :disabled="isDisable"></el-input>
                        </el-form-item>
                    </el-col>
                </el-row>

                <el-row>
                    <el-col :span="12">
                        <el-form-item label="审计时间:" label-width="21%" prop="audit_time">
                            <el-input class="inputwid" v-model="form.audit_time" placeholder="请输入审计时间" :disabled="isDisable"></el-input>
                        </el-form-item>
                    </el-col>
                </el-row>
                <el-form-item label-width="10%" style="margin-top:20px">
                    <el-button size="mini" @click="cancel" type="warning" style="margin-left:0.6%" v-if="mode != 1">取消</el-button>
                    <el-button size="mini" type="primary" @click="preOnUpdate" v-if="mode != 2">审计</el-button>
                </el-form-item>
            </el-form>

        </el-card>
        <el-dialog title="审计" :visible.sync="ShenJiDialogVisible" width="55%" :before-close="closeAudit">
            <el-card class="intanle" v-loading="certificateLoading">
                <el-form ref="form1" :model="formCRL" :rules="rules" label-position="right" label-width="21%" style="margin-bottom:20px">
                    <el-row :gutter="20">
                        <el-col :span="12" :offset="6" v-if="certificates.length > 1">
                            <el-form-item label="审计证书:" label-width="21%">
                                <el-select style="width:75%" v-model="selectedCertificate" placeholder="请选择审计管理员证书" :disabled="auditSubmitting">
                                    <el-option v-for="subject in certificates" :key="subject" :label="subject" :value="subject"></el-option>
                                </el-select>
                            </el-form-item>
                        </el-col>
                        <el-col :span="12" :offset="6">
                            <el-form-item label="PIN" label-width="21%" prop="PINStr">
                                <el-input style="width:75%" v-model="formCRL.PINStr" placeholder="请输入口令" prefix-icon="el-icon-lock" type="password" :disabled="auditSubmitting">
                                </el-input>
                            </el-form-item>
                        </el-col>
                        <el-col :span="12" :offset="6">
                            <el-form-item label="审批内容:" label-width="21%">
                                <el-input style="width:75%" type="textarea" class="inputwid" v-model="formCRL.pass_content" placeholder="请输入批注" :disabled="auditSubmitting"></el-input>
                            </el-form-item>
                        </el-col>
                        <el-col :span="12" :offset="6">
                            <el-form-item label-width="10%" style="margin-top:20px;margin-left:13%;">
                                <el-button size="mini" @click="onUpdate('1')" type="warning" :disabled="certificateLoading || auditSubmitting">不通过</el-button>
                                <el-button size="mini" type="primary" @click="onUpdate('2')" :loading="auditSubmitting" :disabled="certificateLoading || auditSubmitting" style="margin-bottom:10px">通过</el-button>
                            </el-form-item>
                        </el-col>
                    </el-row>
                </el-form>
            </el-card>
        </el-dialog>
    </div>
</template>
<script>
import { usbKey } from "@/ubsControl/usbKey"
import iconv from "iconv-lite"
export default {
    data() {
        return {
            name: "用户信息",
            mode: this.$route.query.mode,
            operationId: this.$route.query.id,
            isDisable: false,
            loading: false,
            form: {
                id: "",
                title: "", // 模块标题
                business_type: "", // 业务类型
                operator_type: "", // 操作类别
                method: "", // 方法名称
                request_method: "", // 请求方式
                user_id: "", // 用户Id
                nickname: "", // 昵称
                operator_url: "", // 请求路径
                operator_ip: "", // 主机地址
                user_agent: "", // 客户端信息
                browser: "", // 浏览器型号
                os: "", // 系统平台
                operator_param: "", //请求参数
                result_param: "", // 返回参数
                error_msg: "", // 错误消息
                log_level: "", //  日志等级
                log_time: "", // 操作时间
                status: "", // 状态
                audit_user: "", // 审计人
                audit_time: "", // 审计时间
                systems: "",
                service: "",
                modules: "",
                log_content: ""
            },
            rules: {
                // nickname: [
                //     {
                //         required: true,
                //         message: "请输入昵称",
                //         trigger: "blur"
                //     }
                // ],
                username: [
                    {
                        required: true,
                        message: "请输入账号",
                        trigger: "blur"
                    }
                ],
                card_type: [
                    {
                        required: true,
                        message: "请选择证件类型",
                        trigger: "change"
                    }
                ],
                type: [
                    {
                        required: true,
                        message: "请选择类型",
                        trigger: "change"
                    }
                ],
                // status: [
                //     {
                //         required: true,
                //         message: "请选择状态",
                //         trigger: "change"
                //     }
                // ],
                password: [
                    {
                        required: true,
                        message: "请输入密码",
                        trigger: "blur"
                    }
                ],
                card_no: [
                    {
                        required: true,
                        message: "请输入证件号码",
                        trigger: "blur"
                    }
                ],
                fullname: [
                    {
                        required: true,
                        message: "请输入姓名",
                        trigger: "blur"
                    }
                ],
                tel: [
                    {
                        required: true,
                        message: "请输入联系方式",
                        trigger: "blur"
                    }
                ],
                PINStr: [
                    {
                        required: true,
                        message: "请输入口令",
                        trigger: "blur"
                    }
                ]
            },
            operatorTypeList: [
                {
                    value: "",
                    label: ""
                },
                {
                    value: "0",
                    label: "其它"
                },
                {
                    value: "1",
                    label: "后台用户"
                },
                {
                    value: "2",
                    label: "手机端用户"
                }
            ],
            businessTypeList: [
                {
                    value: "",
                    label: ""
                },
                {
                    value: "10",
                    label: "新增"
                },
                {
                    value: "20",
                    label: "修改"
                },
                {
                    value: "30",
                    label: "删除"
                },
                {
                    value: "40",
                    label: "查询"
                },
                {
                    value: "61",
                    label: "登录"
                },
                {
                    value: "62",
                    label: "登出"
                }
            ],

            logLevelList: [
                {
                    value: "",
                    label: ""
                },
                {
                    value: 1,
                    label: "正常"
                },
                {
                    value: 2,
                    label: "警告"
                },
                {
                    value: 0,
                    label: "调试"
                },
                {
                    value: 9,
                    label: "异常"
                }
            ],

            statusList: [
                {
                    value: "",
                    label: ""
                },
                {
                    value: "20",
                    label: "正常"
                },
                {
                    value: "10",
                    label: "未审计"
                },
                {
                    value: "11",
                    label: "审核中"
                },
                {
                    value: "12",
                    label: "审计未通过"
                },
                {
                    value: "39",
                    label: "异常"
                }
            ],
            certificates: [],
            selectedCertificate: "",
            certificateLoading: false,
            auditSubmitting: false,
            ShenJiDialogVisible: false,
            formCRL: {
                PINStr: "",
                pass_content: ""
            }
        }
    },

    created() {
        if (this.mode != 1) {
            this.getOperationDetail()
            if (this.mode == 3) {
                this.isDisable = true

                this.name = "操作日志信息"
            } else {
                this.isDisable = true
                this.name = "操作日志信息"
            }
        }
    },
    methods: {
        callUsbKey(method, ...args) {
            return new Promise((resolve, reject) => {
                const timer = setTimeout(() => reject(new Error("本机UKey服务响应超时，请确认服务已启动后重试")), 50000)
                try {
                    usbKey[method]((result) => {
                        clearTimeout(timer)
                        if (!result || !result.success) {
                            reject(new Error((result && (result.message || result.msg)) || "无法连接本机UKey服务，请确认服务已启动且UKey已插入"))
                            return
                        }
                        resolve(result.data)
                    }, ...args)
                } catch (error) {
                    clearTimeout(timer)
                    reject(error)
                }
            })
        },
        async readCertificates() {
            this.certificates = []
            this.selectedCertificate = ""
            this.certificateLoading = true
            try {
                await this.callUsbKey("Lookup")
                const subjects = await this.callUsbKey("FindCertificates")
                this.certificates = Array.isArray(subjects) ? [...new Set(subjects.filter((subject) => typeof subject === "string" && subject))] : []
                if (!this.certificates.length) {
                    throw new Error("未读取到UKey证书，请确认审计管理员UKey已插入且已安装对应驱动")
                }
                if (this.certificates.length === 1) {
                    this.selectedCertificate = this.certificates[0]
                }
            } finally {
                this.certificateLoading = false
            }
        },
        closeAudit(done) {
            if (this.auditSubmitting) return
            this.formCRL.PINStr = ""
            done()
        },
        // 获取详情
        getOperationDetail() {
            this.loading = true
            this.$commonJs
                .getMethodData(this.$url.GetOperationDetail, "POST", {
                    id: this.operationId
                })
                .then((res) => {
                    if (res.data.code == 100000) {
                        this.form = res.data.data
                        console.log(this.form)
                    } else if (res.data.code != 800000) {
                        this.$message.error(res.data.msg)
                    }
                    this.loading = false
                })
        },
        cancel() {
            this.$router.push("/operationLogList")
            this.ShenJiDialogVisible = false
        },
        async preOnUpdate() {
            this.formCRL.PINStr = ""
            this.formCRL.pass_content = ""
            this.ShenJiDialogVisible = true
            try {
                await this.readCertificates()
            } catch (error) {
                this.$message.error(error.message)
            }
        },
        async onUpdate(type) {
            if (this.certificateLoading || this.auditSubmitting || this.mode != 3) return
            if (!this.formCRL.PINStr) {
                this.$message.error("请输入PIN码")
                return
            }
            if (type !== "1" && type !== "2") return
            this.auditSubmitting = true
            let handle
            try {
                // 提交时重新读取，避免使用设备拔出前缓存的证书。
                if (!this.certificates.length) {
                    await this.readCertificates()
                }
                if (!this.selectedCertificate) {
                    throw new Error("请选择审计管理员证书")
                }
                const subjects = await this.callUsbKey("FindCertificates")
                if (!Array.isArray(subjects) || !subjects.includes(this.selectedCertificate)) {
                    throw new Error("所选审计证书已不可用，请重新插入UKey后打开审计窗口")
                }
                // 与登录页使用相同的CN筛选方式；同名证书要求先拔出其它UKey。
                const getCN = (subject) => {
                    const part = subject.split("/").find((item) => item.startsWith("CN="))
                    return part ? part.slice(3) : ""
                }
                const commonName = getCN(this.selectedCertificate)
                if (!commonName) throw new Error("审计证书缺少CN，无法选择证书")
                if (subjects.filter((subject) => getCN(subject) === commonName).length > 1) {
                    throw new Error("检测到同名证书，请仅保留审计管理员UKey后重试")
                }
                handle = await this.callUsbKey("SelectCertificate", iconv.encode(commonName, "utf8").toString("base64"))
                if (handle == null || handle === "") throw new Error("选择审计证书失败")
                await this.callUsbKey("CheckPIN", handle, this.formCRL.PINStr)
                const cert = await this.callUsbKey("ExportCertificate", handle, true)
                if (!cert) throw new Error("导出审计签名证书失败")
                // 字段顺序、null文本和GBK编码必须与后端verifySign保持一致。
                const fields = ["id", "systems", "service", "modules", "operator_type", "business_type", "title", "method", "request_method", "operator_url", "user_id", "log_content", "operator_param", "result_param", "error_msg"]
                const indata = fields.map((field) => this.form[field] == null ? "null" : String(this.form[field])).join("")
                const message = iconv.encode(indata, "gbk").toString("base64")
                const signature = await this.callUsbKey("SignData", handle, message, 3)
                if (!signature) throw new Error("UKey未返回审计签名")
                const data = this.$commonJs.getScreenValue({
                    id: this.operationId,
                    status: type === "1" ? "12" : "20",
                    audit_content: this.formCRL.pass_content,
                    audit_indata: cert,
                    audit_signature: signature
                })
                const res = await this.$commonJs.getMethodData(this.$url.GetUpdateOperation, "POST", data)
                if (res.data.code == 100000) {
                    this.cancel()
                } else {
                    this.$message.error(res.data.msg)
                }
            } catch (error) {
                this.$message.error(error.message || "审计失败，请重试")
            } finally {
                this.formCRL.PINStr = ""
                if (handle != null && handle !== "") {
                    try {
                        await this.callUsbKey("FreeCertificate", handle)
                    } catch (error) {
                        // 释放失败不覆盖实际审计结果。
                    }
                }
                this.auditSubmitting = false
            }
        }
    }
}
</script>
