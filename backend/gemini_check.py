import json
import google.generativeai as genai

API_KEY = 'AIzaSyDUUOAN1FeNY7X7TSPXjvh2RtHBZ62r4cU'

def main():
    try:
        genai.configure(api_key=API_KEY)
        model = genai.GenerativeModel('gemini-1.5-flash')
        resp = model.generate_content(
            'Return JSON only: { ok: true, service: gemini, ts: now}',
            generation_config={
                'response_mime_type': 'application/json',
                'temperature': 0
            }
        )
        print('OK')
        print(resp.text)
    except Exception as e:
        print('ERROR')
        print(str(e))

if __name__ == '__main__':
    main()
