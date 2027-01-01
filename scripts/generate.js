const fs = require('fs');

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY가 없습니다.');

  const books = JSON.parse(fs.readFileSync('books.json', 'utf8'));
  const existing = books.map(b => `${b.author} - ${b.title}`).join(', ');

  const kstDate = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const prompt = `전 세계 고전·현대 문학 작품 1권을 선정해 한국어로 요약해 줘.
이미 다룬 작품(${existing})은 절대 제외해 줘.
반드시 아래 JSON 형식으로만 응답해 줘:
{
  "date": "${kstDate}",
  "author": "작가명",
  "title": "작품명",
  "authorBio": "작가 소개 (2~3문장)",
  "historicalContext": "소설과 연관된 당시 시대상 (2~3문장)",
  "summary": "전체 줄거리 요약 (4~6문장)",
  "characters": [
    { "id": "c1", "name": "인물명", "role": "역할", "desc": "한 줄 설명" }
  ],
  "relations": [
    { "from": "c1", "to": "c2", "label": "관계명" }
  ],
  "similarWorks": ["작가 『작품명』 — 비슷한 이유"],
  "techniques": ["기법명: 설명"],
  "quotes": [
    { "text": "작품 속 대표 명언", "note": "등장 맥락 및 의미" }
  ]
}
characters는 4~6명, relations는 4~6개, similarWorks는 2~3개, techniques는 2~3개, quotes는 2개로 작성해 줘.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' }
      })
    }
  );

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini 응답 오류: ' + JSON.stringify(data));

  const newBook = JSON.parse(text);
  books.unshift(newBook);
  fs.writeFileSync('books.json', JSON.stringify(books, null, 2), 'utf8');
  console.log('추가 완료:', newBook.title);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
