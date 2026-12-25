import uuid
from contextlib import asynccontextmanager

from fastapi import (
    APIRouter,
    Depends,
    FastAPI,
    HTTPException,
    Response,
    WebSocket,
    WebSocketDisconnect,
    status,
)
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession

from app import auth, crud
from app.database import AsyncSessionLocal, Base, engine, get_db
from app.models import User
from app.schemas import (
    EquipmentCreate,
    EquipmentRead,
    EquipmentUpdate,
    TokenResponse,
    UserAuthRequest,
    UserRead,
)
from app.ws_manager import manager

DEMO_EMAIL = "operator@eyerov.com"
DEMO_PASSWORD = "eyerov123"


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    # Seed default demo account idempotently
    async with AsyncSessionLocal() as db:
        existing = await crud.get_user_by_email(db, DEMO_EMAIL)
        if not existing:
            await crud.create_user(
                db, DEMO_EMAIL, auth.hash_password(DEMO_PASSWORD)
            )

    yield
    await engine.dispose()


app = FastAPI(
    title="EyeROV Equipment Tracker API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

auth_router = APIRouter(prefix="/api/auth", tags=["Auth"])
equipment_router = APIRouter(prefix="/api/equipment", tags=["Equipment"])


@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "ok"}


# --- Auth Endpoints ---

@auth_router.post(
    "/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED
)
async def register(
    payload: UserAuthRequest,
    db: AsyncSession = Depends(get_db),
):
    existing = await crud.get_user_by_email(db, payload.email)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )

    user = await crud.create_user(
        db, payload.email, auth.hash_password(payload.password)
    )
    token = auth.create_access_token(user.id)
    return TokenResponse(access_token=token, user=UserRead.model_validate(user))


@auth_router.post("/login", response_model=TokenResponse)
async def login(
    payload: UserAuthRequest,
    db: AsyncSession = Depends(get_db),
):
    user = await crud.get_user_by_email(db, payload.email)
    if not user or not auth.verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    token = auth.create_access_token(user.id)
    return TokenResponse(access_token=token, user=UserRead.model_validate(user))


@auth_router.get("/me", response_model=UserRead)
async def get_me(current_user: User = Depends(auth.get_current_user)):
    return current_user


# --- WebSocket Endpoint (Public Read) ---

@app.websocket("/ws/equipment")
async def equipment_ws(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        manager.disconnect(websocket)


# --- Equipment Endpoints (Public Read, Authenticated Writes) ---

@equipment_router.get("", response_model=list[EquipmentRead])
async def list_equipment(db: AsyncSession = Depends(get_db)):
    return await crud.list_equipment(db)


@equipment_router.get("/{equipment_id}", response_model=EquipmentRead)
async def get_equipment(
    equipment_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
):
    item = await crud.get_equipment(db, equipment_id)
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Equipment not found",
        )
    return item


@equipment_router.post(
    "", response_model=EquipmentRead, status_code=status.HTTP_201_CREATED
)
async def create_equipment(
    payload: EquipmentCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(auth.get_current_user),
):
    item = await crud.create_equipment(db, payload)
    await manager.broadcast(
        {
            "type": "equipment.created",
            "data": EquipmentRead.model_validate(item).model_dump(mode="json"),
        }
    )
    return item


@equipment_router.patch("/{equipment_id}", response_model=EquipmentRead)
async def update_equipment(
    equipment_id: uuid.UUID,
    payload: EquipmentUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(auth.get_current_user),
):
    item = await crud.update_equipment(db, equipment_id, payload)
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Equipment not found",
        )
    await manager.broadcast(
        {
            "type": "equipment.updated",
            "data": EquipmentRead.model_validate(item).model_dump(mode="json"),
        }
    )
    return item


@equipment_router.delete("/{equipment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_equipment(
    equipment_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(auth.get_current_user),
):
    deleted = await crud.delete_equipment(db, equipment_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Equipment not found",
        )
    await manager.broadcast(
        {
            "type": "equipment.deleted",
            "data": {"id": str(equipment_id)},
        }
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


app.include_router(auth_router)
app.include_router(equipment_router)