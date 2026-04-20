import asyncio
from motor.motor_asyncio import AsyncIOMotorClient

URL = 'mongodb+srv://aswalh0707_db_user:eJUCk1RGxfC8fc0Y@cluster0.rraefog.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0'

async def main():
    try:
        client = AsyncIOMotorClient(URL, serverSelectionTimeoutMS=8000)
        resp = await client.admin.command('ping')
        print({'ok': True, 'resp': resp})
    except Exception as e:
        print({'ok': False, 'error': str(e)})
    finally:
        try:
            client.close()
        except Exception:
            pass

if __name__ == '__main__':
    asyncio.run(main())
