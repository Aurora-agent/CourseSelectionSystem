from django.apps import AppConfig


class DbObjectsConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.db"
    label = "db_objects"
    verbose_name = "数据库对象"
