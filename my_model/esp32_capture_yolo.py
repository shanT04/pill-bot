# esp32_capture_yolo.py
import time
import cv2
import requests
import numpy as np
from ultralytics import YOLO

# ===== CONFIGURE THESE =====
ESP32_URL = "http://192.168.0.7/capture"   # your ESP32 single-frame URL
MODEL_PATH = "my_model.pt"                 # your YOLOv11 model path
POLL_INTERVAL = 1.0                        # seconds between captures
CONF_THRESHOLD = 0.25                      # optionally filter low-confidence detections
SAVE_LAST_IMAGE = True                     # save latest capture as last_capture.jpg
# ============================

# Load model
model = YOLO(MODEL_PATH)
labels = model.names   # dict-like mapping: id -> class name
print("Loaded model. CLASS NAMES:", labels)

# Helper: download image from ESP32 /capture
def get_image_from_esp32(url, timeout=5):
    try:
        r = requests.get(url, timeout=timeout)
        r.raise_for_status()
        arr = np.frombuffer(r.content, dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if img is None:
            raise RuntimeError("cv2.imdecode returned None")
        return img
    except Exception as e:
        print("ERROR: cannot fetch image:", e)
        return None

# Main loop
print("Starting capture loop. Press Ctrl+C to stop.")
cv2.namedWindow("YOLO Results", cv2.WINDOW_NORMAL)

try:
    while True:
        frame = get_image_from_esp32(ESP32_URL)
        if frame is None:
            time.sleep(POLL_INTERVAL)
            continue

        # Run inference (Ultralytics returns a list-like result)
        results = model(frame, verbose=False)  # returns a Results object or list
        r = results[0] if isinstance(results, list) else results

        # Optionally filter low-confidence boxes and count classes
        # The boxes object in Ultralytics results (v8/v11) often exposes .boxes or .boxes.data
        # We'll use r.boxes to iterate safely
        count_autrin_present = 0
        count_autrin_absent = 0
        count_dolo_present = 0
        count_dolo_absent = 0

        # If using ultralytics vX, r.boxes is accessible:
        if hasattr(r, "boxes"):
            boxes = r.boxes
            for box in boxes:
                conf = float(box.conf) if hasattr(box, "conf") else float(box.confidence)
                cls_id = int(box.cls) if hasattr(box, "cls") else int(box.cls)
                if conf < CONF_THRESHOLD:
                    continue
                classname = labels.get(cls_id, str(cls_id))
                # adjust these strings to exactly match your model's class names
                if classname == "Autrin present":
                    count_autrin_present += 1
                elif classname == "Autrin absent":
                    count_autrin_absent += 1
                elif classname == "Dolo present":
                    count_dolo_present += 1
                elif classname == "Dolo Absent":   # note exact capitalisation from your model
                    count_dolo_absent += 1

        # Draw annotated frame (Ultralytics has .plot())
        try:
            annotated = r.plot()  # draws on a copy or returns annotated image (Ultralytics helper)
        except Exception:
            # fallback: convert frame to displayable image
            annotated = frame.copy()

        # Put counts on image
        cv2.putText(annotated, f'Autrin Present: {count_autrin_present}', (10,30),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0,255,255), 2)
        cv2.putText(annotated, f'Autrin Absent: {count_autrin_absent}', (10,60),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0,255,255), 2)
        cv2.putText(annotated, f'Dolo Present: {count_dolo_present}', (10,90),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0,255,255), 2)
        cv2.putText(annotated, f'Dolo Absent: {count_dolo_absent}', (10,120),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0,255,255), 2)

        cv2.imshow("YOLO Results", annotated)
        if SAVE_LAST_IMAGE:
            cv2.imwrite("last_capture.jpg", frame)

        # print counts to console
        print(f"[{time.strftime('%H:%M:%S')}] Autrin P:{count_autrin_present} A:{count_autrin_absent}  Dolo P:{count_dolo_present} A:{count_dolo_absent}")

        # wait key with timeout equals poll interval in ms
        key = cv2.waitKey(int(POLL_INTERVAL*1000))
        if key == ord('q'):
            break

except KeyboardInterrupt:
    print("Stopped by user.")

cv2.destroyAllWindows()
