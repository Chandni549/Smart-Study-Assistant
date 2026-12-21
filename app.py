from flask import Flask, request, jsonify, render_template
from google import genai
from dotenv import load_dotenv
import os
import sqlite3
import uuid
import base64
import fitz  # PDF padhne ke liye

# Environment setup
load_dotenv()

app = Flask(__name__)

# Gemini API connection
api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("GEMINI_API_KEY .env file mein nahi mili!")

client = genai.Client(api_key=api_key)

DB = "database.db"
# PDF ka text yaha save rahega - har chat ke liye alag
pdf_store = {}
pdf_bytes_store = {}

# Database setup
def init_db():
    conn = sqlite3.connect(DB)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS chats (
            id TEXT PRIMARY KEY,
            title TEXT,
            is_pinned INTEGER DEFAULT 0
        )
    """)
    # Purani database me bhi column add karne ke liye
    try:
        conn.execute("ALTER TABLE chats ADD COLUMN is_pinned INTEGER DEFAULT 0")
    except:
        pass
    conn.execute("""
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            chat_id TEXT,
            role TEXT,
            content TEXT
        )
    """)
    conn.commit()
    conn.close()

# Website homepage
@app.route("/")
def home():
    return render_template("index.html")

# Get all chat history - Pinned wali sabse upar
@app.route("/api/chats")
def get_chats():
    conn = sqlite3.connect(DB)
    chats = conn.execute(
        "SELECT id, title, is_pinned FROM chats ORDER BY is_pinned DESC, rowid DESC"
    ).fetchall()
    conn.close()
    return jsonify([
        {"id": c[0], "title": c[1], "is_pinned": c[2]}
        for c in chats
    ])

# Get previous conversation
@app.route("/api/chats/<chat_id>")
def get_messages(chat_id):
    conn = sqlite3.connect(DB)
    rows = conn.execute(
        "SELECT role, content FROM messages WHERE chat_id=? ORDER BY id",
        (chat_id,)
    ).fetchall()
    conn.close()
    return jsonify([{"role": r, "content": c} for r, c in rows])

# Delete current conversation
@app.route("/api/chats/<chat_id>", methods=["DELETE"])
def delete_chat(chat_id):
    conn = sqlite3.connect(DB)
    conn.execute("DELETE FROM messages WHERE chat_id=?", (chat_id,))
    conn.execute("DELETE FROM chats WHERE id=?", (chat_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True})

# Rename Chat - long press menu se
@app.route("/api/chats/<chat_id>/rename", methods=["POST"])
def rename_chat(chat_id):
    data = request.get_json(silent=True) or {}
    new_title = data.get("title", "").strip()
    if not new_title:
        return jsonify({"error": "Title is empty"}), 400
    conn = sqlite3.connect(DB)
    conn.execute("UPDATE chats SET title=? WHERE id=?", (new_title, chat_id))
    conn.commit()
    conn.close()
    return jsonify({"success": True})

# Pin / Unpin Chat
@app.route("/api/chats/<chat_id>/pin", methods=["POST"])
def pin_chat(chat_id):
    conn = sqlite3.connect(DB)
    cur = conn.execute("SELECT is_pinned FROM chats WHERE id=?", (chat_id,)).fetchone()
    new_val = 0 if cur and cur[0] else 1
    conn.execute("UPDATE chats SET is_pinned=? WHERE id=?", (new_val, chat_id))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "is_pinned": new_val})
# PDF Upload API - RAG ka pehla step
@app.route("/api/upload", methods=["POST"])
def upload_pdf():
    if "pdf" not in request.files:
        return jsonify({"error": "PDF is not found"}), 400
    file = request.files["pdf"]
    chat_id = request.form.get("chat_id") or str(uuid.uuid4())
    if file.filename == "":
        return jsonify({"error": "File is empty"}), 400
    try:
        pdf_bytes = file.read()
        if len(pdf_bytes) > 5 * 1024 * 1024:
            return jsonify({"error": "PDF bahut badi hai. Please 5MB se chhoti PDF dalo."}), 400
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        num_pages = len(doc)
        if num_pages > 15:
            doc.close()
            return jsonify({"error": f"Ye PDF {num_pages} page ki hai. Please 15 page tak ki PDF dalo, free server pe isse badi nahi chalegi."}), 400
        text = ""
        for page in doc:
            text += page.get_text() + "\n"
            if len(text) > 15000:
                break
        doc.close()
        
        pdf_bytes_store.clear()
        pdf_bytes_store[chat_id] = base64.b64encode(pdf_bytes).decode()
        del pdf_bytes
        pdf_store.clear()
        pdf_store[chat_id] = text[:15000]
        return jsonify({
            "success": True,
            "chat_id": chat_id,
            "message": f"I have read the pdf! {num_pages} pages, {len(text)} letters mile."
        })
    except Exception as e:
        app.logger.exception("PDF error")
        return jsonify({"error": "I had trouble reading the pdf"}), 500


# Main chatbot API
@app.route("/api/chat", methods=["POST"])
def chat():
    data = request.get_json(silent=True) or {}
    question = data.get("message", "").strip()
    chat_id = data.get("chat_id") or str(uuid.uuid4())
    if not question:
        return jsonify({"error": "Please enter a question"}), 400
    conn = sqlite3.connect(DB)
    existing = conn.execute(
        "SELECT id FROM chats WHERE id=?",
        (chat_id,)
    ).fetchone()
    # Recent ke liye chhota title banao
    if "Create 5 MCQs" in question:
        title = "Quiz on " + question.replace("Create 5 MCQs on ", "").split(".")[0]
    elif "Create detailed" in question:
        title = "Notes on " + question.replace("Create detailed, easy to understand study notes on ", "").split(".")[0]
    elif "Explain" in question:
        title = "Explain " + question.replace("Explain ", "").split(".")[0]
    elif "doubt" in question.lower():
        title = "Doubt on " + question.split("on ")[-1].split(".")[0]
    else:
        title = question[:40]
    if not existing:
        conn.execute(
            "INSERT INTO chats (id, title) VALUES (?, ?)",
            (chat_id, title)
        )
    conn.execute(
        "INSERT INTO messages (chat_id, role, content) VALUES (?, ?, ?)",
        (chat_id, "user", question)
    )
    rows = conn.execute(
        "SELECT role, content FROM messages WHERE chat_id=? ORDER BY id",
        (chat_id,)
    ).fetchall()
    conn.commit()
    conn.close()
    # Agar is chat ke liye PDF hai, to usko Gemini ko de do - Yahi RAG hai!
    pdf_text = pdf_store.get(chat_id, "")or next(iter(pdf_store.values()), "")
    history = rows[-6:]
    contents = [
        {"role": "user" if role == "user" else "model", "parts": [{"text": content}]}
        for role, content in history[:-1]
    ]
    
    if (pdf_text.strip() or pdf_bytes_store) and "Create 5 MCQs" not in question:
                    last_prompt = f"Tum Padhai Dost ho, ek achhe teacher ki tarah samjhao. Neeche PDF ka text diya hai, usi ko base bana ke sawal ka jawab apne shabdo me easy Hinglish me samjhao, example bhi do. Agar sawal ka jawab PDF me seedha nahi hai lekin topic usi se juda hai, to PDF se jod ke samjha do. Sirf tab bolo 'Ye PDF me nahi hai' jab sawal PDF se bilkul alag ho.\n\nPDF ka text:\n{pdf_text}\n\nSawal: {question} Jawab simple plain text me do, ### aur ** jaise markdown symbol bilkul mat use karo, heading number se likho jaise 1. 2. 3."
    else:
        last_prompt = question
    contents.append({"role": "user", "parts": [{"text": last_prompt}]})
    pdf_b64 = next(iter(pdf_bytes_store.values()), "")
    if pdf_b64 and "Create 5 MCQs" not in question:
        contents[-1]["parts"].insert(0, {"inline_data": {"mime_type": "application/pdf", "data": pdf_b64}})
    answer = None
    last_error = None
    for model_name in ["gemini-3.5-flash-lite", "gemini-2.5-flash-lite", "gemini-2.5-flash"]:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=contents
            )
            answer = response.text or "No response received."
            break
        except Exception as e:
            last_error = e
            app.logger.exception(f"Gemini API error ({model_name})")
    try:
        if answer is None:
            raise last_error
        conn = sqlite3.connect(DB)
        conn.execute(
            "INSERT INTO messages (chat_id, role, content) VALUES (?, ?, ?)",
            (chat_id, "assistant", answer)
        )
        conn.commit()
        conn.close()
        return jsonify({
            "chat_id": chat_id,
            "reply": answer
        })
    except Exception as e:
        app.logger.exception("Gemini API error")
        return jsonify({
            "error": "AI response failed. Please check your API configuration."
        }), 500

# Start server
init_db()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)
