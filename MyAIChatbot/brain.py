import os
from pypdf import PdfReader
import chromadb
from langchain_text_splitters import RecursiveCharacterTextSplitter
from google import genai

client = genai.Client(
    api_key=os.environ.get("GEMINI_API_KEY")
)

db_client = chromadb.PersistentClient(path="./chroma_db")
collection = db_client.get_or_create_collection(name="pdf_documents")

def process_pdfs():
    folder = "docs"
    existing_ids = set(collection.get()['ids'])
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=2000,
        chunk_overlap=300
    )

    if not os.path.exists(folder):
        print("📂 Folder 'docs' nuk ekziston.")
        return

    for file in os.listdir(folder):
        if not file.lower().endswith(".pdf") or file.startswith("._"):
            continue

        if f"{file}_0" in existing_ids:
            continue

        print(f"📦 Duke procesuar: {file}")
        path = os.path.join(folder, file)

        try:
            reader = PdfReader(path)
            full_text = ""

            for page in reader.pages:
                text = page.extract_text()
                if text:
                    full_text += text + "\n"

            if not full_text.strip():
                continue

            chunks = splitter.split_text(full_text)
            final_chunks = [
                f"BURIMI: {file}\n\nPËRMBAJTJA:\n{c}"
                for c in chunks
            ]

            batch_size = 20
            for i in range(0, len(final_chunks), batch_size):
                batch = final_chunks[i:i + batch_size]
                ids = [f"{file}_{j}" for j in range(i, i + len(batch))]
                collection.add(documents=batch, ids=ids)

            print(f"✅ U shtua: {file}")

        except Exception as e:
            print(f"❌ Gabim me {file}: {e}")

def ask_gemini(question, history):
    results = collection.query(
        query_texts=[question],
        n_results=25
    )

    context = "\n\n---\n\n".join(results["documents"][0])

    system_instruction = (
        "Ti je Nexus AI, një asistent juridik i specializuar ekskluzivisht "
        "në Kodin Penal të Republikës së Shqipërisë.\n\n"
        "RREGULLA TË DETYRUESHME:\n"
        "1. Shpjego gjithmonë me saktësi juridike.\n"
        "2. Cito numrin dhe titullin e NENIT përkatës.\n"
        "3. Përmend rrethana rënduese ose lehtësuese nëse ekzistojnë.\n"
        "4. Saktëso që informacioni është vetëm informativ dhe "
        "nuk zëvendëson avokatin.\n"
        "5. Përdor **bold** për termat kyç.\n"
        "6. Përgjigju vetëm në gjuhën shqipe."
    )

    full_prompt = f"""
{system_instruction}

KONTEKST NGA DOKUMENTET:
{context}

PYETJA:
{question}
"""

    try:
        for chunk in client.models.generate_content_stream(
            model="gemini-2.0-flash",
            contents=full_prompt
        ):
            if chunk.text:
                yield chunk.text

    except Exception as e:
        yield f"\n❌ Ndodhi një gabim: {str(e)}"
