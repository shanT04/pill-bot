from pymongo import MongoClient

MONGO_URI = "mongodb+srv://santisanthosh6382909271:6382909271SANTIparu@first2140.myrgd.mongodb.net/?retryWrites=true&w=majority&appName=first2140"
client = MongoClient(MONGO_URI)
db = client["PILL-PROJECT"]
users = db["USERS"]

# Check if test user exists
if not users.find_one({"username": "admin"}):
    users.insert_one({"username": "admin", "password": "password123"})
    print("Test user 'admin' created.")
else:
    print("Test user 'admin' already exists.")
