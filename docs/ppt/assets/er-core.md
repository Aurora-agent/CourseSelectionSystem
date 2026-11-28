# 封面用核心 ER 线稿

只保留课程、教学班、学生、选课、成绩项、成绩六个实体，用于封面右侧；完整 14 表 ER 见 `docs/er-diagram.md`。

```mermaid
erDiagram
    COURSE ||--o{ TEACHING_CLASS : "开设"
    STUDENT ||--o{ ENROLLMENT : "选课"
    TEACHING_CLASS ||--o{ ENROLLMENT : "被选"
    TEACHING_CLASS ||--o{ GRADE_ITEM : "设置"
    ENROLLMENT ||--o{ GRADE : "获得"
    GRADE_ITEM ||--o{ GRADE : "对应"
```
