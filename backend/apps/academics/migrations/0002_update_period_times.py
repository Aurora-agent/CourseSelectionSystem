from datetime import time

from django.db import migrations

# 2026-11-28 按教务时间表更正 1–12 节起止时间。
NEW_TIMES = {
    1: ("08:15", "09:00"),
    2: ("09:10", "09:55"),
    3: ("10:15", "11:00"),
    4: ("11:10", "11:55"),
    5: ("13:50", "14:35"),
    6: ("14:45", "15:30"),
    7: ("15:40", "16:25"),
    8: ("16:45", "17:30"),
    9: ("17:40", "18:25"),
    10: ("19:20", "20:05"),
    11: ("20:15", "21:00"),
    12: ("21:10", "21:55"),
}

OLD_TIMES = {
    1: ("08:00", "08:45"),
    2: ("08:55", "09:40"),
    3: ("10:00", "10:45"),
    4: ("10:55", "11:40"),
    5: ("14:00", "14:45"),
    6: ("14:55", "15:40"),
    7: ("16:00", "16:45"),
    8: ("16:55", "17:40"),
    9: ("19:00", "19:45"),
    10: ("19:55", "20:40"),
    11: ("20:50", "21:35"),
    12: ("21:45", "22:30"),
}


def _apply_times(apps, schema_editor, times):
    Period = apps.get_model("academics", "Period")
    database_alias = schema_editor.connection.alias
    for period_no, (start, end) in times.items():
        Period.objects.using(database_alias).filter(period_no=period_no).update(
            start_time=time.fromisoformat(start),
            end_time=time.fromisoformat(end),
        )


def forwards(apps, schema_editor):
    _apply_times(apps, schema_editor, NEW_TIMES)


def backwards(apps, schema_editor):
    _apply_times(apps, schema_editor, OLD_TIMES)


class Migration(migrations.Migration):
    dependencies = [
        ("academics", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),
    ]
