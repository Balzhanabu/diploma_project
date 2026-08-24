"""
Заполняет базу тестовыми данными: 10 материалов, 1 проект, 10 задач.
Запуск: python seed_data.py
"""
from app.database import SessionLocal
from app.models.material import Material
from app.models.storage import Storage
from app.models.project import Project, ProjectEmployee, ProjectStatus
from app.models.task import Task, TaskPriority, TaskStatus
from app.models.employee import Employee
from datetime import date

db = SessionLocal()

# --- Материалы ---
materials_data = [
    {"name": "Оптический кабель",        "model": "ОКТ-8",       "unit": "м",   "characteristics": "8 волокон, одномодовый"},
    {"name": "Кабель UTP Cat6",           "model": "Belden 1583A","unit": "м",   "characteristics": "Категория 6, 4 пары"},
    {"name": "Коммутатор",                "model": "Cisco SG350", "unit": "шт",  "characteristics": "24 порта, управляемый"},
    {"name": "Маршрутизатор",             "model": "Cisco ISR4321","unit": "шт", "characteristics": "2 порта WAN, 2 GB RAM"},
    {"name": "Патч-панель",               "model": "Hyperline PP-19-24","unit": "шт","characteristics": "24 порта, Cat6"},
    {"name": "Розетка RJ-45",             "model": "Legrand 032180","unit": "шт","characteristics": "Двойная, Cat6"},
    {"name": "Кросс оптический",          "model": "ШКО-Д-1U-16SC","unit": "шт","characteristics": "16 портов SC/UPC"},
    {"name": "ИБП",                       "model": "APC Smart-UPS 1500","unit": "шт","characteristics": "1500 ВА, 230В"},
    {"name": "Стойка серверная",          "model": "ЦМО ШТК-М-42","unit": "шт", "characteristics": "42U, 600x800"},
    {"name": "Кабель-канал",              "model": "DKC 00573",   "unit": "м",   "characteristics": "40x25 мм, белый"},
]

created_materials = []
for m in materials_data:
    existing = db.query(Material).filter(Material.name == m["name"]).first()
    if not existing:
        mat = Material(**m)
        db.add(mat)
        db.flush()
        storage = Storage(material_id=mat.material_id, quantity=100, min_quantity=10)
        db.add(storage)
        created_materials.append(mat)
        print(f"  ✅ Материал: {mat.name}")
    else:
        created_materials.append(existing)
        print(f"  ⏭  Материал уже есть: {existing.name}")

db.flush()

# --- Проект ---
admin_emp = db.query(Employee).first()
if not admin_emp:
    print("❌ Нет ни одного сотрудника. Сначала запусти seed_admin.py")
    db.close()
    exit()

project = db.query(Project).first()
if not project:
    project = Project(
        name='Модернизация сети АО "Казахтелеком" — Алматы',
        description="Проект по модернизации и расширению телекоммуникационной инфраструктуры в г. Алматы. "
                    "Включает прокладку оптических кабелей, установку активного оборудования и настройку сети.",
        date_start=date(2026, 5, 1),
        date_end=date(2026, 8, 31),
        status=ProjectStatus.active,
        created_by=admin_emp.employee_id,
    )
    db.add(project)
    db.flush()
    db.add(ProjectEmployee(project_id=project.project_id, employee_id=admin_emp.employee_id))
    print(f"  ✅ Проект: {project.name}")
else:
    print(f"  ⏭  Проект уже есть: {project.name}")

db.flush()

# --- Задачи ---
tasks_data = [
    {
        "name": "Прокладка оптического кабеля — участок А",
        "description": "Прокладка оптического кабеля ОКТ-8 от узла связи до распределительного шкафа. Длина трассы 500 м.",
        "priority": TaskPriority.high,
        "status": TaskStatus.completed,
        "progress_percent": 100,
        "date_start": date(2026, 5, 2),
        "date_end": date(2026, 5, 10),
    },
    {
        "name": "Монтаж серверной стойки",
        "description": "Установка и заземление серверной стойки ЦМО ШТК-М-42 в серверном помещении.",
        "priority": TaskPriority.high,
        "status": TaskStatus.completed,
        "progress_percent": 100,
        "date_start": date(2026, 5, 5),
        "date_end": date(2026, 5, 8),
    },
    {
        "name": "Установка коммутаторов",
        "description": "Монтаж и базовая настройка коммутаторов Cisco SG350 в серверной стойке.",
        "priority": TaskPriority.high,
        "status": TaskStatus.in_progress,
        "progress_percent": 65,
        "date_start": date(2026, 5, 10),
        "date_end": date(2026, 5, 20),
    },
    {
        "name": "Монтаж патч-панелей",
        "description": "Установка и разварка патч-панелей Cat6 в шкафах на этажах 1–5.",
        "priority": TaskPriority.medium,
        "status": TaskStatus.in_progress,
        "progress_percent": 40,
        "date_start": date(2026, 5, 12),
        "date_end": date(2026, 5, 25),
    },
    {
        "name": "Прокладка UTP кабеля — 2 этаж",
        "description": "Прокладка кабеля UTP Cat6 от патч-панели до рабочих мест. Количество точек: 24.",
        "priority": TaskPriority.medium,
        "status": TaskStatus.in_progress,
        "progress_percent": 50,
        "date_start": date(2026, 5, 15),
        "date_end": date(2026, 5, 28),
    },
    {
        "name": "Установка розеток RJ-45",
        "description": "Монтаж двойных розеток Legrand Cat6 на рабочих местах 2 этажа.",
        "priority": TaskPriority.medium,
        "status": TaskStatus.new,
        "progress_percent": 0,
        "date_start": date(2026, 5, 20),
        "date_end": date(2026, 6, 1),
    },
    {
        "name": "Монтаж оптического кросса",
        "description": "Установка и разварка оптического кросса ШКО-Д-1U-16SC в серверной.",
        "priority": TaskPriority.high,
        "status": TaskStatus.review,
        "progress_percent": 95,
        "date_start": date(2026, 5, 8),
        "date_end": date(2026, 5, 15),
    },
    {
        "name": "Настройка маршрутизатора",
        "description": "Конфигурация маршрутизатора Cisco ISR4321: настройка OSPF, VLAN, ACL.",
        "priority": TaskPriority.high,
        "status": TaskStatus.new,
        "progress_percent": 0,
        "date_start": date(2026, 5, 25),
        "date_end": date(2026, 6, 5),
    },
    {
        "name": "Установка ИБП",
        "description": "Монтаж и подключение ИБП APC Smart-UPS 1500 для серверного оборудования.",
        "priority": TaskPriority.medium,
        "status": TaskStatus.new,
        "progress_percent": 0,
        "date_start": date(2026, 5, 22),
        "date_end": date(2026, 6, 3),
    },
    {
        "name": "Монтаж кабель-каналов",
        "description": "Установка кабель-каналов DKC 40x25 мм по периметру помещений для укладки UTP кабеля.",
        "priority": TaskPriority.low,
        "status": TaskStatus.completed,
        "progress_percent": 100,
        "date_start": date(2026, 5, 3),
        "date_end": date(2026, 5, 7),
    },
]

for t in tasks_data:
    existing = db.query(Task).filter(
        Task.project_id == project.project_id,
        Task.name == t["name"]
    ).first()
    if not existing:
        task = Task(
            project_id=project.project_id,
            employee_id=admin_emp.employee_id,
            **t,
        )
        db.add(task)
        print(f"  ✅ Задача: {t['name']}")
    else:
        print(f"  ⏭  Задача уже есть: {t['name']}")

db.commit()
print("\n🎉 Готово! Данные успешно добавлены в базу.")
db.close()
