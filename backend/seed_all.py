"""
Заполняет ВСЕ таблицы тестовыми данными (~30 строк в каждой).
Запуск: python seed_all.py
Безопасно запускать несколько раз — дубликаты пропускаются.
"""
import random
from datetime import date, timedelta
from app.database import SessionLocal
from app.models.user import User, UserRole
from app.models.employee import Employee
from app.models.material import Material
from app.models.storage import Storage, EmployeeStorage
from app.models.project import Project, ProjectEmployee, ProjectStatus
from app.models.task import Task, TaskPriority, TaskStatus, TaskMaterial, TaskComment
from app.models.evaluation import TaskEvaluation
from app.models.notification import Notification
from app.core.security import hash_password

db = SessionLocal()

# ──────────────────────────────────────────────
# 1. ПОЛЬЗОВАТЕЛИ + СОТРУДНИКИ (30)
# ──────────────────────────────────────────────
print("\n── Пользователи и сотрудники ──")

users_data = [
    {"login": "manager1",   "role": UserRole.manager,   "full_name": "Нурланов Асет Болатович",     "position": "Менеджер проектов",      "experience": 8,  "birth_date": date(1985, 3, 12)},
    {"login": "ivanov_k",   "role": UserRole.engineer,  "full_name": "Иванов Константин Сергеевич", "position": "Монтажник СКС",           "experience": 5,  "birth_date": date(1990, 7, 22)},
    {"login": "abenov_d",   "role": UserRole.engineer,  "full_name": "Абенов Даурен Ержанович",     "position": "Инженер сети",            "experience": 7,  "birth_date": date(1988, 1, 15)},
    {"login": "seitkali",   "role": UserRole.engineer,  "full_name": "Сейткали Ерлан Маратович",    "position": "Техник телекоммуникаций", "experience": 3,  "birth_date": date(1995, 9, 5)},
    {"login": "petrov_v",   "role": UserRole.engineer,  "full_name": "Петров Виктор Андреевич",     "position": "Монтажник СКС",           "experience": 6,  "birth_date": date(1989, 4, 18)},
    {"login": "bekova_a",   "role": UserRole.engineer,  "full_name": "Бекова Айгерим Саматовна",    "position": "Инженер ЛВС",             "experience": 4,  "birth_date": date(1993, 11, 30)},
    {"login": "smirnov_p",  "role": UserRole.engineer,  "full_name": "Смирнов Павел Игоревич",      "position": "Техник телекоммуникаций", "experience": 2,  "birth_date": date(1998, 6, 8)},
    {"login": "aliyev_r",   "role": UserRole.engineer,  "full_name": "Алиев Рустем Бакытович",      "position": "Монтажник ВОЛС",          "experience": 9,  "birth_date": date(1984, 2, 25)},
    {"login": "kozlov_n",   "role": UserRole.engineer,  "full_name": "Козлов Николай Васильевич",   "position": "Инженер сети",            "experience": 11, "birth_date": date(1981, 8, 14)},
    {"login": "akhmetov_b", "role": UserRole.engineer,  "full_name": "Ахметов Болат Нурланович",    "position": "Инженер сети",            "experience": 6,  "birth_date": date(1990, 5, 19)},
    {"login": "manager2",   "role": UserRole.manager,   "full_name": "Джаксыбеков Тимур Аскарович", "position": "Менеджер проектов",      "experience": 10, "birth_date": date(1983, 12, 3)},
    {"login": "fedorov_a",  "role": UserRole.engineer,  "full_name": "Фёдоров Алексей Михайлович",  "position": "Монтажник СКС",           "experience": 4,  "birth_date": date(1994, 10, 7)},
    {"login": "ospanov_k",  "role": UserRole.engineer,  "full_name": "Оспанов Кайрат Дулатович",    "position": "Техник телекоммуникаций", "experience": 5,  "birth_date": date(1992, 3, 21)},
    {"login": "novikov_i",  "role": UserRole.engineer,  "full_name": "Новиков Игорь Дмитриевич",    "position": "Монтажник ВОЛС",          "experience": 7,  "birth_date": date(1987, 7, 16)},
    {"login": "dzhaksyb",   "role": UserRole.engineer,  "full_name": "Джаксыбаев Санжар Ерланович", "position": "Инженер ЛВС",             "experience": 3,  "birth_date": date(1996, 1, 9)},
    {"login": "morozov_s",  "role": UserRole.engineer,  "full_name": "Морозов Сергей Александрович", "position": "Монтажник СКС",          "experience": 8,  "birth_date": date(1986, 9, 27)},
    {"login": "baimukh",    "role": UserRole.engineer,  "full_name": "Баймуханов Азамат Сериков",   "position": "Техник телекоммуникаций", "experience": 2,  "birth_date": date(1999, 4, 13)},
    {"login": "sokolov_d",  "role": UserRole.engineer,  "full_name": "Соколов Дмитрий Юрьевич",     "position": "Инженер сети",            "experience": 6,  "birth_date": date(1991, 6, 2)},
    {"login": "ergali_n",   "role": UserRole.engineer,  "full_name": "Ергали Нуржан Есенович",      "position": "Монтажник ВОЛС",          "experience": 4,  "birth_date": date(1993, 8, 20)},
    {"login": "volkov_m",   "role": UserRole.engineer,  "full_name": "Волков Михаил Олегович",      "position": "Монтажник СКС",           "experience": 5,  "birth_date": date(1992, 11, 11)},
    {"login": "manager3",   "role": UserRole.manager,   "full_name": "Сагинтаев Аскар Нурбекович",  "position": "Менеджер проектов",      "experience": 7,  "birth_date": date(1987, 5, 6)},
    {"login": "kabdull",    "role": UserRole.engineer,  "full_name": "Кабдуллин Марат Қайратович",  "position": "Инженер ЛВС",             "experience": 3,  "birth_date": date(1996, 2, 14)},
    {"login": "popov_ev",   "role": UserRole.engineer,  "full_name": "Попов Евгений Валерьевич",    "position": "Техник телекоммуникаций", "experience": 1,  "birth_date": date(2000, 7, 30)},
    {"login": "mukhamed",   "role": UserRole.engineer,  "full_name": "Мухамедов Азиз Сайдалиевич",  "position": "Монтажник ВОЛС",          "experience": 6,  "birth_date": date(1990, 3, 17)},
    {"login": "loginov_r",  "role": UserRole.engineer,  "full_name": "Логинов Роман Станиславович", "position": "Инженер сети",            "experience": 9,  "birth_date": date(1984, 10, 22)},
    {"login": "baiseit",    "role": UserRole.engineer,  "full_name": "Байсеитов Нурболат Айдарович","position": "Монтажник СКС",           "experience": 4,  "birth_date": date(1994, 12, 5)},
    {"login": "grigoryev",  "role": UserRole.engineer,  "full_name": "Григорьев Андрей Викторович", "position": "Монтажник ВОЛС",          "experience": 7,  "birth_date": date(1988, 4, 28)},
    {"login": "duisen_e",   "role": UserRole.engineer,  "full_name": "Дүйсенов Ерлан Ахметович",    "position": "Техник телекоммуникаций", "experience": 5,  "birth_date": date(1992, 6, 10)},
    {"login": "titov_vl",   "role": UserRole.engineer,  "full_name": "Титов Владислав Иванович",    "position": "Инженер ЛВС",             "experience": 3,  "birth_date": date(1997, 9, 1)},
]

created_employees = []
for u in users_data:
    existing_user = db.query(User).filter(User.login == u["login"]).first()
    if existing_user:
        emp = db.query(Employee).filter(Employee.user_id == existing_user.user_id).first()
        created_employees.append(emp)
        print(f"  ⏭  Уже есть: {u['login']}")
    else:
        user = User(login=u["login"], password_hash=hash_password("pass1234"), role=u["role"])
        db.add(user)
        db.flush()
        emp = Employee(
            user_id=user.user_id,
            full_name=u["full_name"],
            position=u["position"],
            experience=u["experience"],
            birth_date=u["birth_date"],
            rating=round(random.uniform(6.0, 9.5), 1),
        )
        db.add(emp)
        db.flush()
        created_employees.append(emp)
        print(f"  ✅ Создан: {u['login']} ({u['full_name']})")

db.flush()

# Все сотрудники из БД (включая admin)
all_employees = db.query(Employee).all()
admin_emp = db.query(Employee).first()
managers = [e for e in all_employees if e.user and e.user.role == UserRole.manager]
engineers = [e for e in all_employees if e.user and e.user.role == UserRole.engineer]

# ──────────────────────────────────────────────
# 2. МАТЕРИАЛЫ (30 итого, уже 10 есть → +20)
# ──────────────────────────────────────────────
print("\n── Материалы ──")

extra_materials = [
    {"name": "Кабель КСПВ 4x0.5",        "model": "КСПВ 4x0.5",          "unit": "м",   "characteristics": "Сигнально-блокировочный, 4 жилы"},
    {"name": "Кабель витая пара Cat5e",   "model": "Hyperline UTP4-C5E",  "unit": "м",   "characteristics": "Категория 5e, 4 пары, серый"},
    {"name": "Медиаконвертер",            "model": "TP-Link MC112CS",     "unit": "шт",  "characteristics": "10/100 Мбит/с, SC, одномодовый"},
    {"name": "SFP-модуль",                "model": "Cisco SFP-10G-SR",    "unit": "шт",  "characteristics": "10G, 850 нм, 300 м"},
    {"name": "Кабельный органайзер 1U",   "model": "Hyperline CM-1U",     "unit": "шт",  "characteristics": "Пластиковый, 19 дюймов"},
    {"name": "Гофрированная труба",       "model": "ДКС 50016",           "unit": "м",   "characteristics": "d16 мм, серая, ПВХ"},
    {"name": "Кронштейн настенный",       "model": "ЦМО КН-4-9005",       "unit": "шт",  "characteristics": "Глубина 400 мм, 4U"},
    {"name": "Клеммник пружинный",        "model": "WAGO 221-412",        "unit": "шт",  "characteristics": "2 проводника, до 4 мм²"},
    {"name": "Маркер кабельный",          "model": "Brady M21-500-595",   "unit": "упак","characteristics": "Самоламинирующийся, 500 шт"},
    {"name": "Стяжка кабельная",          "model": "КСС 200x3.6",         "unit": "упак","characteristics": "200x3.6 мм, белая, 100 шт"},
    {"name": "Розетка SC duplex",         "model": "Hyperline SCTS-2SCD", "unit": "шт",  "characteristics": "Настенная, 2 порта SC/UPC"},
    {"name": "Пигтейл SC/UPC",           "model": "Nexans Pgtl-SC/UPC",  "unit": "шт",  "characteristics": "9/125 мкм, длина 1.5 м"},
    {"name": "Адаптер SC/UPC",            "model": "Hyperline FA-S20Z",   "unit": "шт",  "characteristics": "Simplex, керамика, синий"},
    {"name": "Кабель питания ВВГнг",      "model": "ВВГнг(А)-LS 3x2.5",  "unit": "м",   "characteristics": "3x2.5 мм², 0.66/1 кВ"},
    {"name": "Дин-рейка",                 "model": "EKF TDM35",           "unit": "шт",  "characteristics": "L=1 м, сталь, оцинкованная"},
    {"name": "Автоматический выключатель","model": "ABB S201 C16",        "unit": "шт",  "characteristics": "16А, однополюсный, тип C"},
    {"name": "Сплиттер оптический 1x8",  "model": "Optolan SC/APC 1x8",  "unit": "шт",  "characteristics": "1x8, SC/APC, 0.9 мм"},
    {"name": "Кросс оптический 24SC",    "model": "ШКО-Н-1U-24SC",       "unit": "шт",  "characteristics": "24 порта SC/UPC, 1U"},
    {"name": "Инструмент для обжима RJ45","model": "Paladin PA-1597",     "unit": "шт",  "characteristics": "Для RJ45/RJ11, храповой механизм"},
    {"name": "Тестер кабельный",          "model": "Fluke Networks MS2",  "unit": "шт",  "characteristics": "MicroScanner 2, UTP/STP, коакс"},
]

all_materials = []
# Собираем уже существующие
existing_mats = db.query(Material).all()
all_materials.extend(existing_mats)
existing_names = {m.name for m in existing_mats}

for m in extra_materials:
    if m["name"] not in existing_names:
        mat = Material(**m)
        db.add(mat)
        db.flush()
        storage = Storage(material_id=mat.material_id, quantity=random.randint(50, 200), min_quantity=random.randint(5, 20))
        db.add(storage)
        all_materials.append(mat)
        print(f"  ✅ Материал: {mat.name}")
    else:
        print(f"  ⏭  Уже есть: {m['name']}")

db.flush()
all_materials = db.query(Material).all()

# ──────────────────────────────────────────────
# 3. ПРОЕКТЫ (30)
# ──────────────────────────────────────────────
print("\n── Проекты ──")

projects_data = [
    {"name": 'Модернизация сети — Астана Центр',      "status": ProjectStatus.active,    "date_start": date(2026, 1, 10), "date_end": date(2026, 6, 30)},
    {"name": 'Прокладка ВОЛС — Алматы Север',         "status": ProjectStatus.active,    "date_start": date(2026, 2, 1),  "date_end": date(2026, 7, 15)},
    {"name": 'Монтаж СКС — БЦ «Атлас»',              "status": ProjectStatus.completed,  "date_start": date(2025, 9, 1),  "date_end": date(2025, 12, 31)},
    {"name": 'Расширение серверного зала — Шымкент',  "status": ProjectStatus.active,    "date_start": date(2026, 3, 1),  "date_end": date(2026, 8, 1)},
    {"name": 'Модернизация АТС — Актобе',             "status": ProjectStatus.planning,  "date_start": date(2026, 6, 1),  "date_end": date(2026, 11, 30)},
    {"name": 'ВОЛС — трасса Алматы—Конаев',          "status": ProjectStatus.active,    "date_start": date(2026, 2, 15), "date_end": date(2026, 9, 30)},
    {"name": 'Монтаж Wi-Fi — аэропорт Алматы',       "status": ProjectStatus.completed,  "date_start": date(2025, 7, 1),  "date_end": date(2025, 10, 31)},
    {"name": 'Установка оборудования GPON — Тараз',  "status": ProjectStatus.active,    "date_start": date(2026, 3, 15), "date_end": date(2026, 8, 15)},
    {"name": 'Реконструкция узла связи — Атырау',    "status": ProjectStatus.planning,  "date_start": date(2026, 7, 1),  "date_end": date(2026, 12, 31)},
    {"name": 'СКС для нового офиса — Алматы',        "status": ProjectStatus.active,    "date_start": date(2026, 4, 1),  "date_end": date(2026, 6, 30)},
    {"name": 'Прокладка кабеля — жилой комплекс',    "status": ProjectStatus.active,    "date_start": date(2026, 4, 10), "date_end": date(2026, 7, 10)},
    {"name": 'Модернизация сети — Павлодар',          "status": ProjectStatus.planning,  "date_start": date(2026, 8, 1),  "date_end": date(2027, 1, 31)},
    {"name": 'Монтаж систем видеонаблюдения — банк', "status": ProjectStatus.completed,  "date_start": date(2025, 11, 1), "date_end": date(2026, 2, 28)},
    {"name": 'ВОЛС — межрайонная трасса Костанай',   "status": ProjectStatus.active,    "date_start": date(2026, 3, 1),  "date_end": date(2026, 10, 1)},
    {"name": 'Установка маршрутизаторов — ЦОД',      "status": ProjectStatus.completed,  "date_start": date(2025, 8, 1),  "date_end": date(2025, 11, 30)},
    {"name": 'Прокладка ВОЛС — Семей',               "status": ProjectStatus.planning,  "date_start": date(2026, 9, 1),  "date_end": date(2027, 3, 31)},
    {"name": 'Монтаж СКС — университетский кампус',  "status": ProjectStatus.active,    "date_start": date(2026, 5, 1),  "date_end": date(2026, 9, 30)},
    {"name": 'Техническое обслуживание — Алматы',    "status": ProjectStatus.active,    "date_start": date(2026, 1, 1),  "date_end": date(2026, 12, 31)},
    {"name": 'Монтаж оптики — торговый центр',       "status": ProjectStatus.completed,  "date_start": date(2025, 10, 1), "date_end": date(2026, 1, 31)},
    {"name": 'Обновление оборудования — Актау',      "status": ProjectStatus.planning,  "date_start": date(2026, 10, 1), "date_end": date(2027, 4, 30)},
    {"name": 'Прокладка UTP — школа №42',            "status": ProjectStatus.completed,  "date_start": date(2025, 6, 1),  "date_end": date(2025, 8, 31)},
    {"name": 'Монтаж Wi-Fi — бизнес-центр',          "status": ProjectStatus.active,    "date_start": date(2026, 4, 15), "date_end": date(2026, 7, 15)},
    {"name": 'Реконструкция ЦОД — Астана',           "status": ProjectStatus.planning,  "date_start": date(2026, 11, 1), "date_end": date(2027, 6, 30)},
    {"name": 'Прокладка кабеля — промышленная зона', "status": ProjectStatus.active,    "date_start": date(2026, 3, 20), "date_end": date(2026, 9, 20)},
    {"name": 'Монтаж СКУД — гостиница',              "status": ProjectStatus.completed,  "date_start": date(2025, 12, 1), "date_end": date(2026, 3, 31)},
    {"name": 'ВОЛС — трасса Астана—Кокшетау',       "status": ProjectStatus.active,    "date_start": date(2026, 2, 1),  "date_end": date(2026, 8, 31)},
    {"name": 'Прокладка кабеля — жилой квартал',     "status": ProjectStatus.planning,  "date_start": date(2026, 7, 15), "date_end": date(2026, 12, 31)},
    {"name": 'Модернизация узла — Уральск',          "status": ProjectStatus.active,    "date_start": date(2026, 4, 1),  "date_end": date(2026, 9, 1)},
    {"name": 'Техническое обслуживание — Астана',    "status": ProjectStatus.active,    "date_start": date(2026, 1, 1),  "date_end": date(2026, 12, 31)},
]

created_projects = []
# Добавляем уже существующие проекты в список
existing_projects = db.query(Project).all()
existing_project_names = {p.name for p in existing_projects}
created_projects.extend(existing_projects)

manager_ids = [m.employee_id for m in managers] if managers else [admin_emp.employee_id]

for idx, p in enumerate(projects_data):
    if p["name"] not in existing_project_names:
        creator_id = manager_ids[idx % len(manager_ids)]
        project = Project(
            name=p["name"],
            description=f"Проект по телекоммуникационным работам: {p['name']}. "
                        "Включает монтажные работы, прокладку кабелей и настройку оборудования.",
            date_start=p["date_start"],
            date_end=p["date_end"],
            status=p["status"],
            created_by=creator_id,
        )
        db.add(project)
        db.flush()
        db.add(ProjectEmployee(project_id=project.project_id, employee_id=creator_id))
        # Добавляем 3-5 случайных инженеров в проект
        team = random.sample(engineers, min(4, len(engineers))) if engineers else []
        for eng in team:
            existing_pe = db.query(ProjectEmployee).filter(
                ProjectEmployee.project_id == project.project_id,
                ProjectEmployee.employee_id == eng.employee_id,
            ).first()
            if not existing_pe:
                db.add(ProjectEmployee(project_id=project.project_id, employee_id=eng.employee_id))
        db.flush()
        created_projects.append(project)
        print(f"  ✅ Проект: {project.name}")
    else:
        print(f"  ⏭  Уже есть: {p['name']}")

db.flush()
all_projects = db.query(Project).all()

# ──────────────────────────────────────────────
# 4. ЗАДАЧИ (30 — по проектам)
# ──────────────────────────────────────────────
print("\n── Задачи ──")

task_templates = [
    {"name": "Прокладка оптического кабеля",   "priority": TaskPriority.high,   "status": TaskStatus.completed,   "progress": 100, "duration": 8},
    {"name": "Монтаж патч-панелей",            "priority": TaskPriority.medium,  "status": TaskStatus.completed,   "progress": 100, "duration": 5},
    {"name": "Установка коммутаторов",          "priority": TaskPriority.high,   "status": TaskStatus.in_progress, "progress": 70,  "duration": 10},
    {"name": "Настройка VLAN",                  "priority": TaskPriority.high,   "status": TaskStatus.in_progress, "progress": 50,  "duration": 7},
    {"name": "Прокладка UTP кабеля",            "priority": TaskPriority.medium,  "status": TaskStatus.in_progress, "progress": 40,  "duration": 12},
    {"name": "Монтаж оптического кросса",       "priority": TaskPriority.high,   "status": TaskStatus.review,      "progress": 95,  "duration": 6},
    {"name": "Установка серверной стойки",      "priority": TaskPriority.high,   "status": TaskStatus.completed,   "progress": 100, "duration": 3},
    {"name": "Подключение ИБП",                "priority": TaskPriority.medium,  "status": TaskStatus.new,         "progress": 0,   "duration": 2},
    {"name": "Разварка оптических пигтейлей",  "priority": TaskPriority.high,   "status": TaskStatus.in_progress, "progress": 60,  "duration": 9},
    {"name": "Тестирование кабельных трасс",   "priority": TaskPriority.medium,  "status": TaskStatus.new,         "progress": 0,   "duration": 4},
    {"name": "Настройка маршрутизатора",        "priority": TaskPriority.high,   "status": TaskStatus.new,         "progress": 0,   "duration": 5},
    {"name": "Монтаж кабель-каналов",           "priority": TaskPriority.low,    "status": TaskStatus.completed,   "progress": 100, "duration": 4},
    {"name": "Установка розеток RJ-45",        "priority": TaskPriority.medium,  "status": TaskStatus.in_progress, "progress": 30,  "duration": 6},
    {"name": "Проверка качества сигнала ВОЛС", "priority": TaskPriority.high,   "status": TaskStatus.review,      "progress": 90,  "duration": 3},
    {"name": "Составление исполнительной схемы","priority": TaskPriority.low,   "status": TaskStatus.new,         "progress": 0,   "duration": 5},
    {"name": "Монтаж медиаконвертеров",         "priority": TaskPriority.medium,  "status": TaskStatus.in_progress, "progress": 55,  "duration": 4},
    {"name": "Настройка OSPF",                  "priority": TaskPriority.high,   "status": TaskStatus.new,         "progress": 0,   "duration": 6},
    {"name": "Установка Wi-Fi точек доступа",  "priority": TaskPriority.medium,  "status": TaskStatus.in_progress, "progress": 45,  "duration": 8},
    {"name": "Прокладка кабеля питания",       "priority": TaskPriority.medium,  "status": TaskStatus.completed,   "progress": 100, "duration": 5},
    {"name": "Монтаж сплиттеров GPON",         "priority": TaskPriority.high,   "status": TaskStatus.in_progress, "progress": 65,  "duration": 7},
    {"name": "Настройка ACL на коммутаторах",  "priority": TaskPriority.high,   "status": TaskStatus.new,         "progress": 0,   "duration": 4},
    {"name": "Маркировка кабелей",             "priority": TaskPriority.low,    "status": TaskStatus.completed,   "progress": 100, "duration": 3},
    {"name": "Установка дин-реек и автоматов", "priority": TaskPriority.medium,  "status": TaskStatus.completed,   "progress": 100, "duration": 2},
    {"name": "Проверка СКУД",                  "priority": TaskPriority.medium,  "status": TaskStatus.review,      "progress": 85,  "duration": 3},
    {"name": "Настройка QoS",                  "priority": TaskPriority.high,   "status": TaskStatus.new,         "progress": 0,   "duration": 5},
    {"name": "Монтаж заземления стойки",       "priority": TaskPriority.high,   "status": TaskStatus.completed,   "progress": 100, "duration": 2},
    {"name": "Установка межсетевого экрана",   "priority": TaskPriority.high,   "status": TaskStatus.in_progress, "progress": 35,  "duration": 6},
    {"name": "Тестирование пропускной способности","priority": TaskPriority.medium,"status": TaskStatus.new,      "progress": 0,   "duration": 3},
    {"name": "Подготовка тех. документации",   "priority": TaskPriority.low,    "status": TaskStatus.in_progress, "progress": 25,  "duration": 10},
    {"name": "Сдача-приёмка работ",            "priority": TaskPriority.high,   "status": TaskStatus.new,         "progress": 0,   "duration": 2},
]

created_tasks = []
all_engineer_ids = [e.employee_id for e in engineers] if engineers else [admin_emp.employee_id]
base_date = date(2026, 5, 1)

for idx, tmpl in enumerate(task_templates):
    project = all_projects[idx % len(all_projects)]
    assignee_id = all_engineer_ids[idx % len(all_engineer_ids)]
    task_name = f"{tmpl['name']} — {project.name[:25]}"

    existing = db.query(Task).filter(Task.project_id == project.project_id, Task.name == task_name).first()
    if not existing:
        start = base_date + timedelta(days=idx * 2)
        task = Task(
            project_id=project.project_id,
            employee_id=assignee_id,
            name=task_name,
            description=f"Выполнить: {tmpl['name']} в рамках проекта '{project.name}'. "
                        "Соблюдать нормы ПБ и технические регламенты.",
            priority=tmpl["priority"],
            status=tmpl["status"],
            progress_percent=tmpl["progress"],
            date_start=start,
            date_end=start + timedelta(days=tmpl["duration"]),
        )
        db.add(task)
        db.flush()
        created_tasks.append(task)
        print(f"  ✅ Задача: {task.name[:60]}")
    else:
        created_tasks.append(existing)
        print(f"  ⏭  Уже есть: {existing.name[:60]}")

db.flush()
all_tasks = db.query(Task).all()

# ──────────────────────────────────────────────
# 5. МАТЕРИАЛЫ В ЗАДАЧАХ (TaskMaterial)
# ──────────────────────────────────────────────
print("\n── Материалы в задачах ──")

task_material_count = 0
for task in all_tasks[:30]:
    mats = random.sample(all_materials, min(2, len(all_materials)))
    for mat in mats:
        existing = db.query(TaskMaterial).filter(
            TaskMaterial.task_id == task.task_id,
            TaskMaterial.material_id == mat.material_id
        ).first()
        if not existing:
            db.add(TaskMaterial(
                task_id=task.task_id,
                material_id=mat.material_id,
                quantity_used=round(random.uniform(1, 50), 1),
            ))
            task_material_count += 1

db.flush()
print(f"  ✅ Добавлено связей задача-материал: {task_material_count}")

# ──────────────────────────────────────────────
# 6. КОММЕНТАРИИ К ЗАДАЧАМ (TaskComment, ~30)
# ──────────────────────────────────────────────
print("\n── Комментарии к задачам ──")

comments_texts = [
    "Работы выполнены в срок, замечаний нет.",
    "Необходимо дополнительно проверить заземление.",
    "Кабель уложен согласно схеме, маркировка выполнена.",
    "Обнаружена небольшая деформация кабель-канала, устраняем.",
    "Тестирование прошло успешно, затухание в норме.",
    "Требуется дополнительный материал — подать заявку.",
    "Работы приостановлены из-за отсутствия доступа в помещение.",
    "Согласовано с заказчиком, продолжаем монтаж.",
    "Обнаружена ошибка в схеме, пересогласовываем с инженером.",
    "Все соединения проверены, сигнал в норме.",
    "Оборудование прибыло на склад, начинаем монтаж.",
    "Акт выполненных работ подписан заказчиком.",
    "Задача выполнена досрочно на 2 дня.",
    "Требуется консультация старшего инженера по конфигурации.",
    "Прогресс 50% — идём по графику.",
    "Обнаружен дефект в оборудовании, направлено в сервис.",
    "Дополнительные работы по просьбе заказчика — фиксируем в ТЗ.",
    "Выполнена прокладка основной трассы, осталась разварка.",
    "Замерены показатели — соответствуют ТЗ.",
    "Проведён инструктаж по ПБ перед началом работ.",
    "Материалы получены со склада, приступаем.",
    "Задача передана смежной бригаде для завершения.",
    "Выполнено 70%, ожидаем поставку кабеля.",
    "Конфигурация сохранена в резервную копию.",
    "Тестирование завершено, отчёт приложен.",
    "Проблем не выявлено, работы продолжаются.",
    "Ожидаем согласования с IT-службой заказчика.",
    "Монтаж кросса выполнен, пигтейли разварены.",
    "Замечания по качеству устранены повторно.",
    "Готово к сдаче, уведомили менеджера.",
]

comment_count = 0
tasks_for_comments = random.sample(all_tasks, min(30, len(all_tasks)))
for i, task in enumerate(tasks_for_comments):
    author = all_employees[i % len(all_employees)]
    existing_comments = db.query(TaskComment).filter(TaskComment.task_id == task.task_id).count()
    if existing_comments == 0:
        db.add(TaskComment(
            task_id=task.task_id,
            employee_id=author.employee_id,
            text=comments_texts[i % len(comments_texts)],
        ))
        comment_count += 1

db.flush()
print(f"  ✅ Добавлено комментариев: {comment_count}")

# ──────────────────────────────────────────────
# 7. ОЦЕНКИ ВЫПОЛНЕННЫХ ЗАДАЧ (TaskEvaluation, ~30)
# ──────────────────────────────────────────────
print("\n── Оценки задач ──")

completed_tasks = [t for t in all_tasks if t.status == TaskStatus.completed]
eval_comments = [
    "Работа выполнена качественно и в срок.",
    "Небольшие замечания по оформлению документации.",
    "Отличный результат, рекомендую для сложных проектов.",
    "Задача выполнена с опережением графика.",
    "Качество монтажа соответствует стандартам.",
    "Есть замечания по аккуратности прокладки кабеля.",
    "Хорошая работа, всё по технической документации.",
    "Выполнено чисто, тесты пройдены с первого раза.",
    "Нарекания по срокам, но качество на высоте.",
    "Профессиональный подход, рекомендую.",
]

eval_count = 0
manager_emp_ids = [m.employee_id for m in managers] if managers else [admin_emp.employee_id]
for i, task in enumerate(completed_tasks[:30]):
    existing = db.query(TaskEvaluation).filter(TaskEvaluation.task_id == task.task_id).first()
    if not existing:
        mgr_id = manager_emp_ids[i % len(manager_emp_ids)]
        db.add(TaskEvaluation(
            task_id=task.task_id,
            manager_id=mgr_id,
            score=round(random.uniform(7.0, 10.0), 1),
            comment=eval_comments[i % len(eval_comments)],
        ))
        eval_count += 1

db.flush()
print(f"  ✅ Добавлено оценок: {eval_count}")

# ──────────────────────────────────────────────
# 8. ЛИЧНЫЙ СКЛАД СОТРУДНИКОВ (EmployeeStorage)
# ──────────────────────────────────────────────
print("\n── Личный склад сотрудников ──")

emp_storage_count = 0
for i, emp in enumerate(engineers[:15]):
    mats = random.sample(all_materials, min(2, len(all_materials)))
    for mat in mats:
        existing = db.query(EmployeeStorage).filter(
            EmployeeStorage.employee_id == emp.employee_id,
            EmployeeStorage.material_id == mat.material_id,
        ).first()
        if not existing:
            db.add(EmployeeStorage(
                employee_id=emp.employee_id,
                material_id=mat.material_id,
                quantity=round(random.uniform(5, 30), 1),
            ))
            emp_storage_count += 1

db.flush()
print(f"  ✅ Добавлено записей личного склада: {emp_storage_count}")

# ──────────────────────────────────────────────
# 9. УВЕДОМЛЕНИЯ (Notification, 30)
# ──────────────────────────────────────────────
print("\n── Уведомления ──")

notif_messages = [
    "Вам назначена новая задача: «Прокладка оптического кабеля».",
    "Задача «Монтаж патч-панелей» переведена в статус «На проверке».",
    "Получены материалы: Кабель UTP Cat6 — 100 м.",
    "Ваша оценка по задаче «Установка коммутаторов»: 9.0.",
    "Дедлайн задачи «Настройка маршрутизатора» истекает через 2 дня.",
    "Вы добавлены в проект «Модернизация сети — Астана».",
    "Задача «Монтаж серверной стойки» отмечена как выполненная.",
    "Остаток материала «Оптический кабель» ниже минимума (5 м).",
    "Менеджер оставил комментарий к вашей задаче.",
    "Новый проект «ВОЛС — Алматы Север» запущен.",
    "Вам выдан материал: Коммутатор Cisco SG350 — 2 шт.",
    "Задача «Прокладка UTP кабеля» взята в работу.",
    "Проект «Монтаж СКС — БЦ Атлас» завершён.",
    "Ваш рейтинг обновлён: 8.5.",
    "Назначена встреча по проекту «Расширение серверного зала».",
    "Задача «Тестирование кабельных трасс» требует вашего внимания.",
    "Материалы выданы для задачи «Монтаж оптического кросса».",
    "Задача «Настройка OSPF» добавлена в ваш список.",
    "Срок выполнения задачи перенесён на 3 дня.",
    "Вы назначены ответственным за приёмку работ.",
    "Получена заявка на выдачу материалов со склада.",
    "Задача «Маркировка кабелей» выполнена досрочно.",
    "Замечание по задаче: требуется повторная проверка.",
    "Документация по проекту обновлена.",
    "Задача «Монтаж кабель-каналов» завершена успешно.",
    "Вам назначен новый проект: «Монтаж СКС — университет».",
    "Поступил новый материал на общий склад.",
    "Задача «Установка ИБП» переведена в статус «В работе».",
    "Проверьте наличие материалов перед выездом на объект.",
    "Система: плановое техническое обслуживание запланировано.",
]

notif_count = 0
target_employees = all_employees[:30]
for i, msg in enumerate(notif_messages):
    emp = target_employees[i % len(target_employees)]
    existing_count = db.query(Notification).filter(Notification.employee_id == emp.employee_id).count()
    if existing_count < 5:
        db.add(Notification(
            employee_id=emp.employee_id,
            message=msg,
            is_read=random.choice([True, False, False]),
        ))
        notif_count += 1

db.flush()
print(f"  ✅ Добавлено уведомлений: {notif_count}")

# ──────────────────────────────────────────────
# ФИНАЛЬНЫЙ КОММИТ
# ──────────────────────────────────────────────
db.commit()
print("\n🎉 Готово! Все данные успешно добавлены в базу.")

# Статистика
print("\n── Статистика ──")
print(f"  Пользователи:        {db.query(User).count()}")
print(f"  Сотрудники:          {db.query(Employee).count()}")
print(f"  Материалы:           {db.query(Material).count()}")
print(f"  Общий склад:         {db.query(Storage).count()}")
print(f"  Личный склад:        {db.query(EmployeeStorage).count()}")
print(f"  Проекты:             {db.query(Project).count()}")
print(f"  Задачи:              {db.query(Task).count()}")
print(f"  Задача-материал:     {db.query(TaskMaterial).count()}")
print(f"  Комментарии:         {db.query(TaskComment).count()}")
print(f"  Оценки:              {db.query(TaskEvaluation).count()}")
print(f"  Уведомления:         {db.query(Notification).count()}")

db.close()
