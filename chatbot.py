import os
from dotenv import load_dotenv
from google import genai

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

print("Mera Chatbot start ho gaya! Band karne ke liye 'bye' likhna")

while True:
    sawal = input("Tum: ")
    
    if sawal.lower() == "bye":
        print("Chatbot: Bye Chandni, phir milte hain!")
        break
    
    response = client.models.generate_content(
        model="gemini-3.8-flash",
        contents=sawal
    )
    print("Chatbot:", response.text)
    print("---")