from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
import os
from yolo_service import YoloService

app = Flask(__name__)
CORS(app) # Enable CORS for all routes

# MongoDB Configuration
MONGO_URI = "mongodb+srv://santisanthosh6382909271:6382909271SANTIparu@first2140.myrgd.mongodb.net/?retryWrites=true&w=majority&appName=first2140"
DB_NAME = "PILL-PROJECT"
COLLECTION_NAME = "USERS"

try:
    client = MongoClient(MONGO_URI)
    db = client[DB_NAME]
    users_collection = db[COLLECTION_NAME]
    # Quick check to verify connection
    client.admin.command('ping')
    print("Connected to MongoDB successfully!")
except Exception as e:
    print(f"Error connecting to MongoDB: {e}")

# YOLO Configuration
# Adjust paths as necessary. Assuming running from d:/yolo/backend
MODEL_PATH = "../my_model/my_model.pt" 
ESP32_URL = "http://192.168.0.7/capture"

yolo_service = YoloService(MODEL_PATH, ESP32_URL)

@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')

    if not username or not password:
        return jsonify({"success": False, "message": "Username and password required"}), 400

    user = users_collection.find_one({"username": username, "password": password})
    
    if user:
        return jsonify({"success": True, "message": "Login successful", "user": {"username": username}})
    else:
        return jsonify({"success": False, "message": "Invalid credentials"}), 401

@app.route('/api/capture', methods=['GET'])
def capture():
    try:
        image_base64, counts = yolo_service.process_capture()
        if image_base64 is None:
             return jsonify({"success": False, "message": "Failed to capture image from ESP32"}), 503
        
        return jsonify({
            "success": True,
            "image": f"data:image/jpeg;base64,{image_base64}",
            "counts": counts
        })
    except Exception as e:
        print(f"Capture error: {e}")
        return jsonify({"success": False, "message": str(e)}), 500

@app.route('/')
def index():
    return app.send_static_file('index.html')

@app.route('/<path:path>')
def static_proxy(path):
    return app.send_static_file(path)

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
