# 📚 Padhai Dost – Smart Study Assistant

### Your Personal AI-Powered Learning Companion

**🌐 Live Demo:** https://smart-study-assistant-9ap2.onrender.com/

Padhai Dost is an AI-powered web application designed to make learning easier, smarter, and more interactive. It helps students ask questions, understand difficult concepts, study from PDF documents, and generate learning materials using Artificial Intelligence.

Built with Python, Flask, JavaScript, and Google's Gemini API, Padhai Dost brings multiple study features together in one user-friendly platform.

## ✨ Features

### 🤖 AI Chat
- Ask questions on any topic.
- Get AI-generated answers instantly.
- Understand complex concepts through simple explanations.
- Interactive conversational experience.

### 📖 Study Mode
- Generate topic-based quizzes.
- Create study notes.
- Get easy explanations.
- Clear academic doubts.

### 📄 PDF-Based Learning
- Upload PDF study materials.
- Ask questions based on uploaded documents.
- Get document-based answers.

### 🎙️ Voice Input
- Ask questions using voice input.
- Make learning more convenient.

### 💬 Chat History
- Save previous conversations.
- Create new chats.
- Access recent conversations.
- Manage chat sessions.

### 🎨 User Interface
- Modern dark-themed interface.
- Clean and user-friendly design.
- Interactive chat layout.
- Online status indicator.

## 🖥️ Application Preview

### Main Chat Interface
## Screenshots

![Padhai Dost UI](screenshots/home.png)

Main interface of the AI Study Assistant.

## 🛠️ Tech Stack

| Technology | Purpose |
| --- | --- |
| HTML5 | Frontend Structure |
| CSS3 | UI Design and Styling |
| JavaScript | Frontend Interactions |
| Python | Backend Logic |
| Flask | Web Framework |
| Google Gemini API | AI Integration |
| SQLite | Chat History Database |
| PyMuPDF | PDF Text Extraction |
| Python-dotenv | Environment Configuration |

## 📂 Project Structure

```
Padhai-Dost/
│
├── static/
│   ├── css/
│   │   └── style.css
│   │
│   └── js/
│       └── script.js
│
├── templates/
│   └── index.html
│
├── app.py
├── chatbot.py
├── database.db
│
├── .env
├── .gitignore
├── README.md
│
├── venv/              # Local virtual environment
└── __pycache__/       # Python cache files
```

### File Description

| File / Folder | Description |
| --- | --- |
| `app.py` | Flask application and backend routes |
| `chatbot.py` | AI chatbot functionality |
| `templates/` | HTML templates |
| `static/css/` | Application styling |
| `static/js/` | Frontend JavaScript |
| `database.db` | SQLite database |
| `.env` | API key configuration |
| `.gitignore` | Files excluded from Git |

## ⚙️ Installation & Setup

### 1. Clone the Repository
```bash
git clone https://github.com/Chandni549/Smart-Study-Assistant.git
```

### 2. Open Project Directory
```bash
cd Smart-Study-Assistant
```

### 3. Create a Virtual Environment
```bash
python -m venv venv
```

### 4. Activate Virtual Environment

Windows:
```bash
venv\Scripts\activate
```

### 5. Install Required Libraries
```bash
pip install flask google-genai python-dotenv PyMuPDF
```

### 6. Configure API Key

Create a `.env` file in the root directory.

```
GEMINI_API_KEY=your_api_key_here
```

Replace the placeholder with your Google Gemini API key.

### 7. Run the Application
```bash
python app.py
```

### 8. Open in Browser
```
http://127.0.0.1:5000
```

Your Padhai Dost application is ready to use!

## 🔐 Security

- API credentials are stored in environment variables.
- `.env` is excluded through `.gitignore`.
- Virtual environment files are excluded from version control.
- Never expose API keys in public repositories.

## 🚀 Future Enhancements

Potential improvements for future versions:

- [ ] User Authentication
- [ ] Multiple PDF Support
- [ ] Improved PDF Question Answering
- [ ] Multilingual AI Support
- [ ] Personalized Study Recommendations
- [ ] Quiz Performance Tracking
- [ ] Downloadable Study Notes
- [ ] Improved Voice Interaction

## 🎯 Project Objective

The objective of Padhai Dost is to make AI-powered education more accessible to students by combining conversational AI, document-based learning, and interactive study tools into a single platform.

## 👩‍💻 Author

**Chandni**

Project: Padhai Dost – Smart Study Assistant

## ⭐ Show Your Support

If you find this project useful, consider giving it a star ⭐ on GitHub.

**Padhai Dost – Learn Smarter. Study Better. Grow Together.**