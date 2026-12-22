"""HTTP routes for api."""

from fastapi import APIRouter

from app.api.analytics.router import router as analytics
from app.api.catalog.router import router as catalog
from app.api.demo.router import router as demo
from app.api.integrations.router import router as integrations
from app.api.inventory.router import router as inventory
from app.api.sales.router import router as sales
from app.core.constants import API_PREFIX

router = APIRouter(
    prefix=API_PREFIX,
    responses={
        404: {"description": "Не найдено"},
        409: {"description": "Конфликт"},
        422: {"description": "Ошибка данных"},
        500: {"description": "Ошибка сервера"},
    },
)
router.include_router(catalog)
router.include_router(inventory)
router.include_router(sales)
router.include_router(analytics)
router.include_router(demo)
router.include_router(integrations)
