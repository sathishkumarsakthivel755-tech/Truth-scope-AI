import os
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from google import genai

app = Flask(__name__, static_folder='.')
CORS(app)

# API Key பாதுகாப்பாக Render சர்வரின் Environment Variable-லிருந்து எடுக்கப்படும்
api_key = os.environ.get("GEMINI_API_KEY")
client = genai.Client(api_key=api_key) if api_key else None

def get_working_model():
    for m in client.models.list():
        if "gemini" in m.name and "flash" in m.name and "2.5" not in m.name:
            return m.name.replace("models/", "")
    return "gemini-3.8-flash"

# வெப்சைட்டின் முகப்புப் பக்கத்தைத் திறக்கும்
@app.route('/')
def serve_home():
    return send_from_directory('.', 'index.html')

# CSS மற்றும் JS கோப்புகளை மட்டும் அனுமதிக்கும்
@app.route('/<path:filename>')
def serve_static(filename):
    if filename in ['style.css', 'scrip.js']:
        return send_from_directory('.', filename)
    return "Not Found", 404

@app.route('/ask', methods=['POST'])
def ask_ai():
    if not client:
        return jsonify({'answer': 'API Key அமைக்கப்படவில்லை. Render-ல் GEMINI_API_KEY சேர்க்கவும்.'})

    data = request.get_json()
    user_question = data.get('question', '')

    if not user_question:
        return jsonify({'answer': 'தயவுசெய்து ஒரு கேள்வியை உள்ளிடவும்.'})

    try:
        active_model = get_working_model()
        response = client.models.generate_content(
            model=active_model,
            contents=f"Answer clearly in the language asked (Tamil or English): {user_question}"
        )
        return jsonify({'answer': response.text})
    except Exception as e:
        return jsonify({'answer': f'பிழை ஏற்பட்டுள்ளது: {str(e)}'})

if __name__ == '__main__':
    port = int(os.environ.get("PORT", 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
    