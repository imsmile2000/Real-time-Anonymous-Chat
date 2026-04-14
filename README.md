# 익명 채팅방

ChatGPT 스타일 UI의 실시간 익명 채팅 서비스입니다.

## 실행 방법

### 1단계: 의존성 설치

```bash
cd anonymous-chat
npm install
```

### 2단계: 서버 시작

```bash
npm start
```

### 3단계: 브라우저 접속

```
http://localhost:3001
```

여러 탭/브라우저를 열어서 동시에 접속하면 실시간 채팅이 됩니다.

---

## 기능

- **익명 닉네임 자동 생성** — 접속 시 "귀여운 고양이" 형태로 자동 부여
- **실시간 멀티유저 채팅** — WebSocket 기반 실시간 메시지 송수신
- **이모지 반응** — 메시지에 마우스 올리면 👍 ❤️ 😂 😮 😢 👏 반응 가능
- **입장/퇴장 알림** — 시스템 메시지로 표시
- **온라인 인원 표시** — 실시간 접속자 수 표시
- **자동 재연결** — 연결 끊기면 3초 후 자동 재시도

## 파일 구조

```
anonymous-chat/
├── server.js          # Node.js + WebSocket 서버
├── package.json
└── public/
    └── index.html     # React 프론트엔드 (CDN 방식)
```

## 외부 배포 (선택)

Railway, Render, Fly.io 등에 배포하면 인터넷을 통해 다른 사람과 채팅할 수 있습니다.
