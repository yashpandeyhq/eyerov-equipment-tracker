import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Equipment, User
from app.schemas import EquipmentCreate, EquipmentUpdate

async def get_user_by_email(db: AsyncSession, email: str) -> User | None:
    result = await db.execute(
        select(User).where(User.email == email.lower().strip())
    )
    return result.scalar_one_or_none()


async def create_user(
    db: AsyncSession, email: str, hashed_password: str
) -> User:
    user = User(email=email.lower().strip(), hashed_password=hashed_password)
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user

async def list_equipment(db: AsyncSession) -> list[Equipment]:
    result = await db.execute(
        select(Equipment).order_by(Equipment.created_at.desc())
    )
    return list(result.scalars().all())


async def get_equipment(
    db: AsyncSession,
    equipment_id: uuid.UUID,
) -> Equipment | None:
    result = await db.execute(
        select(Equipment).where(Equipment.id == equipment_id)
    )
    return result.scalar_one_or_none()


async def create_equipment(
    db: AsyncSession,
    payload: EquipmentCreate,
) -> Equipment:
    new_item = Equipment(**payload.model_dump())
    db.add(new_item)
    await db.commit()
    await db.refresh(new_item)
    return new_item


async def update_equipment(
    db: AsyncSession,
    equipment_id: uuid.UUID,
    payload: EquipmentUpdate,
) -> Equipment | None:
    item = await get_equipment(db, equipment_id)
    if not item:
        return None

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(item, field, value)

    await db.commit()
    await db.refresh(item)
    return item


async def delete_equipment(
    db: AsyncSession,
    equipment_id: uuid.UUID,
) -> bool:
    item = await get_equipment(db, equipment_id)
    if not item:
        return False

    await db.delete(item)
    await db.commit()
    return True