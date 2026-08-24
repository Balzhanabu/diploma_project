"""
Запусти один раз для создания первого администратора:
    python seed_admin.py
"""
from app.database import SessionLocal
from app.models.user import User, UserRole
from app.models.employee import Employee
from app.core.security import hash_password

LOGIN = "admin"
PASSWORD = "admin123"

db = SessionLocal()

existing = db.query(User).filter(User.login == LOGIN).first()
if existing:
    print(f"Пользователь '{LOGIN}' уже существует.")
else:
    user = User(login=LOGIN, password_hash=hash_password(PASSWORD), role=UserRole.admin)
    db.add(user)
    db.flush()
    employee = Employee(user_id=user.user_id, full_name="Администратор", position="Администратор")
    db.add(employee)
    db.commit()
    print(f"✅ Администратор создан: логин='{LOGIN}', пароль='{PASSWORD}'")

db.close()
