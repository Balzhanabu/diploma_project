"""
Создаёт реальные отделы инфраструктуры Казахтелекома и распределяет сотрудников.
Запуск: python seed_departments.py
"""
from app.database import SessionLocal
from app.models.department import Department
from app.models.employee import Employee

db = SessionLocal()

# ──────────────────────────────────────────────
# Отделы (как в реальной инфраструктуре КТ)
# ──────────────────────────────────────────────
departments_data = [
    {
        "code": "OVFS",
        "name": "Отдел строительства и монтажа ВОЛС",
        "description": "Прокладка и монтаж волоконно-оптических линий связи, разварка оптических муфт и кроссов, OTDR-тестирование трасс.",
    },
    {
        "code": "SKS",
        "name": "Отдел монтажа СКС и медных сетей",
        "description": "Монтаж структурированных кабельных систем: прокладка UTP/FTP кабеля, установка розеток, патч-панелей, кабель-каналов.",
    },
    {
        "code": "ANO",
        "name": "Отдел активного сетевого оборудования",
        "description": "Монтаж, настройка и обслуживание коммутаторов, маршрутизаторов, межсетевых экранов Cisco, Huawei, MikroTik.",
    },
    {
        "code": "GPON",
        "name": "Отдел GPON и широкополосного доступа",
        "description": "Строительство сетей GPON/FTTH: установка OLT, ONT, сплиттеров; подключение абонентов к оптическому Интернету.",
    },
    {
        "code": "BTS",
        "name": "Отдел беспроводных технологий",
        "description": "Монтаж и настройка точек доступа Wi-Fi, оборудования фиксированного беспроводного доступа, систем мониторинга радиоканалов.",
    },
    {
        "code": "ETO",
        "name": "Отдел эксплуатации и технического обслуживания",
        "description": "Плановое ТО телекоммуникационного оборудования, аварийное реагирование, мониторинг узлов связи 24/7.",
    },
    {
        "code": "PID",
        "name": "Отдел проектирования и исполнительной документации",
        "description": "Разработка проектной и исполнительной документации, технических заданий, схем трасс и планов кабельной инфраструктуры.",
    },
    {
        "code": "MTO",
        "name": "Отдел МТО и складского хозяйства",
        "description": "Управление складом материалов и оборудования: приём, учёт, выдача монтажным бригадам, инвентаризация.",
    },
    {
        "code": "ITS",
        "name": "Отдел ИТ-инфраструктуры и серверного оборудования",
        "description": "Монтаж и обслуживание серверных стоек, ИБП, систем кондиционирования ЦОД, виртуализации и резервного копирования.",
    },
    {
        "code": "IB",
        "name": "Отдел информационной безопасности",
        "description": "Настройка средств защиты информации, аудит сетевой безопасности, управление доступом и VPN-инфраструктурой.",
    },
]

created_depts = {}
for d in departments_data:
    existing = db.query(Department).filter(Department.code == d["code"]).first()
    if existing:
        created_depts[d["code"]] = existing
        print(f"  ⏭  Уже есть: [{d['code']}] {d['name']}")
    else:
        dept = Department(**d)
        db.add(dept)
        db.flush()
        created_depts[d["code"]] = dept
        print(f"  ✅ Создан: [{d['code']}] {d['name']}")

db.flush()

# ──────────────────────────────────────────────
# Распределение сотрудников по отделам
# ──────────────────────────────────────────────
print("\n── Распределение сотрудников ──")

assignments = {
    # ВОЛС
    "OVFS":  ["aliyev_r", "novikov_i", "grigoryev", "ergali_n"],
    # СКС
    "SKS":   ["ivanov_k", "petrov_v", "fedorov_a", "baiseit"],
    # Активное оборудование
    "ANO":   ["abenov_d", "kozlov_n", "akhmetov_b", "loginov_r"],
    # GPON
    "GPON":  ["seitkali", "ospanov_k", "mukhamed", "duisen_e"],
    # Беспроводные технологии
    "BTS":   ["bekova_a", "dzhaksyb", "volkov_m"],
    # Эксплуатация
    "ETO":   ["morozov_s", "sokolov_d", "baimukh"],
    # Проектирование
    "PID":   ["titov_vl", "popov_ev", "kabdull"],
    # МТО / Склад
    "MTO":   ["smirnov_p"],
    # ИТ-инфраструктура
    "ITS":   ["manager2"],   # Джаксыбеков — менеджер ИТС
    # ИБ
    "IB":    ["manager3"],   # Сагинтаев — менеджер ИБ
}

# Менеджер 1 → ВОЛС (общий руководитель монтажа)
# admin → без отдела (системный администратор)

for code, logins in assignments.items():
    dept = created_depts[code]
    for login in logins:
        emp = (
            db.query(Employee)
            .join(Employee.user)
            .filter_by(login=login)
            .first()
        )
        if emp:
            emp.department_id = dept.department_id
            print(f"  ✅ {emp.full_name:40s} → [{code}]")
        else:
            print(f"  ⚠  Не найден: {login}")

# manager1 → OVFS как руководитель
emp_mgr1 = db.query(Employee).join(Employee.user).filter_by(login="manager1").first()
if emp_mgr1:
    emp_mgr1.department_id = created_depts["OVFS"].department_id
    print(f"  ✅ {emp_mgr1.full_name:40s} → [OVFS]")

db.commit()
print("\n🎉 Отделы созданы и сотрудники распределены.")

# Статистика
print("\n── Сотрудников по отделам ──")
for dept in db.query(Department).order_by(Department.code).all():
    count = db.query(Employee).filter(Employee.department_id == dept.department_id).count()
    print(f"  [{dept.code}] {dept.name}: {count} чел.")

no_dept = db.query(Employee).filter(Employee.department_id == None).count()
print(f"  [—]  Без отдела: {no_dept} чел.")

db.close()
