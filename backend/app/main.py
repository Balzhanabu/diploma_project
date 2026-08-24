from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import (auth, users, employees, projects, tasks, materials, storage,
                         notifications, reports, analytics, departments, messages,
                         material_requests, attachments, audit, budget, acts, search)

app = FastAPI(
    title='Система для учёта ресурсов АО "Казахтелеком"',
    description="Система для учёта ресурсов и управления проектами",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    redirect_slashes=False,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(employees.router)
app.include_router(projects.router)
app.include_router(tasks.router)
app.include_router(materials.router)
app.include_router(storage.router)
app.include_router(notifications.router)
app.include_router(reports.router)
app.include_router(analytics.router)
app.include_router(departments.router)
app.include_router(messages.router)
app.include_router(material_requests.router)
app.include_router(attachments.router)
app.include_router(audit.router)
app.include_router(budget.router)
app.include_router(acts.router)
app.include_router(search.router)


@app.get("/", tags=["Root"])
def root():
    return {"message": 'API системы управления проектами АО "Казахтелеком"'}
