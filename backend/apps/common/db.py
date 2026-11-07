from django.db import connection


def rows_to_dicts(cursor):
    columns = [col.name for col in cursor.description]
    return [dict(zip(columns, row)) for row in cursor.fetchall()]


def fetch_all(sql, params=None):
    with connection.cursor() as cursor:
        cursor.execute(sql, params or [])
        return rows_to_dicts(cursor)


def fetch_one(sql, params=None):
    with connection.cursor() as cursor:
        cursor.execute(sql, params or [])
        rows = rows_to_dicts(cursor)
        return rows[0] if rows else None


def call_function(sql, params):
    """执行返回标量的数据库函数，并返回第一行第一列。"""
    with connection.cursor() as cursor:
        cursor.execute(sql, params)
        row = cursor.fetchone()
        return row[0] if row else None
