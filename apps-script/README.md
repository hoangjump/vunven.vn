# Google Sheets Integration — Apps Script

## Setup

1. Mở Google Sheets mới (hoặc đã có)
2. Vào **Extensions → Apps Script**
3. Xóa code mặc định, paste nội dung file `gsheets.js`
4. **Đổi `SECRET = 'CHANGE_ME'`** thành giá trị bí mật (khớp với `APPS_SCRIPT_SECRET` trong `.env`)
5. Deploy:
   - Click **Deploy → New deployment**
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Copy URL deployment (dạng `https://script.google.com/macros/s/.../exec`)

## API Usage

### Ghi dữ liệu (POST)
```bash
curl -X POST "https://script.google.com/.../exec" \
  -H "Content-Type: application/json" \
  -d '{
    "secret": "your_secret",
    "sheetName": "Sheet1",
    "fields": {
      "name": "Nguyễn Văn A",
      "email": "a@example.com",
      "phone": "0901234567"
    }
  }'
```

### Đọc dữ liệu (GET)
```bash
curl "https://script.google.com/.../exec?secret=your_secret&sheetName=Sheet1&limit=50&lastN=true"
```

## Qua NestJS Backend

### Đọc (public)
```
GET /api/v1/gsheets/data?scriptUrl=https://script.google.com/...&limit=50
```

### Ghi (cần JWT)
```
POST /api/v1/gsheets/submit
{ "scriptUrl": "https://script.google.com/...", "fields": { "name": "..." } }
```

### Ghi public (rate limited)
```
POST /api/v1/gsheets/submit-public
{ "scriptUrl": "https://script.google.com/...", "formId": "contact-form", "fields": { "name": "..." } }
```
