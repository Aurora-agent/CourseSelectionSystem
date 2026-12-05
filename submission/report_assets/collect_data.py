# -*- coding: utf-8 -*-
import os, json, sys
sys.stdout.reconfigure(encoding="utf-8")
import psycopg2
env = {}
for line in open('.env', encoding='utf-8'):
    line = line.strip()
    if line and not line.startswith('#') and '=' in line:
        k, v = line.split('=', 1); env[k.strip()] = v.strip()
c = psycopg2.connect(dbname=env['DB_NAME'], user=env['DB_USER'], password=env['DB_PASSWORD'], host=env['DB_HOST'], port=env['DB_PORT'])
cur = c.cursor()

def rows(sql, args=None):
    cur.execute(sql, args)
    cols = [d[0] for d in cur.description]
    return [dict(zip(cols, r)) for r in cur.fetchall()]

def conv(v):
    if hasattr(v, 'isoformat'):
        return v.isoformat()
    if isinstance(v, (int, float, str)) or v is None:
        return v
    try:
        return float(v)
    except Exception:
        return str(v)

data = {}
tables = ['department','major','student','teacher','account','course','semester','classroom','period','teaching_class','class_schedule','enrollment','grade_item','grade']
data['counts'] = {}
for t in tables:
    cur.execute(f'select count(*) from {t}')
    data['counts'][t] = cur.fetchone()[0]

def clean(rs):
    return [{k: conv(v) for k, v in r.items()} for r in rs]

data['students'] = clean(rows("select student_no, name, gender, enrollment_year, admin_class, is_active from student order by student_no limit 6"))
data['courses'] = clean(rows("select code, name, credits, description from course order by code limit 6"))
data['teaching_classes'] = clean(rows("select tc.class_code, c.code as course_code, c.name as course_name, t.name as teacher_name, tc.capacity, tc.status from teaching_class tc join course c on c.id=tc.course_id left join teacher t on t.id=tc.teacher_id where tc.semester_id=12 order by c.code, tc.class_code limit 8"))
data['enrollments'] = clean(rows("select s.student_no, s.name as student_name, c.code as course_code, c.name as course_name, tc.class_code, e.status, e.type, e.selected_at from enrollment e join student s on s.id=e.student_id join teaching_class tc on tc.id=e.teaching_class_id join course c on c.id=tc.course_id order by e.id limit 10"))
data['grade_items'] = clean(rows("select tc.class_code, gi.name, gi.weight, gi.sort_order from grade_item gi join teaching_class tc on tc.id=gi.teaching_class_id where tc.id=83 order by gi.sort_order"))
data['grades'] = clean(rows("select s.student_no, s.name as student_name, gi.name as item_name, gi.weight, g.score from grade g join enrollment e on e.id=g.enrollment_id join student s on s.id=e.student_id join grade_item gi on gi.id=g.grade_item_id where e.teaching_class_id=83 order by s.student_no, gi.sort_order"))

data['q01'] = clean(rows("""
select s.student_no, c.code as course_code, c.name as course_name, tc.class_code, t.name as teacher_name,
       cs.weekday, cs.period_start, cs.period_end, cs.week_start, cs.week_end,
       cr.building || '-' || cr.room_no as classroom
from enrollment e
join student s on s.id=e.student_id
join teaching_class tc on tc.id=e.teaching_class_id
join course c on c.id=tc.course_id
left join teacher t on t.id=tc.teacher_id
left join class_schedule cs on cs.teaching_class_id=tc.id
left join classroom cr on cr.id=cs.classroom_id
where e.status='selected' and s.student_no='2024001' and tc.semester_id=12
order by cs.weekday, cs.period_start
"""))
data['q02'] = clean(rows("""
select t.teacher_no, t.name as teacher_name, c.code as course_code, c.name as course_name,
       tc.class_code, tc.capacity,
       count(e.id) filter (where e.status='selected') as selected_count
from teaching_class tc
join teacher t on t.id=tc.teacher_id
join course c on c.id=tc.course_id
left join enrollment e on e.teaching_class_id=tc.id
where t.teacher_no='T001' and tc.semester_id=12
group by t.teacher_no, t.name, c.code, c.name, tc.class_code, tc.capacity
order by c.code, tc.class_code
"""))
data['q03'] = clean(rows("""
select course_code, course_name, class_count, selected_count
from v_course_enrollment
where semester_id=12
order by selected_count desc, course_code
"""))
data['q04'] = clean(rows("""
select s.student_no, s.name, m.name as major_name, a.avg_score, a.course_count
from v_student_avg_score a
join student s on s.id=a.student_id
left join major m on m.id=s.major_id
where a.scope='all'
order by a.avg_score desc, s.student_no
limit 10
"""))
data['class_enrollment'] = clean(rows("""
select class_code, capacity, selected_count, remaining, status
from v_class_enrollment
where semester_id=12
order by class_code
limit 10
"""))
json.dump(data, open('../submission/report_assets/report_data.json','w',encoding='utf-8'), ensure_ascii=False, indent=2)
print(json.dumps(data, ensure_ascii=False, indent=2)[:4000])
c.close()
