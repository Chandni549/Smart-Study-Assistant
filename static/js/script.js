const chatArea = document.getElementById("chatArea");
const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const newChatBtn = document.getElementById("newChat");
const clearChatBtn = document.getElementById("clearChat");
const chatHistory = document.getElementById("chatHistory");

let currentChatId = null;
let isSending = false;

function addMessage(text, sender) {
    if (sender !== "user" && text.includes("Score:")) {
        let match = text.match(/Score:\s*(\d+)\s*\/\s*5/);
        if (match) {
            let correct = parseInt(match[1]);
            if (typeof progress !== "undefined") {
                progress.quizzes += correct;
                updateProgressUI();
            }
        }
    }
    const welcome = document.getElementById("welcome");
    if (welcome) welcome.remove();
    const message = document.createElement("div");
    message.className = sender === "user" ? "message user-message" : "message bot-message";
        if (sender === "user") {
        message.textContent = text;
    } else {
        message.innerHTML = marked.parse(text);
    }
    chatArea.appendChild(message);
    chatArea.scrollTop = chatArea.scrollHeight;
}

function startNewChat() {
    currentChatId = null;
    chatArea.innerHTML = `
        <div class="welcome" id="welcome">
            <div class="welcome-icon">✦</div>
            <h1>How can I help you today?</h1>
            <p>Ask anything. Let's explore ideas together.</p>
        </div>`;
    messageInput.value = "";
    loadHistory();
}

async function sendMessage() {
    const question = messageInput.value.trim();
    if (!question || isSending) return;
    isSending = true;
    sendBtn.disabled = true;
    addMessage(question, "user");
    messageInput.value = "";
    const loading = document.createElement("div");
    loading.className = "thinking";
    loading.id = "thinkingBubble";
    loading.innerHTML = `<span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="thinking-text">Thinking...</span>`;
    chatArea.appendChild(loading);
    chatArea.scrollTop = chatArea.scrollHeight;
    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: question, chat_id: currentChatId })
        });
        const data = await response.json();
        loading.remove();
        if (!response.ok) throw new Error(data.error || "Something went wrong");
        currentChatId = data.chat_id;
        addMessage(data.reply, "bot");
        await loadHistory();
    } catch (error) {
        loading.textContent = "Error: " + error.message;
    }
    isSending = false;
    sendBtn.disabled = false;
}

async function loadHistory() {
    try {
        const response = await fetch("/api/chats");
        const chats = await response.json();
        chatHistory.innerHTML = "";
        chats.forEach(chat => {
            const item = document.createElement("div");
            item.className = "history-item chat-item";
            item.dataset.id = chat.id;
            item.dataset.chatId = chat.id;
            const pinSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="white" style="vertical-align:-2px;margin-right:6px"><path d="M16 3a1 1 0 0 1 .7.3l4 4a1 1 0 0 1-.4 1.6l-2.6.7-3.2 3.2.5 3.7a1 1 0 0 1-1.7.8L12 16.3l-4.6 4.6a1 1 0 0 1-1.4-1.4l4.6-4.6-1-1.3a1 1 0 0 1 .8-1.7l3.7.5 3.2-3.2.7-2.6A1 1 0 0 1 16 3z"/></svg>`;
            const safeTitle = (chat.title || "New Chat").replace(/</g, "&lt;");
            item.innerHTML = chat.is_pinned ? pinSvg + safeTitle : safeTitle;
            if (chat.id === currentChatId) item.style.background = "#29364c";
            item.addEventListener("click", () => openChat(chat.id));
            chatHistory.appendChild(item);
        });
    } catch (error) {
        console.error("History error:", error);
    }
}

async function openChat(chatId) {
    try {
        const response = await fetch(`/api/chats/${chatId}`);
        const messages = await response.json();
        currentChatId = chatId;
        chatArea.innerHTML = "";
        messages.forEach(message => {
            addMessage(message.content, message.role === "user" ? "user" : "bot");
        });
        await loadHistory();
    } catch (error) {
        console.error("Open chat error:", error);
    }
}

async function clearCurrentChat() {
    if (!currentChatId) { startNewChat(); return; }
    if (!confirm("Clear this conversation?")) return;
    try {
        const response = await fetch(`/api/chats/${currentChatId}`, { method: "DELETE" });
        if (!response.ok) throw new Error("Could not clear chat");
        startNewChat();
        await loadHistory();
    } catch (error) { alert(error.message); }
}

sendBtn.addEventListener("click", sendMessage);
newChatBtn.addEventListener("click", startNewChat);
clearChatBtn.addEventListener("click", clearCurrentChat);

messageInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
});

const micBtn = document.getElementById("micBtn");
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;
    micBtn.addEventListener("click", () => {
        recognition.start();
        micBtn.classList.add("listening");
    });
    recognition.onresult = function(event) {
        messageInput.value += event.results[0][0].transcript;
        messageInput.focus();
        micBtn.classList.remove("listening");
    };
    recognition.onend = function() { micBtn.classList.remove("listening"); };
    recognition.onerror = function() { micBtn.classList.remove("listening"); alert("Microphone error. Please check microphone permission."); };
} else {
    micBtn.addEventListener("click", () => alert("Please use Chrome or Edge for voice input."));
}

const pdfBtn = document.getElementById("pdfBtn");
const pdfInput = document.getElementById("pdfInput");
pdfBtn.addEventListener("click", () => pdfInput.click());
pdfInput.addEventListener("change", async () => {
    const file = pdfInput.files[0];
    if (!file) return;
    addMessage("📎 PDF upload ho rahi hai: " + file.name, "user");
    const formData = new FormData();
    formData.append("pdf", file);
    if (currentChatId) formData.append("chat_id", currentChatId);
    try {
        const response = await fetch("/api/upload", { method: "POST", body: formData });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Upload fail ho gaya");
        currentChatId = data.chat_id;
        addMessage("✅ " + data.message + " Now,ask question from this pdf!", "bot");
        await loadHistory();
    } catch (error) {
        addMessage("❌ Error: " + error.message, "bot");
    }
    pdfInput.value = "";
});

const menuBtn2 = document.getElementById("menuBtn");
const closeBtn2 = document.getElementById("closeBtn");
const sidebar2 = document.querySelector(".sidebar");
if (menuBtn2 && sidebar2) menuBtn2.addEventListener("click", (e) => { e.stopPropagation(); sidebar2.classList.add("open"); });
if (closeBtn2 && sidebar2) closeBtn2.addEventListener("click", (e) => { e.stopPropagation(); sidebar2.classList.remove("open"); });
document.addEventListener("click", (e) => {
    if (window.innerWidth <= 700 && sidebar2 && sidebar2.classList.contains("open")) {
        if (!sidebar2.contains(e.target) && e.target !== menuBtn2) sidebar2.classList.remove("open");
    }
});

let currentMode = "chat";
const chatModeBtn = document.getElementById("chatModeBtn");
const studyModeBtn = document.getElementById("studyModeBtn");
const studyTools = document.getElementById("studyTools");
function setMode(mode) {
    currentMode = mode;
    if (mode === "study") {
        studyModeBtn.classList.add("active");
        chatModeBtn.classList.remove("active");
        studyTools.style.display = "flex";
        messageInput.placeholder = "Write your message and topic here";
    } else {
        chatModeBtn.classList.add("active");
        studyModeBtn.classList.remove("active");
        studyTools.style.display = "none";
        messageInput.placeholder = "Ask anything...";
    }
}
if (chatModeBtn) chatModeBtn.addEventListener("click", () => setMode("chat"));
if (studyModeBtn) studyModeBtn.addEventListener("click", () => setMode("study"));

function quickStudy(type) {
    const topic = messageInput.value.trim();
    if (!topic) {
        messageInput.placeholder = "Write your message and topic here";
        messageInput.focus();
        return;
    }
    if (type === "quiz") { startClickQuiz(topic); return; }
    let prompt = "";
    if (type === "explain") prompt = "Is topic ko bahut simple language me, example ke saath samjhao: " + topic;
    else if (type === "notes") prompt = `Create detailed, easy to understand study notes on ${topic}. Use headings, bullet points, important points and examples. Keep language simple.`;
    else if (type === "doubt") prompt = "Is question ka step-by-step solution do, aasan bhasha me: " + topic;
    messageInput.value = prompt;
    document.getElementById("sendBtn").click();
}

let quizData = [];
let currentQ = 0;
let quizScore = 0;
let quizTopic = "";
async function startClickQuiz(topic) {
  quizTopic = topic;
  messageInput.value = "";

  if (!document.getElementById("quizBox")) {
    const box = document.createElement("div");
    box.id = "quizBox";
    box.className = "quiz-box";
    box.innerHTML = `
      <div id="allQuestions"></div>
      <button id="submitQuizBtn" onclick="submitQuiz()" style="display:none; width:100%; padding:12px; background:#1e88e5; color:white; border:none; border-radius:8px; font-size:16px; margin-top:15px;">Submit Test</button>
      <h3 id="quizResult"></h3>`;
    chatArea.appendChild(box);
  }

  const welcome = document.getElementById("welcome");
  if (welcome) welcome.remove();

  document.getElementById("quizBox").style.display = "block";
  document.getElementById("allQuestions").innerHTML = `
  <div class="quiz-loading">
    <div class="quiz-spinner"></div>
    <p>Generating quiz...</p>
    <span>Preparing 5 questions on ${topic}</span>
  </div>`;
  document.getElementById("quizResult").innerText = "";
  const btn = document.getElementById("submitQuizBtn");
  if (btn) btn.style.display = "none";

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: `Create 5 MCQs on ${topic}. Return ONLY JSON array like this: [{"q":"Question?","options":["A1","A2","A3","A4"],"answer":0}] where answer is index 0-3. No extra text.`,
        chat_id: null
      })
    });
    const data = await res.json();
    console.log("Quiz reply:", data);
    if (!res.ok) throw new Error(data.error || "Server error");

    let text = (data.reply || "").replace(/```json|```/g, "").trim();
    const start = text.indexOf("[");
    const end = text.lastIndexOf("]");
    if (start === -1 || end === -1) {
      throw new Error("The AI did not give the correct answer : " + text.slice(0, 150));
    }
    quizData = JSON.parse(text.substring(start, end + 1));
    showQuiz();
    chatArea.scrollTop = chatArea.scrollHeight;
  } catch (e) {
    document.getElementById("allQuestions").innerHTML = "An error occurred: " + e.message + " - Try again";
  }
}

function showQuiz() {
  const letters = ["A", "B", "C", "D"];
  let html = "";
  quizData.forEach((q, i) => {
    html += `<div class="quiz-q"><p>Q${i+1}. ${q.q}</p>`;
    q.options.forEach((opt, j) => {
      html += `<label class="quiz-opt"><input type="radio" name="q${i}" value="${opt}" onchange="checkAllTicked()"> ${letters[j]}. ${opt}</label>`;
    });
    html += `</div>`;
  });
  document.getElementById("allQuestions").innerHTML = html;
  document.getElementById("submitQuizBtn").style.display = "none";
}

function checkAllTicked() {
  let ticked = 0;
  quizData.forEach((q, i) => {
    if (document.querySelector(`input[name="q${i}"]:checked`)) ticked++;
  });
  if (ticked === quizData.length) {
    document.getElementById("submitQuizBtn").style.display = "block";
  }
}

function submitQuiz() {
  let score = 0;
  quizData.forEach((q, i) => {
    let sel = document.querySelector(`input[name="q${i}"]:checked`);
    if (sel && sel.value === q.options[q.answer]) score++;
  });
  document.getElementById("quizResult").innerText = `Score: ${score} / ${quizData.length} 🎉`;
  if (typeof progress !== "undefined") {
    progress.quizzes += score;
    updateProgressUI();
  }
}

loadHistory();