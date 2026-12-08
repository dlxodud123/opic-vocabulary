# OPIc Vocabulary

엑셀 원본의 600개 단어를 사용하는 정적 단어 암기 웹앱입니다.

## 로컬 실행

정적 서버로 프로젝트 루트를 열어 `index.html`에 접속합니다. 예: `npx serve .`

## 데이터 변환

원본 엑셀을 변경하지 않고 아래 스크립트로 `data/words.json`을 생성합니다.

```powershell
.\tools\convert-xlsx.ps1 -Source '원본.xlsx' -Output '.\data\words.json'
```

## 배포

GitHub Pages 배포에서는 저장소의 루트를 게시 대상으로 설정하면 됩니다.
