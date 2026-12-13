"""Учебный курс валют для оценки импортной поставки. Кэш на 10 минут."""
import os
import time
import httpx2

_cache: dict[str, tuple[float, dict]] = {}


async def exchange_rate(currency: str = "USD") -> dict:
    currency = currency.strip().upper()
    if currency not in ("USD", "EUR", "CNY"):
        raise ValueError("Валюта должна быть USD, EUR или CNY.")
    base = os.getenv("EXTERNAL_API_BASE", "https://mocks.academy.sharapov.biz/er-api").rstrip("/")
    key = f"{base}/{currency}"
    if key in _cache and time.monotonic() - _cache[key][0] < 600:
        return {**_cache[key][1], "cached": True}
    try:
        async with httpx2.AsyncClient(timeout=float(os.getenv("EXTERNAL_TIMEOUT", "5")),
                                      headers={"User-Agent": "StudentWarehouse/1.0"}) as client:
            response = await client.get(f"{base}/v6/latest/{currency}")
            response.raise_for_status()
            data = response.json()
            rate = data["rates"]["RUB"]
            if not isinstance(rate, (int, float)) or not 0 < rate < 1_000_000:
                raise ValueError()
    except httpx2.TimeoutException:
        raise ValueError("Внешний сервис не ответил вовремя. Повторите позже.") from None
    except httpx2.HTTPStatusError as exc:
        raise ValueError(f"Внешний сервис вернул ошибку HTTP {exc.response.status_code}.") from None
    except httpx2.RequestError:
        raise ValueError("Внешний сервис недоступен. Проверьте подключение.") from None
    except (ValueError, KeyError, TypeError):
        raise ValueError("Внешний сервис прислал некорректные данные.") from None
    result = {"currency": currency, "rub_per_unit": rate,
              "source": base, "cached": False,
              "note": "Учебный курс. Стоимость в рублях = сумма в валюте × курс."}
    _cache[key] = (time.monotonic(), result)
    return result
