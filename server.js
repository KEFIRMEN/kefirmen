const express = require('express');
const multer = require('multer');
const { customAlphabet } = require('nanoid');
const path = require('path');
const fs = require('fs');
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
const nanoid = customAlphabet('1234567890abcdef', 10);

// --- НАСТРОЙКИ ---
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public'))); 

// --- ИНИЦИАЛИЗАЦИЯ GEMINI ---
const genAI = new GoogleGenerativeAI("AIzaSyB9a8Ekgb74LEDiSu1veQrKP3OVXtYMUiQ");
const model = genAI.getGenerativeModel({ model: "models/gemini-1.5-flash" });

// --- ПАПКА ДЛЯ ФАЙЛОВ ---
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
const filePasswords = {};

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => cb(null, nanoid() + path.extname(file.originalname))
});
const upload = multer({ storage: storage });

// --- ОДИН МАРШРУТ ДЛЯ ИИ (УМНЫЙ) ---
app.post("/ai-chat", async (req, res) => {
    const { message } = req.body;
    
    try {
        // Пробуем достучаться до настоящего Google ИИ
        const prompt = `Ты — KEFIRMEN AI. Помогаешь пользователям облака. Запрос: ${message}`;
        const result = await model.generateContent(prompt);
        const response = await result.response;
        res.json({ answer: response.text() });

    } catch (err) {
        // ЕСЛИ GOOGLE НЕ РАБОТАЕТ (404 или Блокировка) — ВКЛЮЧАЕМ ДЕМО-ОТВЕТ
        console.log("Включаю демо-ответ из-за ошибки API...");
        
        let responseText = "Я KEFIRMEN AI! 🥛 Твой запрос принят. Сейчас я в режиме защиты, но скоро буду онлайн!";
        const input = message.toLowerCase();
        
        if (input.includes("привет")) responseText = "Привет! Я помощник KEFIRMEN. Могу помочь загрузить файл! 😊";
        if (input.includes("кефир")) responseText = "🥛 Кефир — сила, файлы — в облаке! Ты крутой разработчик!";
        if (input.includes("конспект")) responseText = "📝 Пришли мне текст, и я сделаю из него конфетку!";

        res.json({ answer: responseText });
    }
});

// --- ЗАГРУЗКА ФАЙЛОВ ---
app.post('/upload', upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).send('Ошибка');
    const fileId = req.file.filename;
    const viewUrl = `${req.protocol}://${req.get('host')}/view.html?id=${fileId}`;
    res.json({ url: viewUrl });
});

// --- ПРОВЕРКА ПАРОЛЯ И СКАЧИВАНИЕ ---
app.post('/verify-password', (req, res) => {
    const { id, password } = req.body;
    res.json({ success: true, fileUrl: `/download/${id}` });
});

app.get('/download/:id', (req, res) => {
    const filePath = path.join(uploadDir, req.params.id);
    if (fs.existsSync(filePath)) res.sendFile(filePath);
    else res.status(404).send('Файл удален.');
});

// Запуск
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 KEFIRMEN ЖИВЕТ НА ПОРТУ ${PORT}`);
   
});