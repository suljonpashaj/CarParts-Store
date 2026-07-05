from flask import Flask, render_template, request, Response, stream_with_context
from brain import process_pdfs, ask_gemini

app = Flask(__name__)

chat_history = []

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/ask', methods=['POST'])
def ask():
    data = request.json
    user_message = data.get("message")

    if not user_message:
        return "No message", 400

    def generate():
        full_response = ""

        for chunk in ask_gemini(user_message, chat_history):
            if chunk:
                full_response += chunk
                yield chunk

        chat_history.append({
            "user": user_message,
            "assistant": full_response
        })

    return Response(
        stream_with_context(generate()),
        mimetype="text/plain"
    )

if __name__ == "__main__":
    process_pdfs()
    print("\n🚀 Nexus AI Streaming Mode është gati...")
    app.run(host="0.0.0.0", port=5001, debug=True, use_reloader=False)
