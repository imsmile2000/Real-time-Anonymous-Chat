const express = require('express');
const { WebSocketServer } = require('ws');
const http = require('http');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// ─── 닉네임 생성 ───────────────────────────────────────────────
const adjectives = [
  '귀여운', '용감한', '신비로운', '활발한', '조용한',
  '빠른', '멋진', '영리한', '재미있는', '상냥한',
  '엉뚱한', '느긋한', '유쾌한', '진지한', '독특한',
];
const animals = [
  '고양이', '강아지', '판다', '여우', '토끼',
  '곰', '호랑이', '사자', '늑대', '독수리',
  '펭귄', '코알라', '기린', '돌고래', '다람쥐',
];

function generateNickname(existingNames) {
  let name;
  let tries = 0;
  do {
    const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
    const animal = animals[Math.floor(Math.random() * animals.length)];
    name = `${adj} ${animal}`;
    tries++;
  } while (existingNames.has(name) && tries < 50);
  return name;
}

// ─── 색상 팔레트 ──────────────────────────────────────────────
const colors = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
  '#DDA0DD', '#98D8C8', '#F0A500', '#BB8FCE',
  '#85C1E9', '#F1948A', '#82E0AA', '#F8C471',
];

// ─── 상태 ─────────────────────────────────────────────────────
let clients = new Map();     // ws → { nickname, color, userId }
let messages = [];           // 최근 200개 보관
let colorIndex = 0;
let msgIdCounter = 0;

// ─── WebSocket 핸들러 ─────────────────────────────────────────
wss.on('connection', (ws) => {
  const existingNames = new Set([...clients.values()].map(c => c.nickname));
  const nickname = generateNickname(existingNames);
  const color = colors[colorIndex % colors.length];
  colorIndex++;
  const userId = `user_${Date.now()}_${Math.random().toString(36).slice(2)}`;

  clients.set(ws, { nickname, color, userId });

  // 신규 접속자에게: 본인 정보 + 최근 메시지 전송
  safeSend(ws, {
    type: 'welcome',
    nickname,
    color,
    userId,
    messages: messages.slice(-80),
    onlineCount: clients.size,
  });

  // 다른 사람들에게: 입장 알림
  broadcast({
    type: 'system',
    id: `sys_${++msgIdCounter}`,
    message: `${nickname}님이 입장하셨습니다.`,
    timestamp: Date.now(),
  }, ws);

  broadcastUserCount();

  // ─── 메시지 수신 ─────────────────────────────────────────
  ws.on('message', (raw) => {
    try {
      const data = JSON.parse(raw);
      const user = clients.get(ws);
      if (!user) return;

      if (data.type === 'chat') {
        const text = (data.message || '').trim();
        if (!text || text.length > 2000) return;

        const msg = {
          type: 'chat',
          id: `msg_${++msgIdCounter}`,
          userId: user.userId,
          nickname: user.nickname,
          color: user.color,
          message: text,
          timestamp: Date.now(),
          reactions: {},
        };

        messages.push(msg);
        if (messages.length > 200) messages.shift();
        broadcast(msg);

      } else if (data.type === 'reaction') {
        const targetMsg = messages.find(m => m.id === data.messageId);
        if (!targetMsg) return;

        const emoji = data.emoji;
        if (!targetMsg.reactions[emoji]) targetMsg.reactions[emoji] = [];

        const idx = targetMsg.reactions[emoji].indexOf(user.userId);
        if (idx === -1) {
          targetMsg.reactions[emoji].push(user.userId);
        } else {
          targetMsg.reactions[emoji].splice(idx, 1);
          if (targetMsg.reactions[emoji].length === 0) {
            delete targetMsg.reactions[emoji];
          }
        }

        broadcast({
          type: 'reaction_update',
          messageId: data.messageId,
          reactions: targetMsg.reactions,
        });
      }
    } catch (e) {
      // 파싱 오류 무시
    }
  });

  // ─── 연결 종료 ────────────────────────────────────────────
  ws.on('close', () => {
    const user = clients.get(ws);
    if (user) {
      clients.delete(ws);
      broadcast({
        type: 'system',
        id: `sys_${++msgIdCounter}`,
        message: `${user.nickname}님이 퇴장하셨습니다.`,
        timestamp: Date.now(),
      });
      broadcastUserCount();
    }
  });

  ws.on('error', () => {
    clients.delete(ws);
    broadcastUserCount();
  });
});

// ─── 유틸 ──────────────────────────────────────────────────────
function safeSend(ws, data) {
  if (ws.readyState === 1) {
    ws.send(JSON.stringify(data));
  }
}

function broadcast(data, exclude = null) {
  const msg = JSON.stringify(data);
  clients.forEach((_, ws) => {
    if (ws !== exclude && ws.readyState === 1) {
      ws.send(msg);
    }
  });
}

function broadcastUserCount() {
  const count = clients.size;
  const msg = JSON.stringify({ type: 'user_count', count });
  clients.forEach((_, ws) => {
    if (ws.readyState === 1) ws.send(msg);
  });
}

// ─── 서버 시작 ─────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`\n✅  익명 채팅방 서버 실행 중`);
  console.log(`   http://localhost:${PORT}\n`);
});
