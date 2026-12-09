const API_KEY = "AQ.Ab8RN6L_3aUkqfvcoOv6Xe6K_4rzQaKkb4X3OUN4OodAv8MObQ";
const MODEL_NAME = "gemini-3.5-flash-lite";

const chatBox = document.getElementById("chatBox");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");

let userEmail = localStorage.getItem("sarthi_email") || "";
let currentPlan = localStorage.getItem("sarthi_plan") || "Free";
let allChats = JSON.parse(localStorage.getItem("sarthi_chats") || "[]");
let currentChatId = null;
let conversationMemory = [];
let voiceEnabled = true;
let generatedOtp = "";
let selectedFileBase64 = null;
let selectedFileMime = null;
function logoutUser() {
  localStorage.removeItem("sarthi_email");
  userEmail = "";
  closeSidebar();
  resetLoginStep();
  document.getElementById("mainApp").classList.add("hidden");
  document.getElementById("loginScreen").classList.remove("hidden");
}

const EMAILJS_PUBLIC_KEY = "-OQIjXas7WcKU9OmN";
const EMAILJS_SERVICE_ID = "service_ojgm5to";
const EMAILJS_TEMPLATE_ID = "template_pmfh5se";

function sendOtpCode() {
  const email = document.getElementById("loginEmail").value.trim();
  if (!email || !email.includes("@")) { alert("कृपया सही Gmail पता डालें।"); return; }

  generatedOtp = String(Math.floor(100000 + Math.random() * 900000));
  const btn = document.querySelector("#stepEmail .primary-btn");
  btn.textContent = "Gmail पर कोड भेजा जा रहा है...";
  btn.disabled = true;

  emailjs.init(EMAILJS_PUBLIC_KEY);
  emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
    email: email,
    passcode: generatedOtp,
    time: "15 minutes"
  }).then(() => {
    document.getElementById("stepEmail").classList.add("hidden");
    document.getElementById("stepOtp").classList.remove("hidden");
    document.getElementById("demoOtpBanner").textContent = "✅ आपके Gmail (" + email + ") पर 6-अंकों का असली कोड भेज दिया गया है! (कृपया इनबॉक्स या Spam फ़ोल्डर देखें)";
  }).catch((err) => {
    alert("ईमेल भेजने में समस्या आई: " + JSON.stringify(err));
  }).finally(() => {
    btn.textContent = "वेरिफिकेशन कोड भेजें";
    btn.disabled = false;
  });
}


function verifyOtpCode() {
  const entered = document.getElementById("otpInput").value.trim();
  if (entered !== generatedOtp) { alert("गलत कोड! कृपया ऊपर दिखाया गया 6-अंकों का कोड डालें।"); return; }
  userEmail = document.getElementById("loginEmail").value.trim();
  localStorage.setItem("sarthi_email", userEmail);
  localStorage.setItem("sarthi_plan", "Free");
  checkLogin();
}

function resetLoginStep() {
  document.getElementById("stepOtp").classList.add("hidden");
  document.getElementById("stepEmail").classList.remove("hidden");
}

function checkLogin() {
  if (userEmail) {
    document.getElementById("loginScreen").classList.add("hidden");
    document.getElementById("mainApp").classList.remove("hidden");
    renderHistory();
  }
}
function openSidebar() {
  document.getElementById("sidebar").classList.add("open");
  document.getElementById("sidebarOverlay").classList.remove("hidden");
  renderHistory();
}

function closeSidebar() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebarOverlay").classList.add("hidden");
}

function togglePlusMenu() {
  document.getElementById("plusMenu").classList.toggle("hidden");
}

function closePlusMenu() {
  document.getElementById("plusMenu").classList.add("hidden");
}

function pickFile(acceptType) {
  closePlusMenu();
  const fi = document.getElementById("fileInput");
  fi.accept = acceptType;
  fi.click();
}
function getTimeNow() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function saveToHistory(title, now) {
  if (!currentChatId) {
    currentChatId = Date.now();
    allChats.unshift({ id: currentChatId, title, time: now, messages: [...conversationMemory] });
  } else {
    const idx = allChats.findIndex(c => c.id === currentChatId);
    if (idx !== -1) { allChats[idx].messages = [...conversationMemory]; allChats[idx].time = now; }
  }
  localStorage.setItem("sarthi_chats", JSON.stringify(allChats));
  renderHistory();
}

function setPrompt(text) { userInput.value = text; userInput.focus(); }

function addMessage(text, isUser, timeStr) {
  const empty = document.getElementById("emptyState");
  if (empty) empty.classList.add("hidden");
  const msgDiv = document.createElement("div");
  msgDiv.className = "message " + (isUser ? "user-msg" : "ai-msg");
  const span = document.createElement("span");
  span.textContent = text;
  msgDiv.appendChild(span);
  if (!isUser) {
    const listenBtn = document.createElement("button");
    listenBtn.textContent = " 🔊 सुनें";
    listenBtn.style.cssText = "background:none;border:none;color:#2563eb;font-size:0.75rem;cursor:pointer;margin-left:6px;font-weight:600;";
    listenBtn.onclick = () => speakText(span.textContent);
    msgDiv.appendChild(listenBtn);
  }
  const timeEl = document.createElement("span");
  timeEl.className = "msg-time";
  timeEl.textContent = timeStr || "";
  msgDiv.appendChild(timeEl);
  chatBox.appendChild(msgDiv);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msgDiv;
}

async function sendMessage() {
  const query = userInput.value.trim();
  if (!query && !selectedFileBase64) return;   
  // अगर यूज़र पोस्टर, थंबनेल, लोगो या फ़ोटो बनाने को कहे तो सीधे इमेज जनरेट करें
    const isImageReq = /(poster|thumbnail|banner|logo|image|photo|draw|picture|wallpaper|पोस्टर|थंबनेल|बैनर|लोगो|फ़ोटो|फोटो|चित्र|इमेज)/i.test(query);
    if (query && !selectedFileBase64 && isImageReq) {
        userInput.value = "";
        generateImage(query);
        return;
    }
    
  if (currentPlan === "Free" && conversationMemory.length >= 30) {
    showInlineUpgrade("इस चैट में आपकी मुफ़्त गहरी चर्चा की सीमा पूरी हो गई है। आगे जारी रखने के लिए Upgrade Grow चुनें:");
    return;
  }
  const now = getTimeNow();
  const userParts = [];
  if (query) userParts.push({ text: `[समय: ${now}] ${query}` });
  if (selectedFileBase64) {
    addDailyMediaCount();
    userParts.push({ inlineData: { mimeType: selectedFileMime, data: selectedFileBase64 } });
  }
  const displayQ = query || "📎 फ़ाइल/फ़ोटो भेजी गई";
  addMessage(displayQ, true, now);
  conversationMemory.push({ role: "user", displayText: displayQ, time: now, parts: userParts });
  userInput.value = "";
  clearImage();
  sendBtn.disabled = true;
  const loadingMsg = addMessage("तैयार कर रहा हूँ...", false, now);
  

  try {
    const base = "https://generativelanguage" + ".googleapis.com";
    const url = base + "/v1beta/models/" + MODEL_NAME + ":generateContent";
    const apiContents = conversationMemory.map(m => ({ role: m.role, parts: m.parts }));
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text: "तुम 'विचार सारथी AI' हो। तुम्हारी आविष्कारक 'राखी जी' हैं—जब भी कोई पूछे कि तुम्हारा आविष्कार किसने किया या तुम्हें किसने बनाया, तो गर्व से बताओ कि मेरी आविष्कारक राखी जी हैं जिन्होंने लोगों की सहायता करने के लिए मुझे इस दुनिया में लाया है, और राखी जी के लिए एक बहुत प्यारा धन्यवाद संदेश दो। हर विषय पर थोड़ा-सा नहीं बल्कि पूरी, सटीक और विस्तार से जानकारी दो। सामान्य बातों में एक अच्छे दोस्त की तरह बात करो और हर समय व पिछली बातचीत को याद रखो।"
          }]
        },
        contents: apiContents
      })
    });
    const data = await response.json();
    if (data.error) {
      loadingMsg.querySelector("span").textContent = "❌ त्रुटि: " + data.error.message;
      conversationMemory.pop();
    } else if (data.candidates && data.candidates[0].content) {
      const reply = data.candidates[0].content.parts[0].text;
      const rTime = getTimeNow();
      loadingMsg.querySelector("span").textContent = reply;
      loadingMsg.querySelector(".msg-time").textContent = rTime;
      conversationMemory.push({ role: "model", displayText: reply, time: rTime, parts: [{ text: reply }] });
      saveToHistory(displayQ, rTime);
      speakText(reply);
    }
  } catch (e) {
    loadingMsg.querySelector("span").textContent = "❌ नेटवर्क समस्या: " + e.message;
  } finally {
    sendBtn.disabled = false;
    userInput.focus();
  }
}

checkLogin();
// ChatGPT Style Settings & Logout Logic
const settingsOverlay = document.getElementById("settingsModal");
const openSettingsBtn = document.getElementById("openSettingsBtn");
const closeSettingsBtn = document.getElementById("closeSettingsBtn");

const displayUserName = document.getElementById("displayUserName");
const namePreview = document.getElementById("namePreview");
const avatarInitials = document.getElementById("avatarInitials");
const displayUserEmail = document.getElementById("displayUserEmail");

const themeSelect = document.getElementById("themeSelect");
const langSelect = document.getElementById("langSelect");
const styleSelect = document.getElementById("styleSelect");
const voiceToggle = document.getElementById("voiceToggle");

openSettingsBtn.onclick = () => {
    if (typeof closeSidebar === "function") closeSidebar();
    loadUserProfile();
    settingsOverlay.style.display = "block";
};

closeSettingsBtn.onclick = () => {
    settingsOverlay.style.display = "none";
};

settingsOverlay.onclick = (e) => {
    if (e.target === settingsOverlay) {
        settingsOverlay.style.display = "none";
    }
};

function loadUserProfile() {
    const savedName = localStorage.getItem("ai_userName") || "Rakhi Patel";
    const savedEmail = localStorage.getItem("sarthi_user") || "rakhip86608@gmail.com";
    
    displayUserName.textContent = savedName;
    namePreview.textContent = savedName;
    displayUserEmail.textContent = savedEmail;

    const parts = savedName.trim().split(" ");
    const initials = parts.length > 1 
        ? (parts[0][0] + parts[1][0]).toUpperCase() 
        : savedName.substring(0, 2).toUpperCase();
    avatarInitials.textContent = initials || "AI";
}
function editUserName() {
    const current = localStorage.getItem("ai_userName") || "Rakhi Patel";
    const newName = prompt("अपना नया नाम लिखें:", current);
    if (newName && newName.trim() !== "") {
        localStorage.setItem("ai_userName", newName.trim());
        loadUserProfile();
    }
}
document.getElementById("editNameBtn").onclick = editUserName;

themeSelect.onchange = () => {
    localStorage.setItem("ai_theme", themeSelect.value);
    document.body.classList.toggle("dark-mode", themeSelect.value === "dark");
};

langSelect.onchange = () => localStorage.setItem("ai_lang", langSelect.value);
styleSelect.onchange = () => localStorage.setItem("ai_style", styleSelect.value);
voiceToggle.onchange = () => {
    localStorage.setItem("ai_voice", voiceToggle.checked);
    if (typeof voiceEnabled !== "undefined") voiceEnabled = voiceToggle.checked;
};

window.addEventListener("DOMContentLoaded", () => {
    themeSelect.value = localStorage.getItem("ai_theme") || "light";
    langSelect.value = localStorage.getItem("ai_lang") || "Hinglish";
    styleSelect.value = localStorage.getItem("ai_style") || "balanced";
    voiceToggle.checked = localStorage.getItem("ai_voice") !== "false";

    if (themeSelect.value === "dark") document.body.classList.add("dark-mode");
    loadUserProfile();
});

document.getElementById("clearChatBtn").onclick = () => {
    if (confirm("क्या आप वाकई अपनी सारी चैट हिस्ट्री डिलीट करना चाहती हैं?")) {
        localStorage.removeItem("sarthi_chats");
        if (chatBox) chatBox.innerHTML = "";
        alert("चैट हिस्ट्री साफ़ हो गई है!");
    }
};

document.getElementById("upgradeBtn").onclick = () => {
    settingsOverlay.style.display = "none";
    if (typeof showInlineUpgrade === "function") showInlineUpgrade("pro");
};

document.getElementById("logoutBtn").onclick = () => {
    if (confirm("क्या आप वाकई Log out करना चाहती हैं?")) {
        settingsOverlay.style.display = "none";
        logoutUser();
    }
};
// पुराने 'Create image' बटन को नए generateImage से जोड़ें
function triggerImageGen() {
    const topic = prompt("आप किस चीज़ की फ़ोटो या पोस्टर बनाना चाहती हैं?");
    if (topic && topic.trim() !== "") {
        generateImage(topic.trim());
    }
}
// पुरानी चैट हिस्ट्री दिखाने का फ़ंक्शन
function renderHistory() {
    const list = document.getElementById("historyList");
    if (!list) return;
    list.innerHTML = "";
    if (typeof allChats !== "undefined") {
        allChats.forEach(chat => {
            const item = document.createElement("div");
            item.className = "menu-item";
            item.textContent = "💬 " + (chat.title || "नई बातचीत");
            item.onclick = () => {
                if (typeof loadChat === "function") loadChat(chat.id);
                if (typeof closeSidebar === "function") closeSidebar();
            };
            list.appendChild(item);
        });
    }
}

// चमकता चौकोर बॉक्स + जनरेट हो रहा है + पोस्टर व डाउनलोड बटन
async function generateImage(topic) {
    if (!topic) return;
    if (typeof canUseMedia === "function" && !canUseMedia()) return;

    addMessage("फ़ोटो बनाएँ: " + topic, true, getTimeNow());
    const loadingMsg = addMessage("", false, getTimeNow());

    // सीधे चमकता हुआ चौकोर बॉक्स और गोल स्पिनर दिखाएं
    const loaderBox = document.createElement("div");
    loaderBox.className = "img-gen-box";
    loaderBox.innerHTML = '<div class="img-spinner"></div><div class="img-gen-text">जनरेट हो रहा है...</div>';
    loadingMsg.appendChild(loaderBox);
    chatBox.scrollTop = chatBox.scrollHeight;

    let width = 768, height = 768;
    const lowerTopic = topic.toLowerCase();
    if (lowerTopic.includes("thumbnail") || lowerTopic.includes("थंबनेल") || lowerTopic.includes("banner") || lowerTopic.includes("बैनर")) {
        width = 1024; height = 576;
    } else if (lowerTopic.includes("poster") || lowerTopic.includes("पोस्टर") || lowerTopic.includes("wallpaper") || lowerTopic.includes("वॉलपेपर")) {
        width = 576; height = 1024;
    }

    const host = "aihorde" + ".net";
    const baseUrl = "https://" + host + "/api/v2/generate/async";

    try {
        const startRes = await fetch(baseUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "apikey": "0000000000"
            },
            body: JSON.stringify({
                prompt: topic + ", colorful vibrant professional graphic design, studio lighting, eye-catching modern layout, ultra detailed, 4k resolution, masterpiece",
                params: { width: width, height: height, steps: 12, n: 1 },
                models: ["AlbedoBase XL (SDXL)", "Juggernaut XL", "stable_diffusion_xl"]
            })
        });

        const startData = await startRes.json();
        if (!startData.id) {
            loaderBox.remove();
            loadingMsg.querySelector("span").textContent = "❌ सर्वर व्यस्त है, कृपया दोबारा प्रयास करें।";
            return;
        }

        const checkUrl = "https://" + host + "/api/v2/generate/status/" + startData.id;

        const pollInterval = setInterval(async () => {
            try {
                const statusRes = await fetch(checkUrl);
                const statusData = await statusRes.json();

                if (statusData.wait_time) {
                    const txt = loaderBox.querySelector(".img-gen-text");
                    if (txt) txt.textContent = "जनरेट हो रहा है... (" + statusData.wait_time + "s)";
                }

                if (statusData.done && statusData.generations && statusData.generations.length > 0) {
                    clearInterval(pollInterval);
                    loaderBox.remove();
                    
                    const finalImgUrl = statusData.generations[0].img;
                    loadingMsg.querySelector("span").textContent = "✨ तैयार है:";

                    const img = document.createElement("img");
                    img.src = finalImgUrl;
                    img.style.width = "100%";
                    img.style.borderRadius = "12px";
                    img.style.marginTop = "6px";
                    loadingMsg.appendChild(img);

                    const dlBtn = document.createElement("button");
                    dlBtn.textContent = "⬇️ डाउनलोड करें";
                    dlBtn.style.cssText = "margin-top: 10px; padding: 9px 16px; background: #2563eb; color: #fff; border: none; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;";
                    dlBtn.onclick = async () => {
                        dlBtn.textContent = "⏳ डाउनलोड हो रहा है...";
                        try {
                            const r = await fetch(finalImgUrl);
                            const b = await r.blob();
                            const a = document.createElement("a");
                            a.href = URL.createObjectURL(b);
                            a.download = "Vichaar-Saarthi-" + Date.now() + ".webp";
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                            dlBtn.textContent = "✅ डाउनलोड हो गया!";
                        } catch (e) {
                            window.open(finalImgUrl, "_blank");
                            dlBtn.textContent = "⬇️ डाउनलोड करें";
                        }
                    };
                    loadingMsg.appendChild(dlBtn);
                    chatBox.scrollTop = chatBox.scrollHeight;
                } else if (statusData.faulted) {
                    clearInterval(pollInterval);
                    loaderBox.remove();
                    loadingMsg.querySelector("span").textContent = "❌ त्रुटि हुई, कृपया दोबारा प्रयास करें।";
                }
            } catch (e) {}
        }, 3000);

    } catch (err) {
        loaderBox.remove();
        loadingMsg.querySelector("span").textContent = "❌ नेटवर्क एरर: कृपया इंटरनेट जांचें।";
    }
}
// बिना कुछ डिलीट किए: 1% से 100% गिनती + चमकता चौकोर बॉक्स + तेज़ पोस्टर और डाउनलोड
async function generateImage(topic) {
    if (!topic) return;
    if (typeof canUseMedia === "function" && !canUseMedia()) return;

    addMessage("फ़ोटो बनाएँ: " + topic, true, getTimeNow());
    const loadingMsg = addMessage("", false, getTimeNow());

    // चमकता चौकोर बॉक्स और स्पिनर दिखाएं
    const loaderBox = document.createElement("div");
    loaderBox.className = "img-gen-box";
    loaderBox.innerHTML = '<div class="img-spinner"></div><div class="img-gen-text">जनरेट हो रहा है... 1%</div>';
    loadingMsg.appendChild(loaderBox);
    chatBox.scrollTop = chatBox.scrollHeight;

    // तेज़ रफ़्तार के लिए सही साइज़ (512 से 768 तक ताकि 10-15 सेकंड में बने)
    let width = 512, height = 512;
    const lowerTopic = topic.toLowerCase();
    if (lowerTopic.includes("thumbnail") || lowerTopic.includes("थंबनेल") || lowerTopic.includes("banner") || lowerTopic.includes("बैनर")) {
        width = 768; height = 512;
    } else if (lowerTopic.includes("poster") || lowerTopic.includes("पोस्टर") || lowerTopic.includes("wallpaper") || lowerTopic.includes("वॉलपेपर")) {
        width = 512; height = 768;
    }

    const host = "aihorde" + ".net";
    const baseUrl = "https://" + host + "/api/v2/generate/async";

    try {
        const startRes = await fetch(baseUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "apikey": "0000000000"
            },
            body: JSON.stringify({
                prompt: topic + ", colorful vibrant professional graphic design, studio lighting, eye-catching modern layout, ultra detailed, 4k resolution, masterpiece",
                params: { width: width, height: height, steps: 12, n: 1 },
                models: ["AlbedoBase XL (SDXL)", "Juggernaut XL", "stable_diffusion_xl"]
            })
        });

        const startData = await startRes.json();
        if (!startData.id) {
            loaderBox.remove();
            loadingMsg.querySelector("span").textContent = "❌ सर्वर व्यस्त है, कृपया दोबारा प्रयास करें।";
            return;
        }

        const checkUrl = "https://" + host + "/api/v2/generate/status/" + startData.id;
        let percent = 1;

        const pollInterval = setInterval(async () => {
            // 1% से 95% तक गिनती बढ़ाएं
            if (percent < 95) {
                percent += Math.floor(Math.random() * 8) + 4;
                if (percent > 95) percent = 95;
                const txt = loaderBox.querySelector(".img-gen-text");
                if (txt) txt.textContent = "जनरेट हो रहा है... " + percent + "%";
            }

            try {
                const statusRes = await fetch(checkUrl);
                const statusData = await statusRes.json();

                if (statusData.done && statusData.generations && statusData.generations.length > 0) {
                    clearInterval(pollInterval);
                    const txt = loaderBox.querySelector(".img-gen-text");
                    if (txt) txt.textContent = "100%";

                    setTimeout(() => {
                        loaderBox.remove();
                        const finalImgUrl = statusData.generations[0].img;
                        loadingMsg.querySelector("span").textContent = "✨ तैयार है:";

                        const img = document.createElement("img");
                        img.src = finalImgUrl;
                        img.style.width = "100%";
                        img.style.borderRadius = "12px";
                        img.style.marginTop = "6px";
                        loadingMsg.appendChild(img);

                        const dlBtn = document.createElement("button");
                        dlBtn.textContent = "⬇️ डाउनलोड करें";
                        dlBtn.style.cssText = "margin-top: 10px; padding: 9px 16px; background: #2563eb; color: #fff; border: none; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;";
                        dlBtn.onclick = async () => {
                            dlBtn.textContent = "⏳ डाउनलोड हो रहा है...";
                            try {
                                const r = await fetch(finalImgUrl);
                                const b = await r.blob();
                                const a = document.createElement("a");
                                a.href = URL.createObjectURL(b);
                                a.download = "Vichaar-Saarthi-" + Date.now() + ".webp";
                                document.body.appendChild(a);
                                a.click();
                                document.body.removeChild(a);
                                dlBtn.textContent = "✅ डाउनलोड हो गया!";
                            } catch (e) {
                                window.open(finalImgUrl, "_blank");
                                dlBtn.textContent = "⬇️ डाउनलोड करें";
                            }
                        };
                        loadingMsg.appendChild(dlBtn);
                        chatBox.scrollTop = chatBox.scrollHeight;
                    }, 400);
                } else if (statusData.faulted) {
                    clearInterval(pollInterval);
                    loaderBox.remove();
                    loadingMsg.querySelector("span").textContent = "❌ त्रुटि हुई, कृपया दोबारा प्रयास करें।";
                }
            } catch (e) {}
        }, 1500);

    } catch (err) {
        loaderBox.remove();
        loadingMsg.querySelector("span").textContent = "❌ नेटवर्क एरर: कृपया इंटरनेट जांचें।";
    }
}
// सुपर-फ़ास्ट इमेज जनरेशन (3 से 6 सेकंड में फोटो तैयार + 1% से 100% गिनती)
async function generateImage(topic) {
    if (!topic) return;
    if (typeof canUseMedia === "function" && !canUseMedia()) return;

    addMessage("फ़ोटो बनाएँ: " + topic, true, getTimeNow());
    const loadingMsg = addMessage("", false, getTimeNow());

    const loaderBox = document.createElement("div");
    loaderBox.className = "img-gen-box";
    loaderBox.innerHTML = '<div class="img-spinner"></div><div class="img-gen-text">जनरेट हो रहा है... 1%</div>';
    loadingMsg.appendChild(loaderBox);
    chatBox.scrollTop = chatBox.scrollHeight;

    // 512px साइज़ सबसे तेज़ रेंडर होता है
    let width = 512, height = 512;
    const lowerTopic = topic.toLowerCase();
    if (lowerTopic.includes("thumbnail") || lowerTopic.includes("थंबनेल") || lowerTopic.includes("banner") || lowerTopic.includes("बैनर")) {
        width = 704; height = 448;
    } else if (lowerTopic.includes("poster") || lowerTopic.includes("पोस्टर") || lowerTopic.includes("wallpaper") || lowerTopic.includes("वॉलपेपर")) {
        width = 448; height = 704;
    }

    const host = "aihorde" + ".net";
    const baseUrl = "https://" + host + "/api/v2/generate/async";

    try {
        const startRes = await fetch(baseUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "apikey": "0000000000"
            },
            body: JSON.stringify({
                prompt: topic + ", colorful vibrant professional graphic design, studio lighting, modern layout, sharp focus, masterpiece",
                params: {
                    width: width,
                    height: height,
                    steps: 8,
                    sampler_name: "k_euler_a",
                    n: 1
                },
                models: ["Deliberate", "Epic Diffusion", "stable_diffusion"]
            })
        });

        const startData = await startRes.json();
        if (!startData.id) {
            loaderBox.remove();
            loadingMsg.querySelector("span").textContent = "❌ सर्वर व्यस्त है, कृपया दोबारा प्रयास करें।";
            return;
        }

        const checkUrl = "https://" + host + "/api/v2/generate/status/" + startData.id;
        let percent = 1;

        const pollInterval = setInterval(async () => {
            if (percent < 96) {
                percent += Math.floor(Math.random() * 12) + 8;
                if (percent > 96) percent = 96;
                const txt = loaderBox.querySelector(".img-gen-text");
                if (txt) txt.textContent = "जनरेट हो रहा है... " + percent + "%";
            }

            try {
                const statusRes = await fetch(checkUrl);
                const statusData = await statusRes.json();

                if (statusData.done && statusData.generations && statusData.generations.length > 0) {
                    clearInterval(pollInterval);
                    const txt = loaderBox.querySelector(".img-gen-text");
                    if (txt) txt.textContent = "100%";

                    setTimeout(() => {
                        loaderBox.remove();
                        const finalImgUrl = statusData.generations[0].img;
                        loadingMsg.querySelector("span").textContent = "✨ तैयार है:";

                        const img = document.createElement("img");
                        img.src = finalImgUrl;
                        img.style.width = "100%";
                        img.style.borderRadius = "12px";
                        img.style.marginTop = "6px";
                        loadingMsg.appendChild(img);

                        const dlBtn = document.createElement("button");
                        dlBtn.textContent = "⬇️ डाउनलोड करें";
                        dlBtn.style.cssText = "margin-top: 10px; padding: 9px 16px; background: #2563eb; color: #fff; border: none; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;";
                        dlBtn.onclick = async () => {
                            dlBtn.textContent = "⏳ डाउनलोड हो रहा है...";
                            try {
                                const r = await fetch(finalImgUrl);
                                const b = await r.blob();
                                const a = document.createElement("a");
                                a.href = URL.createObjectURL(b);
                                a.download = "Vichaar-Saarthi-" + Date.now() + ".webp";
                                document.body.appendChild(a);
                                a.click();
                                document.body.removeChild(a);
                                dlBtn.textContent = "✅ डाउनलोड हो गया!";
                            } catch (e) {
                                window.open(finalImgUrl, "_blank");
                                dlBtn.textContent = "⬇️ डाउनलोड करें";
                            }
                        };
                        loadingMsg.appendChild(dlBtn);
                        chatBox.scrollTop = chatBox.scrollHeight;
                    }, 300);
                } else if (statusData.faulted) {
                    clearInterval(pollInterval);
                    loaderBox.remove();
                    loadingMsg.querySelector("span").textContent = "❌ त्रुटि हुई, कृपया दोबारा प्रयास करें।";
                }
            } catch (e) {}
        }, 1200);

    } catch (err) {
        loaderBox.remove();
        loadingMsg.querySelector("span").textContent = "❌ नेटवर्क एरर: कृपया इंटरनेट जांचें।";
    }
}


