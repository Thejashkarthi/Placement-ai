import redis
from config import settings

def get_redis():
    return redis.Redis.from_url(settings.REDIS_URL, decode_responses=True)

redis_client = get_redis()
