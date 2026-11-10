export type CourseCategory = 'core' | 'lab' | 'math' | 'general';

export interface TimeSlotItem {
  dayOfWeek: 1 | 2 | 3 | 4 | 5 | 6 | 7; // 1 = 周一 ... 5 = 周五, 6 = 周六, 7 = 周日
  startPeriod: number; // 1..10
  endPeriod: number;   // 1..10
  startWeek: number;   // 1..16
  endWeek: number;     // 1..16
  weekType: 'all' | 'odd' | 'even'; // 全周 | 单周 | 双周
  room: string;
  building: string;
}

export interface CourseSection {
  id: string;
  sectionCode: string; // e.g., "CS101-01"
  courseCode: string;  // e.g., "CS101"
  courseName: string;  // e.g., "数据库原理"
  englishName: string;
  category: CourseCategory;
  categoryLabel: string;
  department: string;
  credits: number;
  hoursPerWeek: number;
  instructor: {
    id: string;
    name: string;
    title: string;
    office: string;
    email: string;
  };
  capacity: number;
  enrolledCount: number;
  schedules: TimeSlotItem[];
  examTime: string;
  examMode: '闭卷笔试' | '开卷机考' | '课程大作业与答辩';
  gradingWeights: {
    attendanceAndHomework: number;
    labProject: number;
    finalExam: number;
  };
  description: string;
  prerequisites: string[];
  djangoModelHint: string;
}

export interface GradeRecord {
  id: string;
  semester: string;
  courseCode: string;
  sectionCode: string;
  courseName: string;
  category: CourseCategory;
  categoryLabel: string;
  credits: number;
  instructorName: string;
  regularScore: number;
  labScore: number;
  finalScore: number;
  totalScore: number;
  gpaPoint: number;
  letterGrade: string;
  rankInSection: string;
}

export interface PeriodTime {
  period: number;
  label: string;
  start: string;
  end: string;
  block: 'morning' | 'afternoon' | 'evening';
  blockLabel: string;
}

export const PERIOD_TIMES: PeriodTime[] = [
  { period: 1, label: '01', start: '08:00', end: '08:45', block: 'morning', blockLabel: '上午 · Morning' },
  { period: 2, label: '02', start: '08:55', end: '09:40', block: 'morning', blockLabel: '上午 · Morning' },
  { period: 3, label: '03', start: '10:00', end: '10:45', block: 'morning', blockLabel: '上午 · Morning' },
  { period: 4, label: '04', start: '10:55', end: '11:40', block: 'morning', blockLabel: '上午 · Morning' },
  { period: 5, label: '05', start: '14:00', end: '14:45', block: 'afternoon', blockLabel: '下午 · Afternoon' },
  { period: 6, label: '06', start: '14:55', end: '15:40', block: 'afternoon', blockLabel: '下午 · Afternoon' },
  { period: 7, label: '07', start: '16:00', end: '16:45', block: 'afternoon', blockLabel: '下午 · Afternoon' },
  { period: 8, label: '08', start: '16:55', end: '17:40', block: 'afternoon', blockLabel: '下午 · Afternoon' },
  { period: 9, label: '09', start: '19:00', end: '19:45', block: 'evening', blockLabel: '晚间 · Evening' },
  { period: 10, label: '10', start: '19:55', end: '20:40', block: 'evening', blockLabel: '晚间 · Evening' },
];

export const STUDENT_PROFILE = {
  studentId: '2024310829',
  name: '张三',
  pinyin: 'ZHANG SAN',
  role: '本科生 · 大三上',
  college: '计算机科学与技术学院',
  major: '计算机科学与技术（数据库与系统方向）',
  classCode: '计科 2402 班',
  advisor: '李明 教授',
  enrollmentYear: 2024,
  expectedGraduation: '2028-06',
  currentTerm: '2026-2027 秋季学期',
  cumulativeGpa: 3.84,
  completedCredits: 86.5,
  requiredTotalCredits: 150.0,
  maxTermCredits: 26.0,
  minTermCredits: 14.0,
};

export const ALL_COURSE_SECTIONS: CourseSection[] = [
  {
    id: 'sec-cs101-01',
    sectionCode: 'CS101-01',
    courseCode: 'CS101',
    courseName: '数据库原理',
    englishName: 'Principles of Database Systems',
    category: 'core',
    categoryLabel: '专业核心课',
    department: '计算机科学与技术学院',
    credits: 4.0,
    hoursPerWeek: 4,
    instructor: {
      id: 'inst-liming',
      name: '李明',
      title: '教授',
      office: '理科二号楼 412',
      email: 'liming@cs.edu.cn',
    },
    capacity: 60,
    enrolledCount: 56,
    schedules: [
      {
        dayOfWeek: 1,
        startPeriod: 1,
        endPeriod: 2,
        startWeek: 1,
        endWeek: 16,
        weekType: 'all',
        room: '教五-302',
        building: '第五教学楼',
      },
      {
        dayOfWeek: 3,
        startPeriod: 3,
        endPeriod: 4,
        startWeek: 1,
        endWeek: 16,
        weekType: 'all',
        room: '教五-302',
        building: '第五教学楼',
      },
    ],
    examTime: '2027-01-11 09:00–11:00',
    examMode: '闭卷笔试',
    gradingWeights: {
      attendanceAndHomework: 20,
      labProject: 30,
      finalExam: 50,
    },
    description:
      '系统讲授关系代数、SQL语言规范、关系数据库规范化理论（BCNF/3NF）、B+树索引、查询优化器原理、ACID事务并发控制（MVCC与两阶段锁）及日志恢复机制。课程配套 Astro + Django 选课系统综合大作业。',
    prerequisites: ['CS100 数据结构与算法', 'MA102 离散数学'],
    djangoModelHint: 'Section.objects.select_related("course", "instructor").prefetch_related("timeslots")',
  },
  {
    id: 'sec-cs204-02',
    sectionCode: 'CS204-02',
    courseCode: 'CS204',
    courseName: '操作系统内核设计',
    englishName: 'Operating System Kernel Design',
    category: 'core',
    categoryLabel: '专业核心课',
    department: '计算机科学与技术学院',
    credits: 4.0,
    hoursPerWeek: 4,
    instructor: {
      id: 'inst-chenhua',
      name: '陈华',
      title: '副教授',
      office: '理科二号楼 308',
      email: 'chenhua@cs.edu.cn',
    },
    capacity: 50,
    enrolledCount: 48,
    schedules: [
      {
        dayOfWeek: 2,
        startPeriod: 3,
        endPeriod: 4,
        startWeek: 1,
        endWeek: 16,
        weekType: 'all',
        room: '教三-205',
        building: '第三教学楼',
      },
      {
        dayOfWeek: 4,
        startPeriod: 1,
        endPeriod: 2,
        startWeek: 1,
        endWeek: 16,
        weekType: 'all',
        room: '教三-205',
        building: '第三教学楼',
      },
    ],
    examTime: '2027-01-13 14:00–16:00',
    examMode: '闭卷笔试',
    gradingWeights: {
      attendanceAndHomework: 15,
      labProject: 40,
      finalExam: 45,
    },
    description:
      '围绕 RISC-V 架构深入剖析进程调度、虚拟内存页表管理、写时复制（Copy-on-Write）、文件系统日志层与系统调用中断陷入机制。',
    prerequisites: ['CS105 计算机组成原理'],
    djangoModelHint: 'Enrollment.objects.filter(student=request.user.student, term="2026-FALL")',
  },
  {
    id: 'sec-cs305-01',
    sectionCode: 'CS305-01',
    courseCode: 'CS305',
    courseName: '数据库系统综合实验',
    englishName: 'Database Systems Capstone Lab',
    category: 'lab',
    categoryLabel: '专业实践课',
    department: '计算机科学与技术学院',
    credits: 2.5,
    hoursPerWeek: 3,
    instructor: {
      id: 'inst-liming',
      name: '李明',
      title: '教授',
      office: '理科二号楼 412',
      email: 'liming@cs.edu.cn',
    },
    capacity: 40,
    enrolledCount: 39,
    schedules: [
      {
        dayOfWeek: 2,
        startPeriod: 5,
        endPeriod: 7,
        startWeek: 1,
        endWeek: 16,
        weekType: 'all',
        room: '计算中心-B401',
        building: '信息科学实验楼',
      },
    ],
    examTime: '第 16 周随堂验收答辩',
    examMode: '课程大作业与答辩',
    gradingWeights: {
      attendanceAndHomework: 20,
      labProject: 80,
      finalExam: 0,
    },
    description:
      '基于 PostgreSQL + Django REST Framework + Astro 构建高并发高校教务选课与成绩管理平台，要求实现悲观锁/乐观锁选课防超卖、时间冲突 SQL 触发器校验与 GPA 视图统计。',
    prerequisites: ['CS101 数据库原理（同步修读）'],
    djangoModelHint: 'with transaction.atomic(): Section.objects.select_for_update().get(pk=sec_id)',
  },
  {
    id: 'sec-ma203-01',
    sectionCode: 'MA203-01',
    courseCode: 'MA203',
    courseName: '概率论与数理统计',
    englishName: 'Probability and Mathematical Statistics',
    category: 'math',
    categoryLabel: '数理基础课',
    department: '数学科学学院',
    credits: 3.0,
    hoursPerWeek: 3,
    instructor: {
      id: 'inst-zhou',
      name: '周文渊',
      title: '教授',
      office: '数学楼 215',
      email: 'zhouwy@math.edu.cn',
    },
    capacity: 90,
    enrolledCount: 74,
    schedules: [
      {
        dayOfWeek: 4,
        startPeriod: 5,
        endPeriod: 6,
        startWeek: 1,
        endWeek: 16,
        weekType: 'all',
        room: '教二-101',
        building: '第二教学楼',
      },
      {
        dayOfWeek: 5,
        startPeriod: 3,
        endPeriod: 4,
        startWeek: 1,
        endWeek: 16,
        weekType: 'odd',
        room: '教二-101',
        building: '第二教学楼',
      },
    ],
    examTime: '2027-01-08 09:00–11:00',
    examMode: '闭卷笔试',
    gradingWeights: {
      attendanceAndHomework: 30,
      labProject: 0,
      finalExam: 70,
    },
    description:
      '涵盖随机变量分布、多维随机向量、大数定律与中心极限定理、参数极大似然估计、假设检验与贝叶斯推断基础。',
    prerequisites: ['MA101 高等数学 A'],
    djangoModelHint: 'TimeSlot.objects.filter(week_type__in=["all", current_parity])',
  },
  {
    id: 'sec-cs208-01',
    sectionCode: 'CS208-01',
    courseCode: 'CS208',
    courseName: '计算机网络体系结构',
    englishName: 'Computer Network Architecture',
    category: 'core',
    categoryLabel: '专业核心课',
    department: '计算机科学与技术学院',
    credits: 3.5,
    hoursPerWeek: 3,
    instructor: {
      id: 'inst-lin',
      name: '林致远',
      title: '副教授',
      office: '理科二号楼 510',
      email: 'linzy@cs.edu.cn',
    },
    capacity: 65,
    enrolledCount: 61,
    schedules: [
      {
        dayOfWeek: 1,
        startPeriod: 5,
        endPeriod: 6,
        startWeek: 1,
        endWeek: 16,
        weekType: 'all',
        room: '教五-208',
        building: '第五教学楼',
      },
      {
        dayOfWeek: 5,
        startPeriod: 1,
        endPeriod: 2,
        startWeek: 2,
        endWeek: 16,
        weekType: 'even',
        room: '计算中心-A203',
        building: '信息科学实验楼',
      },
    ],
    examTime: '2027-01-15 09:00–11:00',
    examMode: '闭卷笔试',
    gradingWeights: {
      attendanceAndHomework: 20,
      labProject: 25,
      finalExam: 55,
    },
    description:
      '系统分析 TCP/IP 协议栈、拥塞控制算法（BBR/CUBIC）、BGP 路由收敛、DNS 与 HTTP/3 QUIC 传输层演进，包含 Wireshark 抓包与路由器配置实验。',
    prerequisites: ['CS105 计算机组成原理'],
    djangoModelHint: 'CourseSection.objects.annotate(remaining=F("capacity") - Count("enrollments"))',
  },
  {
    id: 'sec-hu108-01',
    sectionCode: 'HU108-01',
    courseCode: 'HU108',
    courseName: '现代建筑与空间美学',
    englishName: 'Modern Architecture & Spatial Aesthetics',
    category: 'general',
    categoryLabel: '通识人文选修',
    department: '建筑与城市规划学院',
    credits: 2.0,
    hoursPerWeek: 2,
    instructor: {
      id: 'inst-su',
      name: '苏清河',
      title: '副教授',
      office: '建筑馆 302',
      email: 'suqh@arch.edu.cn',
    },
    capacity: 80,
    enrolledCount: 78,
    schedules: [
      {
        dayOfWeek: 3,
        startPeriod: 9,
        endPeriod: 10,
        startWeek: 1,
        endWeek: 14,
        weekType: 'all',
        room: '人文楼-报告厅',
        building: '人文社科楼',
      },
    ],
    examTime: '第 14 周提交建筑空间分析图集',
    examMode: '课程大作业与答辩',
    gradingWeights: {
      attendanceAndHomework: 40,
      labProject: 60,
      finalExam: 0,
    },
    description:
      '从包豪斯学派、路易斯·康到瑞士极简主义建筑，探讨光线、混凝土肌理、比例秩序与现代公共空间的人文体验。',
    prerequisites: ['无先修要求'],
    djangoModelHint: 'Course.objects.filter(category="general", is_active=True)',
  },
  // Additional available sections for Enrollment / Search & Conflict Demo
  {
    id: 'sec-cs210-01',
    sectionCode: 'CS210-01',
    courseCode: 'CS210',
    courseName: '人工智能与机器学习导论',
    englishName: 'Introduction to AI & Machine Learning',
    category: 'lab',
    categoryLabel: '专业选修课',
    department: '计算机科学与技术学院',
    credits: 3.0,
    hoursPerWeek: 3,
    instructor: {
      id: 'inst-wang',
      name: '王海涛',
      title: '教授',
      office: '智能楼 601',
      email: 'wanght@cs.edu.cn',
    },
    capacity: 60,
    enrolledCount: 59,
    schedules: [
      {
        dayOfWeek: 1,
        startPeriod: 1,
        endPeriod: 2,
        startWeek: 1,
        endWeek: 16,
        weekType: 'all',
        room: '教四-108',
        building: '第四教学楼',
      },
      {
        dayOfWeek: 4,
        startPeriod: 7,
        endPeriod: 8,
        startWeek: 1,
        endWeek: 16,
        weekType: 'all',
        room: '教四-108',
        building: '第四教学楼',
      },
    ],
    examTime: '2027-01-14 14:00–16:00',
    examMode: '开卷机考',
    gradingWeights: {
      attendanceAndHomework: 20,
      labProject: 40,
      finalExam: 40,
    },
    description:
      '讲授统计学习基础、凸优化、支持向量机、深度神经网络架构与注意力机制。注意：该教学班周一 1-2 节与 CS101-01 数据库原理存在时间冲突。',
    prerequisites: ['MA103 线性代数', 'MA203 概率论与数理统计'],
    djangoModelHint: 'raise ValidationError("时间冲突：周一 第1-2节 已被 CS101-01 占用")',
  },
  {
    id: 'sec-cs312-01',
    sectionCode: 'CS312-01',
    courseCode: 'CS312',
    courseName: '编译原理与语言运行时',
    englishName: 'Compiler Principles & Runtime Systems',
    category: 'lab',
    categoryLabel: '专业选修课',
    department: '计算机科学与技术学院',
    credits: 3.5,
    hoursPerWeek: 3,
    instructor: {
      id: 'inst-zhao',
      name: '赵敏',
      title: '副教授',
      office: '理科二号楼 405',
      email: 'zhaomin@cs.edu.cn',
    },
    capacity: 45,
    enrolledCount: 31,
    schedules: [
      {
        dayOfWeek: 3,
        startPeriod: 5,
        endPeriod: 7,
        startWeek: 1,
        endWeek: 16,
        weekType: 'all',
        room: '教五-410',
        building: '第五教学楼',
      },
    ],
    examTime: '2027-01-12 14:00–16:00',
    examMode: '闭卷笔试',
    gradingWeights: {
      attendanceAndHomework: 15,
      labProject: 45,
      finalExam: 40,
    },
    description:
      '词法分析、LL/LR 语法分析器、SSA 中间表示、寄存器分配（图着色法）与 LLVM 后端代码生成实践，无课表冲突可直接选修。',
    prerequisites: ['CS100 数据结构与算法'],
    djangoModelHint: 'Enrollment.objects.create(student=student, section=section)',
  },
  {
    id: 'sec-cs318-01',
    sectionCode: 'CS318-01',
    courseCode: 'CS318',
    courseName: '分布式一致性与存储引擎',
    englishName: 'Distributed Consensus & Storage Engines',
    category: 'lab',
    categoryLabel: '专业选修课',
    department: '计算机科学与技术学院',
    credits: 3.0,
    hoursPerWeek: 2,
    instructor: {
      id: 'inst-liming',
      name: '李明',
      title: '教授',
      office: '理科二号楼 412',
      email: 'liming@cs.edu.cn',
    },
    capacity: 35,
    enrolledCount: 28,
    schedules: [
      {
        dayOfWeek: 5,
        startPeriod: 5,
        endPeriod: 6,
        startWeek: 1,
        endWeek: 16,
        weekType: 'all',
        room: '计算中心-B405',
        building: '信息科学实验楼',
      },
    ],
    examTime: '第 16 周项目路演',
    examMode: '课程大作业与答辩',
    gradingWeights: {
      attendanceAndHomework: 20,
      labProject: 80,
      finalExam: 0,
    },
    description:
      '深入剖析 LSM-Tree 存储引擎（RocksDB）、Raft 共识算法、Percolator 分布式事务协议与 Spanner TrueTime 架构。',
    prerequisites: ['CS101 数据库原理'],
    djangoModelHint: 'Section.objects.filter(schedules__day_of_week=5)',
  },
];

export const INITIAL_ENROLLED_IDS = [
  'sec-cs101-01',
  'sec-cs204-02',
  'sec-cs305-01',
  'sec-ma203-01',
  'sec-cs208-01',
  'sec-hu108-01',
];

export const HISTORICAL_GRADES: GradeRecord[] = [
  {
    id: 'gr-1',
    semester: '2025-2026 春季学期',
    courseCode: 'CS100',
    sectionCode: 'CS100-01',
    courseName: '数据结构与算法分析',
    category: 'core',
    categoryLabel: '专业核心课',
    credits: 4.5,
    instructorName: '沈括',
    regularScore: 95,
    labScore: 96,
    finalScore: 92,
    totalScore: 94,
    gpaPoint: 4.0,
    letterGrade: 'A',
    rankInSection: '3 / 64',
  },
  {
    id: 'gr-2',
    semester: '2025-2026 春季学期',
    courseCode: 'CS105',
    sectionCode: 'CS105-02',
    courseName: '计算机组成与体系结构',
    category: 'core',
    categoryLabel: '专业核心课',
    credits: 4.0,
    instructorName: '陈华',
    regularScore: 90,
    labScore: 92,
    finalScore: 88,
    totalScore: 90,
    gpaPoint: 4.0,
    letterGrade: 'A-',
    rankInSection: '7 / 58',
  },
  {
    id: 'gr-3',
    semester: '2025-2026 春季学期',
    courseCode: 'MA103',
    sectionCode: 'MA103-04',
    courseName: '高等代数与线性模型',
    category: 'math',
    categoryLabel: '数理基础课',
    credits: 3.5,
    instructorName: '周文渊',
    regularScore: 92,
    labScore: 88,
    finalScore: 86,
    totalScore: 88,
    gpaPoint: 3.7,
    letterGrade: 'B+',
    rankInSection: '14 / 85',
  },
  {
    id: 'gr-4',
    semester: '2025-2026 春季学期',
    courseCode: 'CS108',
    sectionCode: 'CS108-01',
    courseName: 'Linux 系统编程与 Shell 工具链',
    category: 'lab',
    categoryLabel: '专业实践课',
    credits: 2.0,
    instructorName: '赵敏',
    regularScore: 98,
    labScore: 95,
    finalScore: 94,
    totalScore: 95,
    gpaPoint: 4.0,
    letterGrade: 'A',
    rankInSection: '2 / 42',
  },
  {
    id: 'gr-5',
    semester: '2025-2026 秋季学期',
    courseCode: 'MA102',
    sectionCode: 'MA102-01',
    courseName: '数理逻辑与离散数学',
    category: 'math',
    categoryLabel: '数理基础课',
    credits: 4.0,
    instructorName: '吴敬梓',
    regularScore: 91,
    labScore: 90,
    finalScore: 91,
    totalScore: 91,
    gpaPoint: 4.0,
    letterGrade: 'A-',
    rankInSection: '6 / 70',
  },
  {
    id: 'gr-6',
    semester: '2025-2026 秋季学期',
    courseCode: 'HU102',
    sectionCode: 'HU102-03',
    courseName: '科技史与学术写作规范',
    category: 'general',
    categoryLabel: '通识人文选修',
    credits: 2.0,
    instructorName: '苏清河',
    regularScore: 89,
    labScore: 87,
    finalScore: 86,
    totalScore: 87,
    gpaPoint: 3.7,
    letterGrade: 'B+',
    rankInSection: '11 / 75',
  },
];
