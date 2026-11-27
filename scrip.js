const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");
const askAIButton = document.getElementById("askAIButton");
const aiAnswer = document.getElementById("aiAnswer");
const searchMessage = document.getElementById("searchMessage");
const categoryButtons = document.querySelectorAll(".categories button");
const searchBox = document.querySelector(".search-box");

let currentCategory = "AI Search";
let chatHistory = [];

// பழைய சாட் ஹிஸ்டரியை பிரவுசரிலிருந்து எடுத்தல்
function loadChatHistory() {
    try {
        const saved = localStorage.getItem("truthScopeChatHistory");
        if (saved) {
            chatHistory = JSON.parse(saved);
        }
    } catch (e) {
        chatHistory = [];
    }
}

// சாட் ஹிஸ்டரியை சேமித்தல்
function saveChatHistory() {
    try {
        localStorage.setItem("truthScopeChatHistory", JSON.stringify(chatHistory));
    } catch (e) {
        // file:// முறையில் சேமிப்பு அனுமதி இல்லாவிட்டால் தவிர்க்கும்
    }
}

// 🗑️ Clear Chat பட்டனை Ask AI பட்டனுக்குப் பக்கத்தில் உருவாக்குதல்
function setupClearChatButton() {
    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.id = "clearChatBtn";
    clearBtn.textContent = "🗑️ Clear Chat";
    clearBtn.style.marginLeft = "10px";
    clearBtn.style.padding = "10px 18px";
    clearBtn.style.border = "1px solid #ff4d4d";
    clearBtn.style.borderRadius = "25px";
    clearBtn.style.background = "transparent";
    clearBtn.style.color = "#ff6b6b";
    clearBtn.style.fontWeight = "bold";
    clearBtn.style.cursor = "pointer";

    clearBtn.addEventListener("click", () => {
        chatHistory = [];
        saveChatHistory();
        renderChatHistory();
        searchMessage.textContent = "🗑️ பழைய உரையாடல்கள் அழிக்கப்பட்டன.";
    });

    askAIButton.parentNode.insertBefore(clearBtn, askAIButton.nextSibling);
}

// 🎤 Voice Search பட்டனை Search Box-க்குள் தானாக உருவாக்குதல்
function setupVoiceSearch() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    const micBtn = document.createElement("button");
    micBtn.type = "button";
    micBtn.id = "voiceSearchBtn";
    micBtn.textContent = "🎤";
    micBtn.title = "பேசித் தேடவும் (Voice Search)";
    micBtn.style.padding = "10px 14px";
    micBtn.style.border = "none";
    micBtn.style.borderRadius = "8px";
    micBtn.style.background = "#1e293b";
    micBtn.style.color = "#00d2ff";
    micBtn.style.fontSize = "18px";
    micBtn.style.cursor = "pointer";

    searchBox.insertBefore(micBtn, searchButton);

    if (!SpeechRecognition) {
        micBtn.addEventListener("click", () => {
            searchMessage.textContent = "உங்கள் பிரவுசர் Voice Search-ஐ ஆதரிக்கவில்லை. Google Chrome பயன்படுத்தவும்.";
        });
        return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "ta-IN";
    recognition.interimResults = false;

    micBtn.addEventListener("click", () => {
        try {
            recognition.start();
            micBtn.textContent = "🔴";
            searchMessage.textContent = "🎤 கேட்கிறது... இப்போது பேசுங்கள் (Listening...)";
        } catch (err) {
            recognition.stop();
        }
    });

    recognition.onresult = (event) => {
        const spokenText = event.results[0][0].transcript;
        searchInput.value = spokenText;
        micBtn.textContent = "🎤";
        searchMessage.textContent = `🗣️ நீங்கள் கேட்டது: "${spokenText}"`;
        handleMainSearch();
    };

    recognition.onerror = () => {
        micBtn.textContent = "🎤";
        searchMessage.textContent = "குரல் தெளிவாகக் கேட்கவில்லை அல்லது மைக் அனுமதி மறுக்கப்பட்டது. மீண்டும் முயற்சிக்கவும்.";
    };

    recognition.onend = () => {
        micBtn.textContent = "🎤";
    };
}

// AI பதிலில் உள்ள ** மற்றும் * குறியீடுகளை அழகான Bold & Bullet Points ஆக மாற்றும்
function formatAIAnswer(text) {
    let safeText = text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    safeText = safeText.replace(/^###\s+(.*)$/gm, "<h4 style='margin:10px 0 4px; color:#00d2ff;'>$1</h4>");
    safeText = safeText.replace(/^##\s+(.*)$/gm, "<h3 style='margin:12px 0 6px; color:#00d2ff;'>$1</h3>");
    safeText = safeText.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    safeText = safeText.replace(/^\s*[\*\-]\s+/gm, "• ");
    safeText = safeText.replace(/\n/g, "<br>");

    return safeText;
}

// ஒரு தனி மெசேஜ் பாக்ஸை (User அல்லது AI) உருவாக்கும்
function createMessageBubble(role, text, isTemp = false) {
    const bubble = document.createElement("div");
    bubble.style.maxWidth = "85%";
    bubble.style.padding = "12px 16px";
    bubble.style.borderRadius = "14px";
    bubble.style.lineHeight = "1.6";
    bubble.style.wordWrap = "break-word";

    if (role === "user") {
        bubble.style.alignSelf = "flex-end";
        bubble.style.background = "rgba(0, 210, 255, 0.2)";
        bubble.style.border = "1px solid #00d2ff";
        bubble.style.color = "#ffffff";
        bubble.style.textAlign = "left";
        bubble.innerHTML = `<div style="font-size:12px; color:#00d2ff; margin-bottom:4px;">நீங்கள் (You)</div>`;
        const qText = document.createElement("div");
        qText.textContent = text;
        bubble.appendChild(qText);
    } else {
        bubble.style.alignSelf = "flex-start";
        bubble.style.background = "rgba(255, 255, 255, 0.08)";
        bubble.style.border = "1px solid rgba(255, 255, 255, 0.15)";
        bubble.style.color = "#f1f5f9";
        bubble.style.textAlign = "left";

        const label = document.createElement("div");
        label.style.fontSize = "12px";
        label.style.color = "#38bdf8";
        label.style.marginBottom = "6px";
        label.textContent = "🤖 TRUTH SCOPE AI";
        bubble.appendChild(label);

        const contentDiv = document.createElement("div");
        contentDiv.innerHTML = isTemp ? text : formatAIAnswer(text);
        bubble.appendChild(contentDiv);

        if (!isTemp) {
            const copyBtn = document.createElement("button");
            copyBtn.textContent = "📋 Copy";
            copyBtn.style.marginTop = "10px";
            copyBtn.style.padding = "5px 12px";
            copyBtn.style.border = "none";
            copyBtn.style.borderRadius = "6px";
            copyBtn.style.background = "#00d2ff";
            copyBtn.style.color = "#0a192f";
            copyBtn.style.fontSize = "12px";
            copyBtn.style.fontWeight = "bold";
            copyBtn.style.cursor = "pointer";

            copyBtn.addEventListener("click", () => {
                const markCopied = () => {
                    copyBtn.textContent = "✅ Copied!";
                    setTimeout(() => {
                        copyBtn.textContent = "📋 Copy";
                    }, 2000);
                };

                if (navigator.clipboard && window.isSecureContext) {
                    navigator.clipboard.writeText(text).then(markCopied);
                } else {
                    const tempArea = document.createElement("textarea");
                    tempArea.value = text;
                    document.body.appendChild(tempArea);
                    tempArea.select();
                    document.execCommand("copy");
                    document.body.removeChild(tempArea);
                    markCopied();
                }
            });

            bubble.appendChild(copyBtn);
        }
    }

    return bubble;
}

// முழு சாட் ஹிஸ்டரியையும் திரையில் காட்டும்
function renderChatHistory() {
    aiAnswer.innerHTML = "";

    if (chatHistory.length === 0) {
        aiAnswer.style.display = "block";
        aiAnswer.style.textAlign = "center";
        aiAnswer.textContent = "Your AI answers will appear here.";
        return;
    }

    aiAnswer.style.display = "flex";
    aiAnswer.style.flexDirection = "column";
    aiAnswer.style.gap = "12px";
    aiAnswer.style.maxHeight = "450px";
    aiAnswer.style.overflowY = "auto";
    aiAnswer.style.padding = "12px";

    chatHistory.forEach((item) => {
        aiAnswer.appendChild(createMessageBubble(item.role, item.text));
    });

    // புதிய பதிலுக்குத் தானாக கீழே ஸ்க்ரோல் ஆகும்
    aiAnswer.scrollTop = aiAnswer.scrollHeight;
}

async function getAIAnswer() {
    const question = searchInput.value.trim();

    if (!question) {
        searchMessage.textContent = "தயவுசெய்து மேலே உள்ள பெட்டியில் ஒரு கேள்வியை டைப் செய்யவும்.";
        return;
    }

    // பயனரின் கேள்வியை உடனே சாட்டில் சேர்த்தல்
    chatHistory.push({ role: "user", text: question });
    saveChatHistory();
    renderChatHistory();

    // "Thinking..." தற்காலிகப் பெட்டியைக் காட்டுதல்
    const thinkingBubble = createMessageBubble("ai", "AI சிந்திக்கிறது... காத்திருக்கவும் (Thinking...) ⏳", true);
    aiAnswer.appendChild(thinkingBubble);
    aiAnswer.scrollTop = aiAnswer.scrollHeight;

    try const apiUrl = window.location.protocol === "file:" ? "http://127.0.0.1:5000/ask" : "/ask";
const response = await fetch(apiUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ question: question })
        });

        const data = await response.json();
        chatHistory.push({ role: "ai", text: data.answer });
        saveChatHistory();
        renderChatHistory();
    } catch (error) {
        thinkingBubble.remove();
        const errorBubble = createMessageBubble(
            "ai",
            "சர்வர் இணைக்கப்படவில்லை! VS Code Terminal-ல் 'py app.py' ஓடுகிறதா எனப் பார்க்கவும்.",
            true
        );
        aiAnswer.appendChild(errorBubble);
        aiAnswer.scrollTop = aiAnswer.scrollHeight;
    }
}

function runCategorySearch(category, query) {
    const encodedQuery = encodeURIComponent(query);

    if (category.includes("Web")) {
        window.open(`https://www.google.com/search?q=${encodedQuery}`, "_blank");
        searchMessage.textContent = `🌐 "${query}" என்பதற்கான Web தேடல் புதிய பக்கத்தில் திறக்கப்பட்டது.`;
    } else if (category.includes("News")) {
        window.open(`https://news.google.com/search?q=${encodedQuery}`, "_blank");
        searchMessage.textContent = `📰 "${query}" என்பதற்கான செய்திகள் புதிய பக்கத்தில் திறக்கப்பட்டது.`;
    } else if (category.includes("Images")) {
        window.open(`https://www.google.com/search?tbm=isch&q=${encodedQuery}`, "_blank");
        searchMessage.textContent = `🖼️ "${query}" என்பதற்கான படங்கள் புதிய பக்கத்தில் திறக்கப்பட்டது.`;
    } else if (category.includes("Videos")) {
        window.open(`https://www.youtube.com/results?search_query=${encodedQuery}`, "_blank");
        searchMessage.textContent = `🎬 "${query}" என்பதற்கான வீடியோக்கள் YouTube-ல் திறக்கப்பட்டது.`;
    } else {
        searchMessage.textContent = "🤖 AI Search மூலம் பதில் தேடப்படுகிறது...";
        getAIAnswer();
    }
}

function handleMainSearch() {
    const query = searchInput.value.trim();
    if (!query) {
        searchMessage.textContent = "தயவுசெய்து தேட வேண்டியதை மேலே டைப் செய்யவும்.";
        return;
    }
    runCategorySearch(currentCategory, query);
}

categoryButtons.forEach((button) => {
    button.addEventListener("click", () => {
        currentCategory = button.textContent.trim();

        categoryButtons.forEach((btn) => (btn.style.outline = "none"));
        button.style.outline = "2px solid #00d2ff";

        const query = searchInput.value.trim();
        if (query) {
            runCategorySearch(currentCategory, query);
        } else {
            searchMessage.textContent = `${currentCategory} தேர்ந்தெடுக்கப்பட்டது. மேலே டைப் செய்து Search அழுத்தவும்.`;
        }
    });
});

askAIButton.addEventListener("click", () => {
    searchMessage.textContent = "";
    getAIAnswer();
});

searchButton.addEventListener("click", handleMainSearch);

searchInput.addEventListener("keypress", function(event) {
    if (event.key === "Enter") {
        handleMainSearch();
    }
});

// பக்கத்தைத் திறந்தவுடன் அனைத்தையும் செயல்படுத்துதல்
setupVoiceSearch();
setupClearChatButton();
loadChatHistory();
renderChatHistory();
