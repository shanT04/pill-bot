import cv2
import numpy as np
import requests
from ultralytics import YOLO
import base64

class YoloService:
    def __init__(self, model_path, esp32_url, conf_threshold=0.25):
        self.model = YOLO(model_path)
        self.esp32_url = esp32_url
        self.conf_threshold = conf_threshold
        self.labels = self.model.names
        print("Loaded model. CLASS NAMES:", self.labels)

    def get_image_from_esp32(self):
        try:
            # For testing without live camera, you might want to load a local file if this fails
            # But for now we stick to the requirement
            r = requests.get(self.esp32_url, timeout=5)
            r.raise_for_status()
            arr = np.frombuffer(r.content, dtype=np.uint8)
            img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
            if img is None:
                raise RuntimeError("cv2.imdecode returned None")
            return img
        except Exception as e:
            print("ERROR: cannot fetch image:", e)
            return None

    def process_capture(self):
        frame = self.get_image_from_esp32()
        if frame is None:
            return None, None

        # Run inference
        results = self.model(frame, verbose=False)
        r = results[0] if isinstance(results, list) else results

        count_autrin_present = 0
        count_autrin_absent = 0
        count_dolo_present = 0
        count_dolo_absent = 0

        if hasattr(r, "boxes"):
            boxes = r.boxes
            for box in boxes:
                conf = float(box.conf) if hasattr(box, "conf") else float(box.confidence)
                cls_id = int(box.cls) if hasattr(box, "cls") else int(box.cls)
                if conf < self.conf_threshold:
                    continue
                classname = self.labels.get(cls_id, str(cls_id))
                
                # Exact match from your provided script
                if classname == "Autrin present":
                    count_autrin_present += 1
                elif classname == "Autrin absent":
                    count_autrin_absent += 1
                elif classname == "Dolo present":
                    count_dolo_present += 1
                elif classname == "Dolo Absent":
                    count_dolo_absent += 1

        # Draw annotations
        try:
            annotated = r.plot()
        except Exception:
            annotated = frame.copy()

        # Encode image to base64 for frontend
        _, buffer = cv2.imencode('.jpg', annotated)
        img_base64 = base64.b64encode(buffer).decode('utf-8')

        data = {
            "autrin_present": count_autrin_present,
            "autrin_absent": count_autrin_absent,
            "dolo_present": count_dolo_present,
            "dolo_absent": count_dolo_absent
        }

        return img_base64, data
