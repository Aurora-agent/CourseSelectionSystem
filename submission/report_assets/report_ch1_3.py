# -*- coding: utf-8 -*-
"""第 1—3 章正文。"""
import json
import os

from docx.shared import Cm, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH

from report_helpers import (
    add_heading, add_body, add_caption, add_figure, add_table, add_code, add_page_break,
    SONG, HEI, set_run_font,
)

BASE = os.path.dirname(__file__)
DIAG = os.path.join(BASE, "diagrams")
SCREENS = os.path.join(BASE, "screens")
with open(os.path.join(BASE, "report_data.json"), encoding="utf-8") as f:
    DATA = json.load(f)

WEEK = {1: "周一", 2: "周二", 3: "周三", 4: "周四", 5: "周五"}


def _period(r):
    return f"{WEEK.get(r['weekday'], '')} 第{r['period_start']}-{r['period_end']}节"


def build_ch1(doc):
    add_heading(doc, "1  绪论", 1)
    add_heading(doc, "1.1  系统开发背景", 2)
    add_body(doc,
        "随着学分制和选课制的推行，高校学生每学期都要在培养方案中自主选择课程的"
        "教学班。这里的“课程”是培养方案中的一门课，例如“数据库原理”；“教学班”是"
        "某学期为某课程开设的具体班级，包含主讲教师、容量、排课和状态。同一门课程可以"
        "在不同学期开设多个教学班，同一学期也可以有多个课序号。学生真正选择的是教学班，"
        "而不是课程。把二者混为一谈，会导致“同一门课只能有一个班”“退课就等于删除课程”"
        "等错误设计。")
    add_body(doc,
        "选课业务看似只是建立学生与教学班的关联，实际需要同时满足多项约束：教学班必须"
        "开放且有余量；学生不能重复选择同一教学班；同一学期同一课程只能选择一个教学班；"
        "所选教学班不能与已选课程时间冲突；操作必须发生在选课窗口内；已修合格的学生不能"
        "重复修读，不及格学生可以重修。人工登记或 Excel 管理在这些规则上容易出现漏判，"
        "尤其在并发选课、退课后重选和重修场景下，数据一致性很难保证。")
    add_body(doc,
        "本系统的现实可用性体现在三个方面。第一，规则可配置：管理员可以维护学期、选课"
        "窗口、退课截止时间、教学班容量和状态，系统按当前时间自动判断。第二，数据可追溯："
        "退课只改状态不删记录，成绩保留全部修读历史，重修学生可以看到多次修读结果。"
        "第三，权限边界清晰：学生只能看到自己的数据，教师只能操作自己的教学班，管理员"
        "负责基础数据与全局统计。")
    add_body(doc,
        "项目按照课程设计“方案二”的要求实现，覆盖学生、教师、管理员三类角色。课程要求"
        "数据库表不少于 5 张；本系统实际落地 14 张业务表，并实现多表查询、视图、函数、"
        "触发器、EXCLUDE 约束和索引，把选课与成绩的硬规则放到数据库层保障。")

    add_heading(doc, "1.2  开发环境", 2)
    add_body(doc,
        "开发与验证在同一台计算机上完成。数据库服务为 PostgreSQL 18.6，监听 5432 端口；"
        "后端 Django 监听 8000 端口；前端 Astro 开发服务器监听 4321 端口。主要环境如下。")
    add_table(doc,
        ["类别", "配置"],
        [
            ["操作系统", "Windows 11 Pro 10.0.26200"],
            ["数据库", "PostgreSQL 18.6，启用 btree_gist 扩展"],
            ["后端", "Python 3.14.5，Django 6.1.2，DRF 3.18.3，SimpleJWT 5.5.1"],
            ["前端", "Node.js 24.15.0，Astro 7.4.7，Bootstrap 5.3.8，Tailwind CSS 4.3.5"],
            ["浏览器", "Google Chrome；Playwright 用于截图与端到端验证"],
            ["开发工具", "VS Code、Git、psql、Django Admin"],
        ],
        widths=[3.2, 11.4],
        caption="表 1-1  开发环境",
        font_size=8.5,
        left_cols=(1,),
    )

    add_heading(doc, "1.3  技术路线", 2)
    add_body(doc,
        "系统采用 B/S 三层架构。浏览器访问 Astro 页面，页面脚本调用 Django REST "
        "Framework 提供的 /api 接口；Django 负责身份认证、角色与对象级权限、事务编排和"
        "错误码映射；PostgreSQL 负责数据存储和硬约束。管理员通过 Django Admin 使用 "
        "session 登录，不经过 DRF。")
    add_body(doc,
        "数据库层是设计的重点。Django migrations 负责建表，视图、函数、触发器、EXCLUDE "
        "约束和部分索引集中在 backend/db/schema_extra.sql，通过 RunSQL 迁移执行。选课和"
        "退课只能通过 fn_select_class / fn_drop_class 写入，应用层不直接 INSERT/UPDATE "
        "enrollment。容量、同学期同课程、时间冲突、重修资格、教学班状态和成绩项权重等"
        "规则由数据库函数和触发器兜底，即使绕过 API 直接改库也不能破坏一致性。")
    add_body(doc,
        "前端采用 Astro 7、Bootstrap 5 和 Tailwind CSS 4。Astro 负责页面与路由，"
        "Bootstrap 提供基础组件，Tailwind 负责设计 token 和布局；ClientRouter 负责客户端"
        "导航，页面脚本统一通过 onPageInit 初始化并在初始化时重新查询 DOM，避免导航后"
        "引用旧节点。登录页使用原生 Canvas 绘制星轨浑天球，系统页面保持低透明度背景动效，"
        "并遵循 prefers-reduced-motion。主要选型及理由见表 1-2。")
    add_table(doc,
        ["层次", "选型", "理由"],
        [
            ["数据库", "PostgreSQL 14+（实际 18.6）", "需要 CHECK、窗口函数、EXCLUDE 约束和可延迟约束触发器"],
            ["后端", "Django + DRF + SimpleJWT", "快速构建 REST 接口，内置密码哈希、Admin 与权限基础"],
            ["前端", "Astro + Bootstrap + Tailwind", "内容型页面、组件化布局、统一设计 token"],
            ["管理端", "Django Admin", "低成本维护 14 张表、外键和内联排课"],
        ],
        widths=[2.2, 5.4, 7.0],
        caption="表 1-2  技术选型",
        left_cols=(1, 2),
    )


def build_ch2(doc):
    add_heading(doc, "2  概要设计", 1)
    add_heading(doc, "2.1  需求概述", 2)
    add_body(doc,
        "系统角色分为学生、教师、管理员。学生只能访问自己的选课、课表、成绩和个人信息；"
        "教师只能访问 teaching_class.teacher_id 等于自己的教学班；管理员拥有全局权限。"
        "权限分两层：接口层按角色做粗粒度控制，对象层校验具体教学班是否属于当前教师。"
        "角色与数据范围见表 2-1。")
    add_table(doc,
        ["角色", "主要权限", "数据范围"],
        [
            ["学生", "登录；检索教学班；选课/退课；查看课表、成绩、个人信息", "仅本人"],
            ["教师", "登录；查看自己的教学班、学生名单；配置成绩项；录入/修改成绩；查看班级统计与排名；查看课表", "仅本人主讲的教学班"],
            ["管理员", "维护院系、专业、学生、教师、课程、学期、教室、节次、教学班、排课、账号；查看全局统计和平均分前 10", "全局"],
        ],
        widths=[1.8, 8.4, 4.4],
        caption="表 2-1  角色与数据范围",
        left_cols=(1, 2),
    )
    add_body(doc,
        "按角色展开的功能需求见表 2-2 至表 2-4。表中的编号与功能清单一致；D 组数据库"
        "对象不在用户功能清单中重复，放在第 3 章数据库设计展开。")
    add_table(doc,
        ["编号", "功能", "说明"],
        [
            ["C01", "登录/退出", "用户名 + 密码换 JWT；退出由前端清除 token"],
            ["S01", "教学班检索", "按课程号/课程名、院系、星期、节次、仅看有余量筛选"],
            ["S02", "选课", "校验窗口、状态、容量、重复课序号、同学期同课程、时间冲突、重修资格"],
            ["S03", "退课", "受退课截止时间约束；保留记录，可重新选"],
            ["S04", "我的课表", "周一至周五 × 12 节网格；按学期切换，显示课程、教师、教室、周次"],
            ["S05", "成绩查询", "按学期查看分项、总评、是否及格和全部修读历史"],
            ["S06", "个人信息", "学号、姓名、专业、院系、行政班"],
        ],
        widths=[1.4, 3.2, 10.0],
        caption="表 2-2  学生端功能需求",
        left_cols=(1, 2),
    )
    add_table(doc,
        ["编号", "功能", "说明"],
        [
            ["C01", "登录/退出", "与学生共用认证，按角色进入不同前端路由"],
            ["T01", "我的课程", "按学期筛选；显示课程、课序号、人数/容量、状态"],
            ["T02", "学生名单", "查看选中该教学班的学生学号、姓名、专业、行政班"],
            ["T03", "成绩项配置", "名称、权重、排序；提交时权重和必须为 100；一次性配置"],
            ["T04", "成绩录入/修改", "按成绩项录入 0–100 分；只能写自己的教学班"],
            ["T05", "班级统计与排名", "班级平均分、及格率、分数段分布、按总评的班内排名"],
            ["T06", "教师课表", "按学期查看自己的全部课程排课"],
            ["T07", "个人信息", "工号、姓名、职称、院系"],
        ],
        widths=[1.4, 3.2, 10.0],
        caption="表 2-3  教师端功能需求",
        left_cols=(1, 2),
    )
    add_table(doc,
        ["编号", "功能", "说明"],
        [
            ["A01", "院系管理", "增删改查；被专业/教师/课程引用时禁止删除"],
            ["A02", "专业管理", "增删改查；挂院系；被学生引用时禁止删除"],
            ["A03", "学生管理", "增删改查；停用/启用；维护专业与行政班"],
            ["A04", "教师管理", "增删改查；停用/启用"],
            ["A05", "课程管理", "增删改查；代码、名称、学分、开课院系、简介"],
            ["A06", "学期管理", "学年、秋/春、起止日期、选课窗口、退课截止、当前学期"],
            ["A07", "教室管理", "教学楼、房间号、容量（仅展示，不作为选课约束）"],
            ["A08", "节次管理", "1–12 节及起止时间"],
            ["A09", "教学班管理", "课程、学期、容量、状态；有选课记录时限制关闭/取消/降容量"],
            ["A10", "排课管理", "内联维护星期、节次、周次、教室；冲突即时拒绝"],
            ["A11", "账号与角色管理", "创建账号、设初始密码、启用/停用、角色绑定"],
            ["A12", "全局统计", "只读；学期选课人数、课程选课人数、教学班余量"],
            ["A13", "平均分前 10", "只读；全校平均分排名前 10"],
        ],
        widths=[1.4, 3.6, 9.6],
        caption="表 2-4  管理端功能需求",
        left_cols=(1, 2),
    )
    add_body(doc,
        "非功能需求主要有四项。一致性：选课、成绩和排课的硬规则必须由数据库保障，应用层"
        "不能绕过；并发性：同一教学班最后一个名额只能被一个请求拿到，同一学生的并发选课"
        "必须串行化；可用性：所有错误返回明确错误码和中文提示，页面在满员、窗口关闭等状态"
        "下禁用按钮；可维护性：表结构、数据库对象和接口文档保持一致，前端页面按角色和"
        "生命周期统一组织。")

    add_heading(doc, "2.2  系统功能模块图", 2)
    add_body(doc, "系统功能模块图如图 2-1 所示。")
    add_figure(doc, os.path.join(DIAG, "system_modules.png"), 13.2, "图 2-1  系统功能模块图")
    add_body(doc,
        "系统分为学生端、教师端、管理端和数据库支撑四部分。学生端覆盖登录、检索、选课退课、"
        "课表、成绩和个人信息；教师端覆盖我的课程、名单、成绩项、成绩录入、统计、课表和"
        "个人信息；管理端覆盖基础数据、教学班与排课、账号、全局统计和平均分前 10；数据库"
        "支撑层列出 14 张表、9 个视图、2 个函数、11 个触发器和索引/EXCLUDE 约束。模块与"
        "后端 app 的对应关系是：accounts 负责账号、角色和 JWT；academics 负责院系、专业、"
        "课程、学期、教室、节次；teaching 负责教学班、任课教师和排课；enrollment 负责选课"
        "退课；grades 负责成绩项、成绩和统计。前端按角色分为 /student/* 和 /teacher/*，"
        "管理员使用 /admin/。")


def build_ch3(doc):
    add_heading(doc, "3  详细设计", 1)
    add_heading(doc, "3.1  UI 设计", 2)
    add_body(doc,
        "UI 设计目标是让系统既像真实的教务系统，又不过度装饰。整体方向可以概括为 A+C+B："
        "A 是学术纸张与档案感，使用米白底、细边框、衬线标题和大量留白；C 是登录页的星轨"
        "浑天球，用原生 Canvas 绘制轨道、星座和刻度；B 是课程语义色，用四种颜色区分专业"
        "核心、专业实践、数理基础和通识/安全课程。三者共同构成“可信、克制、可识别”的"
        "视觉语言。")
    add_body(doc,
        "页面结构采用左侧导航 + 页面标题 + 纸张卡片。左侧导航固定显示当前角色和页面，"
        "底部显示用户信息、主题切换和退出；页面标题区包含英文小标、中文大标题和一句说明；"
        "内容区使用圆角卡片、细分隔线和表格。登录页采用两幕式：首屏是星轨浑天球与品牌、"
        "刻度、星座装饰，向下滚动后登录卡渐显；登录成功后球体迁移到系统右下角，降低透明度"
        "和转速，不干扰阅读。Canvas 使用原生 API，不引入动画库；prefers-reduced-motion "
        "时降级为静态帧。登录页界面如图 3-1 所示。")
    add_figure(doc, os.path.join(SCREENS, "00_login_form.png"), 15.0, "图 3-1  登录页界面")
    add_body(doc,
        "选课页顶部显示当前学期和选课窗口，筛选栏支持课程号/课程名、开课学院、星期、节次"
        "和“只看有余量”；课程表用状态徽标区分已选、可选、已满，按钮在满员或非 open 时"
        "禁用。课表页用周一至周五 × 12 节网格，只渲染有课时段，卡片显示课程、教师、教室"
        "和周次范围。成绩页用统一尺寸卡片展示分项、权重、总评和是否及格，某学期只有一门"
        "课时也不拉伸成整行大卡片。教师详情页用四个页签组织学生名单、成绩项、成绩录入和"
        "成绩统计，成绩录入用“行是学生、列是成绩项”的矩阵，保存时批量提交。教师成绩录入"
        "界面见第 4 章。")
    add_body(doc,
        "色彩上使用四色课程语义：专业核心 #9A3412、专业实践 #1D4ED8、数理基础 #15803D、"
        "通识/安全 #6D28D9；浅色主题以纸张米白为底，深色主题降低亮度并保持对比度。字体"
        "为 Noto Serif SC 标题、Noto Sans SC 正文、JetBrains Mono 数字与代码。所有页面"
        "支持浅色/深色主题切换，主题保存在 localStorage；表格、按钮和徽标在两种主题下"
        "都保持可读。")

    add_heading(doc, "3.2  数据库设计", 2)
    add_heading(doc, "3.2.1  ER 图设计", 3)
    add_body(doc,
        "数据库 ER 图如图 3-2 所示，共 14 个实体、16 条关系。组织与人员包括 department、"
        "major、student、teacher、account；教学基础包括 course、semester、classroom、"
        "period、teaching_class、class_schedule；选课与成绩包括 enrollment、grade_item、"
        "grade。")
    add_body(doc,
        "关键基数如下：department 对 major、teacher、course 均为 1:N；major 对 student "
        "为 1:N；student 和 teacher 各自与 account 为 1:1 可选关系，管理员账号的 "
        "student_id 和 teacher_id 都为空；teacher 对 teaching_class 为 1:N，教学班只有"
        "一个主讲教师；course 和 semester 对 teaching_class 均为 1:N；teaching_class "
        "对 class_schedule、grade_item、enrollment 均为 1:N；classroom 对 "
        "class_schedule 为 1:N；student 与 teaching_class 通过 enrollment 形成 N:M；"
        "enrollment 与 grade_item 通过 grade 形成 N:M 成绩矩阵。")
    add_body(doc,
        "设计上有四个关键点。第一，课程与教学班分离：课程只描述培养方案中的课，教学班"
        "描述某学期的具体开班，选课和排课都挂教学班。第二，enrollment 作为学生与教学班"
        "的桥接表，带 status（selected/dropped）和 type（normal/retake），退课只改状态，"
        "保留历史。第三，grade 作为选课与成绩项的桥接表，一行是某学生某成绩项的分数，"
        "总评由视图按权重计算，不存冗余字段。第四，period 是独立节次字典，"
        "class_schedule 只存节次号，不建外键，避免排课表被字典表锁死。")
    add_figure(doc, os.path.join(BASE, "..", "..", "docs", "er-diagram.png"), 15.4, "图 3-2  数据库 ER 图")

    add_heading(doc, "3.2.2  数据库表结构", 3)
    add_body(doc,
        "14 张业务表分为组织与人员、教学基础、选课与成绩三组。表 3-1 给出汇总；表 3-2 "
        "至表 3-7 给出 6 张核心表的字段定义。其余 8 张表遵循相同的命名、主键、外键和时间"
        "约定，关键字段和约束在表 3-1 中列出。")
    add_table(doc,
        ["分组", "表名", "中文", "作用", "关键约束"],
        [
            ["组织与人员", "department", "院系", "院系代码、名称", "code、name 唯一"],
            ["组织与人员", "major", "专业", "专业挂院系", "department_id 外键；同院系专业名唯一"],
            ["组织与人员", "student", "学生", "学号、姓名、专业、行政班、停用", "student_no 唯一"],
            ["组织与人员", "teacher", "教师", "工号、姓名、职称、院系、停用", "teacher_no 唯一"],
            ["组织与人员", "account", "账号", "登录名、密码哈希、角色、关联学生/教师", "username 唯一；role CHECK"],
            ["教学基础", "course", "课程", "课程号、名称、学分、开课院系", "code 唯一；credits CHECK"],
            ["教学基础", "semester", "学期", "学年、学期、起止、选课窗口、退课截止", "学年+学期唯一；当前学期部分唯一"],
            ["教学基础", "classroom", "教室", "教学楼、房间号、容量", "building+room_no 唯一"],
            ["教学基础", "period", "节次", "1–12 节起止时间", "period_no 唯一；时间 CHECK"],
            ["教学基础", "teaching_class", "教学班", "课程、学期、主讲教师、容量、状态", "class_code 唯一；status CHECK"],
            ["教学基础", "class_schedule", "排课", "星期、节次、周次、教室", "教室冲突 EXCLUDE；教师/学生冲突触发器"],
            ["选课与成绩", "enrollment", "选课", "学生、教学班、状态、类型", "selected 记录部分唯一"],
            ["选课与成绩", "grade_item", "成绩项", "名称、权重、排序", "权重和 100 延迟触发器"],
            ["选课与成绩", "grade", "成绩", "选课、成绩项、分数", "选课+成绩项唯一；分数 CHECK"],
        ],
        widths=[1.8, 3.0, 2.0, 4.8, 3.0],
        caption="表 3-1  14 张业务表汇总",
        font_size=8.5,
        left_cols=(0, 1, 2, 3, 4),
    )
    add_body(doc,
        "全局约定：主键统一 bigint 自增；外键列统一 <实体>_id；时间统一 timestamptz；"
        "分数和学分用 numeric，不用浮点；普通外键 ON DELETE RESTRICT，教学班下属的排课"
        "和成绩项使用 CASCADE；学生、教师、课程用 is_active 停用，历史数据保留。")

    add_table(doc,
        ["字段", "类型", "空", "约束/说明"],
        [
            ["id", "bigint", "否", "PK，自增"],
            ["code", "varchar(20)", "否", "UNIQUE，课程代码"],
            ["name", "varchar(100)", "否", "课程名称"],
            ["credits", "numeric(3,1)", "否", "CHECK 0 < credits <= 20"],
            ["department_id", "bigint", "否", "FK → department(id) RESTRICT，开课院系"],
            ["description", "text", "是", "课程简介"],
            ["is_active", "boolean", "否", "默认 true；停用后不能新开教学班"],
            ["created_at / updated_at", "timestamptz", "否", "默认 now()"],
        ],
        widths=[3.2, 3.2, 1.0, 7.2],
        caption="表 3-2  course 课程表",
        left_cols=(3,),
    )
    add_table(doc,
        ["字段", "类型", "空", "约束/说明"],
        [
            ["id", "bigint", "否", "PK，自增"],
            ["student_no", "varchar(20)", "否", "UNIQUE，学号"],
            ["name", "varchar(50)", "否", "姓名"],
            ["gender", "char(1)", "否", "CHECK IN ('M','F','O')"],
            ["enrollment_year", "smallint", "否", "CHECK 2000–2100，入学年份"],
            ["major_id", "bigint", "否", "FK → major(id) RESTRICT"],
            ["admin_class", "varchar(50)", "是", "行政班，例如“2024级软工1班”"],
            ["is_active", "boolean", "否", "默认 true；停用后不能登录/选课"],
            ["created_at / updated_at", "timestamptz", "否", "默认 now()"],
        ],
        widths=[3.2, 3.2, 1.0, 7.2],
        caption="表 3-3  student 学生表",
        left_cols=(3,),
    )
    add_table(doc,
        ["字段", "类型", "空", "约束/说明"],
        [
            ["id", "bigint", "否", "PK，自增"],
            ["class_code", "varchar(30)", "否", "UNIQUE，例如 2026F-301038010-01"],
            ["course_id", "bigint", "否", "FK → course(id) RESTRICT"],
            ["semester_id", "bigint", "否", "FK → semester(id) RESTRICT"],
            ["teacher_id", "bigint", "是", "FK → teacher(id) RESTRICT；open 前必须非空"],
            ["capacity", "smallint", "否", "CHECK capacity > 0"],
            ["status", "varchar(10)", "否", "CHECK IN ('draft','open','closed','cancelled')"],
            ["created_at / updated_at", "timestamptz", "否", "默认 now()"],
        ],
        widths=[3.2, 3.2, 1.0, 7.2],
        caption="表 3-4  teaching_class 教学班表",
        left_cols=(3,),
    )
    add_table(doc,
        ["字段", "类型", "空", "约束/说明"],
        [
            ["id", "bigint", "否", "PK，自增"],
            ["student_id", "bigint", "否", "FK → student(id) RESTRICT"],
            ["teaching_class_id", "bigint", "否", "FK → teaching_class(id) RESTRICT"],
            ["status", "varchar(10)", "否", "CHECK IN ('selected','dropped')"],
            ["type", "varchar(10)", "否", "CHECK IN ('normal','retake')"],
            ["selected_at", "timestamptz", "否", "默认 now()"],
            ["dropped_at", "timestamptz", "是", "退课时间；status='dropped' 时非空"],
        ],
        widths=[3.2, 3.2, 1.0, 7.2],
        caption="表 3-5  enrollment 选课表",
        left_cols=(3,),
    )
    add_table(doc,
        ["字段", "类型", "空", "约束/说明"],
        [
            ["id", "bigint", "否", "PK，自增"],
            ["teaching_class_id", "bigint", "否", "FK → teaching_class(id) CASCADE"],
            ["name", "varchar(50)", "否", "例如“平时”“实验”“期末”"],
            ["weight", "numeric(5,2)", "否", "CHECK 0 < weight <= 100"],
            ["sort_order", "smallint", "否", "默认 0，展示顺序"],
            ["created_at / updated_at", "timestamptz", "否", "默认 now()"],
        ],
        widths=[3.2, 3.2, 1.0, 7.2],
        caption="表 3-6  grade_item 成绩项表",
        left_cols=(3,),
    )
    add_table(doc,
        ["字段", "类型", "空", "约束/说明"],
        [
            ["id", "bigint", "否", "PK，自增"],
            ["enrollment_id", "bigint", "否", "FK → enrollment(id) RESTRICT"],
            ["grade_item_id", "bigint", "否", "FK → grade_item(id) RESTRICT"],
            ["score", "numeric(5,2)", "否", "CHECK 0 <= score <= 100"],
            ["updated_by_id", "bigint", "是", "FK → account(id) SET NULL"],
            ["created_at / updated_at", "timestamptz", "否", "默认 now()"],
            ["（组合约束）", "—", "—", "UNIQUE(enrollment_id, grade_item_id)"],
        ],
        widths=[3.2, 3.2, 1.0, 7.2],
        caption="表 3-7  grade 成绩表",
        left_cols=(3,),
    )

    add_heading(doc, "（1）视图设计", 4)
    add_body(doc,
        "视图承担总评计算、课表拼装、选课人数和排名等只读查询，应用层不重复写复杂 SQL。"
        "9 个视图的作用见表 3-8。")
    add_table(doc,
        ["视图", "主要列", "用途"],
        [
            ["v_enrollment_total", "enrollment_id、total_score、is_pass", "按成绩项权重计算总评；任一项未录为 NULL"],
            ["v_student_semester_course_best", "student_id、semester_id、course_id、best_score", "学期内每门课最高合格总评"],
            ["v_student_course_best", "student_id、course_id、best_score", "全部学期每门课最高合格总评"],
            ["v_student_avg_score", "student_id、scope、avg_score", "学期/全部学期算术平均分"],
            ["v_class_score_rank", "teaching_class_id、student_id、rank_no", "班内按总评排名"],
            ["v_student_timetable", "student_id、weekday、period、classroom", "学生课表"],
            ["v_teacher_timetable", "teacher_id、weekday、period、classroom", "教师课表"],
            ["v_class_enrollment", "teaching_class_id、selected_count、remaining", "教学班选课人数与余量"],
            ["v_course_enrollment", "course_id、class_count、selected_count", "课程选课人数"],
        ],
        widths=[4.8, 5.4, 4.4],
        caption="表 3-8  视图清单",
        font_size=8.5,
        left_cols=(0, 1, 2),
    )

    add_heading(doc, "（2）函数设计", 4)
    add_body(doc,
        "选课和退课各有一个数据库函数，是写入 enrollment 的唯一路径。函数在调用方事务内"
        "执行，不自行提交；异常消息使用“CODE|中文说明”格式，Django 解析后映射为接口错误码。")
    add_table(doc,
        ["函数", "签名", "作用"],
        [
            ["fn_select_class", "fn_select_class(p_student_id bigint, p_teaching_class_id bigint) returns bigint", "锁定教学班行和学生行，依次校验学生、班级状态、窗口、重复、同课程、容量、时间冲突、重修资格，插入 selected 记录并返回 enrollment_id"],
            ["fn_drop_class", "fn_drop_class(p_student_id bigint, p_teaching_class_id bigint) returns void", "查找 selected 记录，校验退课截止时间，改为 dropped 并写入 dropped_at"],
        ],
        widths=[3.6, 5.6, 5.4],
        caption="表 3-9  函数清单",
        font_size=8.5,
        left_cols=(0, 1, 2),
    )

    add_heading(doc, "（3）触发器与约束", 4)
    add_body(doc,
        "触发器是函数的兜底，防止绕过函数直接写表。教室冲突用 PostgreSQL EXCLUDE 约束"
        "硬保证；教师冲突、学生冲突、同班排课自冲突、容量、同课程、重修、教学班状态和"
        "成绩项归属用触发器；成绩项权重和用可延迟约束触发器在事务提交时校验。")
    add_table(doc,
        ["触发器/约束", "事件", "行为", "错误码"],
        [
            ["ex_class_schedule_room", "class_schedule INSERT/UPDATE", "同教室、同星期、节次区间和周次区间重叠即拒绝", "ROOM_CONFLICT"],
            ["trg_schedule_self_conflict", "class_schedule BEFORE", "同一教学班两条排课不能在同一时间重叠", "TIME_CONFLICT"],
            ["trg_enrollment_capacity", "enrollment BEFORE", "锁定教学班行并统计已选人数，达到容量拒绝", "CLASS_FULL"],
            ["trg_enrollment_same_course", "enrollment BEFORE", "同一学生、学期、课程不能有第二个 selected 班", "SAME_COURSE_SELECTED"],
            ["trg_enrollment_time_conflict", "enrollment BEFORE", "与同学期其他已选课程排课重叠即拒绝", "TIME_CONFLICT"],
            ["trg_enrollment_retake", "enrollment BEFORE", "已合格拒绝；有不及格完整总评则置 type=retake", "ALREADY_PASSED"],
            ["trg_class_status_guard", "teaching_class BEFORE", "open 前必须有主讲和排课；有选课记录时限制关闭/取消/降容量/改课程学期", "CLASS_NOT_READY 等"],
            ["trg_schedule_teacher_conflict", "class_schedule BEFORE", "同一教师同学期不能有重叠排课", "TEACHER_CONFLICT"],
            ["trg_schedule_student_conflict", "class_schedule BEFORE", "已选学生不能因新排课与其他课程冲突", "TIME_CONFLICT"],
            ["trg_class_teacher_conflict", "teaching_class BEFORE", "教师被分到两个时间重叠的教学班时拒绝", "TEACHER_CONFLICT"],
            ["trg_grade_item_match", "grade BEFORE", "成绩项必须属于该选课所在教学班", "GRADE_ITEM_MISMATCH"],
            ["trg_grade_item_weight", "grade_item AFTER，DEFERRABLE", "事务提交时检查该班成绩项权重和，有成绩项必须为 100", "WEIGHT_SUM_INVALID"],
        ],
        widths=[4.0, 2.8, 4.0, 3.8],
        caption="表 3-10  触发器与约束清单",
        font_size=8.0,
        left_cols=(0, 1, 2),
    )

    add_heading(doc, "（4）索引设计", 4)
    add_body(doc,
        "索引围绕高频查询建立：学生按状态查选课、教学班按状态统计人数、成绩按选课和"
        "成绩项查询、排课按教学班和时间查询。部分唯一索引保证业务唯一性，不需要应用层"
        "先查后写。主要索引见表 3-11。")
    add_table(doc,
        ["索引", "表/列", "用途"],
        [
            ["uq_enrollment_selected", "enrollment(student_id, teaching_class_id) WHERE status='selected'", "同一学生同一教学班只能有一条有效选课"],
            ["idx_enrollment_student_status", "enrollment(student_id, status)", "学生课表、成绩、选课历史"],
            ["idx_enrollment_class_status", "teaching_class_id, status", "教学班名单、容量统计"],
            ["idx_grade_enrollment", "grade(enrollment_id)", "按选课查成绩项"],
            ["idx_class_semester_status", "teaching_class(semester_id, status)", "按学期查开放教学班"],
            ["idx_schedule_time", "class_schedule(weekday, period_start, period_end)", "时间冲突与课表查询"],
            ["uq_semester_current", "semester(is_current) WHERE is_current", "最多一个当前学期"],
        ],
        widths=[4.6, 6.0, 4.0],
        caption="表 3-11  主要索引",
        font_size=8.5,
        left_cols=(0, 1, 2),
    )

    add_heading(doc, "3.2.3  数据库数据样例", 3)
    add_body(doc,
        "以下数据来自 seed_demo 生成的演示库（2026-12-05），用于展示表结构和查询结果。"
        "演示库包含 2 个学院、4 个专业、8 名学生、5 名教师、14 门课程、30 个教学班和"
        "26 条选课记录。表 3-12 至表 3-14 分别给出教学班、选课和成绩样例。")
    add_table(doc,
        ["课序号", "课程", "教师", "容量", "状态"],
        [[r["class_code"], r["course_name"], r["teacher_name"] or "—", r["capacity"], r["status"]] for r in DATA["teaching_classes"][:6]],
        widths=[5.0, 3.6, 2.0, 1.6, 2.4],
        caption="表 3-12  teaching_class 数据样例",
        font_size=8.5,
    )
    add_table(doc,
        ["学号", "学生", "课程", "课序号", "状态", "类型"],
        [[r["student_no"], r["student_name"], r["course_name"], r["class_code"], r["status"], r["type"]] for r in DATA["enrollments"][:8]],
        widths=[2.0, 1.6, 3.2, 4.6, 1.8, 1.4],
        caption="表 3-13  enrollment 数据样例",
        font_size=8.5,
    )
    add_table(doc,
        ["学号", "姓名", "成绩项", "权重", "分数"],
        [[r["student_no"], r["student_name"], r["item_name"], f"{r['weight']:.2f}", f"{r['score']:.2f}"] for r in DATA["grades"]],
        widths=[2.6, 2.0, 2.6, 2.0, 5.4],
        caption="表 3-14  grade 数据样例",
    )

    add_body(doc,
        "课程要求至少完成四条多表查询。下面给出本系统对应的 SQL 和真实结果。")
    add_code(doc, """
SELECT s.student_no, c.code AS course_code, c.name AS course_name,
       tc.class_code, t.name AS teacher_name,
       cs.weekday, cs.period_start, cs.period_end,
       cs.week_start, cs.week_end,
       cr.building || '-' || cr.room_no AS classroom
FROM enrollment e
JOIN student s ON s.id = e.student_id
JOIN teaching_class tc ON tc.id = e.teaching_class_id
JOIN course c ON c.id = tc.course_id
LEFT JOIN teacher t ON t.id = tc.teacher_id
LEFT JOIN class_schedule cs ON cs.teaching_class_id = tc.id
LEFT JOIN classroom cr ON cr.id = cs.classroom_id
WHERE e.status = 'selected'
  AND s.student_no = '2024001'
  AND tc.semester_id = 12
ORDER BY cs.weekday, cs.period_start;
""", caption="SQL 1  查询某学生本学期所选的教学班")
    add_table(doc,
        ["课程号", "课程名", "课序号", "教师", "时间", "教室"],
        [[r["course_code"], r["course_name"], r["class_code"], r["teacher_name"], _period(r), r["classroom"]] for r in DATA["q01"][:4]],
        widths=[2.2, 2.8, 4.0, 1.6, 2.4, 1.6],
        caption="表 3-15  SQL 1 查询结果（节选）",
        font_size=8.5,
        left_cols=(1,),
    )
    add_body(doc,
        "该查询以 student_no 定位学生，再通过 enrollment 找教学班，连接 course、teacher、"
        "class_schedule 和 classroom。连接条件是各表主外键；过滤条件是 selected 和当前"
        "学期；排序按星期和节次，直接对应课表展示。")

    add_code(doc, """
SELECT t.teacher_no, t.name AS teacher_name,
       c.code AS course_code, c.name AS course_name,
       tc.class_code, tc.capacity,
       COUNT(e.id) FILTER (WHERE e.status = 'selected') AS selected_count
FROM teaching_class tc
JOIN teacher t ON t.id = tc.teacher_id
JOIN course c ON c.id = tc.course_id
LEFT JOIN enrollment e ON e.teaching_class_id = tc.id
WHERE t.teacher_no = 'T001' AND tc.semester_id = 12
GROUP BY t.teacher_no, t.name, c.code, c.name, tc.class_code, tc.capacity
ORDER BY c.code, tc.class_code;
""", caption="SQL 2  查询某教师本学期承担的教学班及课程")
    add_table(doc,
        ["课程号", "课程名", "课序号", "容量", "已选"],
        [[r["course_code"], r["course_name"], r["class_code"], r["capacity"], r["selected_count"]] for r in DATA["q02"]],
        widths=[2.4, 3.6, 5.0, 1.8, 1.8],
        caption="表 3-16  SQL 2 查询结果",
        left_cols=(1,),
    )
    add_body(doc,
        "该查询按 teaching_class.teacher_id 过滤教师，连接 course 取课程信息，左连接 "
        "enrollment 统计已选人数。COUNT 使用 FILTER 只统计 selected，退课记录不计入。")

    add_code(doc, """
SELECT course_code, course_name, class_count, selected_count
FROM v_course_enrollment
WHERE semester_id = 12
ORDER BY selected_count DESC, course_code;
""", caption="SQL 3  统计每门课程或教学班的选课人数")
    add_table(doc,
        ["课程号", "课程名", "教学班数", "选课人数"],
        [[r["course_code"], r["course_name"], r["class_count"], r["selected_count"]] for r in DATA["q03"][:8]],
        widths=[3.0, 6.0, 2.8, 2.8],
        caption="表 3-17  SQL 3 查询结果（前 8 行）",
        left_cols=(1,),
    )
    add_body(doc,
        "该查询直接使用 v_course_enrollment 视图。视图按课程和学期分组，统计教学班数量"
        "和所有教学班已选人数合计；教学班粒度的统计使用 v_class_enrollment。")

    add_code(doc, """
SELECT s.student_no, s.name, m.name AS major_name,
       a.avg_score, a.course_count
FROM v_student_avg_score a
JOIN student s ON s.id = a.student_id
LEFT JOIN major m ON m.id = s.major_id
WHERE a.scope = 'all'
ORDER BY a.avg_score DESC, s.student_no
LIMIT 10;
""", caption="SQL 4  查询平均成绩排名前 10 的学生")
    add_table(doc,
        ["排名", "学号", "姓名", "专业", "平均分", "课程数"],
        [[i + 1, r["student_no"], r["name"], r["major_name"], f"{r['avg_score']:.2f}", r["course_count"]] for i, r in enumerate(DATA["q04"])],
        widths=[1.2, 2.2, 2.0, 4.2, 2.4, 2.6],
        caption="表 3-18  SQL 4 查询结果",
        left_cols=(3,),
    )
    add_body(doc,
        "平均分只统计最高合格总评：v_student_course_best 先按学生和课程取最高合格总评，"
        "v_student_avg_score 再按学生做算术平均，不按学分加权；不及格和未录完的成绩不"
        "参与平均。当前演示库只有 3 名学生有完整合格成绩，因此结果不足 10 行。")
    add_body(doc,
        "从执行计划看，SQL 1 的 student_no 走唯一索引，teaching_class、course、teacher "
        "和 class_schedule 走主键或外键索引；由于演示数据只有 26 条选课，规划器对 "
        "enrollment 选择顺序扫描。数据量增大后，idx_enrollment_student_status、"
        "idx_class_semester_status 和 idx_schedule_time 会承担过滤与连接。SQL 3 在视图"
        "内做 Hash Join 和 GroupAggregate，当前耗时约 0.13 ms。索引的目的不是让每条小"
        "查询都走索引，而是保证数据量增长后仍有稳定的访问路径。",
        align=WD_ALIGN_PARAGRAPH.LEFT)

    add_heading(doc, "3.3  功能模块流程图与时序图", 2)
    add_heading(doc, "3.3.1  登录与角色路由", 3)
    add_body(doc,
        "登录与角色路由的时序如下。用户在前端输入学号/工号与密码，前端调用 "
        "POST /api/auth/login；Django 查询 account 及其关联的 student 或 teacher，校验"
        "密码哈希后签发 access 和 refresh JWT；前端把 token 存入 localStorage，按 role "
        "跳转到学生端、教师端或 Django Admin。后续请求带 Authorization: Bearer <access>，"
        "DRF 校验 JWT、角色和对象级权限后再访问数据库。access 默认 60 分钟，401 时先用"
        "refresh 换新 access，失败则回到登录页。")
    add_heading(doc, "3.3.2  选课流程", 3)
    add_body(doc, "选课流程如图 3-3 所示。")
    add_figure(doc, os.path.join(DIAG, "select_flow.png"), 11.6, "图 3-3  选课流程图")
    add_body(doc,
        "学生提交选课后，fn_select_class 先对教学班行和学生行执行 SELECT ... FOR UPDATE："
        "前者锁容量，后者串行化同一学生的并发选课。随后依次校验学生与账号有效、教学班为 "
        "open、当前时间在选课窗口内、未选同一教学班、本学期未选同课程、已选人数小于容量、"
        "与已选课程无时间重叠，并做重修资格判定。全部通过后插入 status='selected' 的记录，"
        "返回 enrollment_id；任一判断失败即回滚事务并返回对应错误码。")
    add_body(doc,
        "数据库触发器会对同一规则再校验一次，防止绕过函数直接写表。容量统计只算 "
        "status='selected'；时间冲突只看学生已选课程，星期相同、节次区间重叠、周次区间"
        "重叠三个条件同时满足才算冲突；1–8 周与 9–16 周不冲突。重修判定规则是：历史最高"
        "合格总评 >= 60 拒绝，有不及格完整总评允许并标记 retake，没有完整历史总评按 normal "
        "处理。")

    add_heading(doc, "3.3.3  成绩项配置与成绩录入流程", 3)
    add_body(doc, "成绩项配置与成绩录入流程如图 3-4 所示。")
    add_figure(doc, os.path.join(DIAG, "grade_flow.png"), 11.6, "图 3-4  成绩项配置与成绩录入流程图")
    add_body(doc,
        "教师进入教学班后，先配置或确认成绩项；已有成绩时成绩项锁定，避免改权重导致历史"
        "总评失真。成绩项保存时校验名称非空、不重复、权重在 0–100 之间，并且同一教学班"
        "权重合计为 100。权重和的最终校验由可延迟约束触发器 trg_grade_item_weight 在事务"
        "提交时完成，因此教师可以逐条插入成绩项，只要提交时合计正确即可。")
    add_body(doc,
        "成绩录入按“学生 × 成绩项”矩阵批量提交。后端校验分数 0–100、成绩项属于该教学班、"
        "学生属于该教学班，已存在的 (enrollment_id, grade_item_id) 执行更新，不存在则插入。"
        "总评不落库，由视图 v_enrollment_total 计算：总分 = SUM(score × weight) / 100，"
        "保留两位小数；任一分项未录或没有成绩项时总评为 NULL，is_pass 也为 NULL。"
        "教师统计页只统计 total_score 非空的已选学生，按总评做班内排名。")
