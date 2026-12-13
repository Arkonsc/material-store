"""Проверка настоящих учебных адресов; отсутствие сети не выдаём за HTTP 503."""
import asyncio
import os
from external import exchange_rate, _cache


async def main():
    base = "https://mocks.academy.sharapov.biz/er-api"
    for suffix in ["", "/_fault/503", "/_fault/timeout", "/_fault/garbage", "/_fault/reset"]:
        os.environ["EXTERNAL_API_BASE"] = base + suffix
        os.environ["EXTERNAL_TIMEOUT"] = "5"
        _cache.clear()
        try:
            print(base + suffix, await exchange_rate("USD"), flush=True)
        except ValueError as exc:
            print(base + suffix, str(exc), flush=True)


if __name__ == "__main__": asyncio.run(main())
