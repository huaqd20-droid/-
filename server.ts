import express from "express";
import http from "http";
import path from "path";
import { Server as SocketIOServer } from "socket.io";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = 3000;

app.use(express.json({ limit: "15mb" }));

// Health check endpoint for Cloud Run
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Lazy/Safe initialization of Gemini SDK
let aiClient: GoogleGenAI | null = null;
function getAI(): GoogleGenAI {
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY || "",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// In-memory room store for 1v1 rooms
interface RoomParticipant {
  socketId: string;
  role: "host" | "viewer";
  nickname: string;
  avatar: string;
  joinedAt: number;
}

interface RoomData {
  roomId: string;
  createdAt: number;
  hostId?: string;
  participants: Record<string, RoomParticipant>;
  activeStreamMeta: {
    screenShare: boolean;
    camera: boolean;
    mic: boolean;
    audioShare: boolean;
  };
  messages: Array<{
    id: string;
    sender: string;
    text: string;
    time: string;
    type: "chat" | "topic" | "emotion" | "system";
  }>;
}

const rooms = new Map<string, RoomData>();

// Socket.IO Setup
const io = new SocketIOServer(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
  pingTimeout: 30000,
  pingInterval: 15000,
});

io.on("connection", (socket) => {
  let currentRoomId: string | null = null;
  let userNickname = "神秘恋人";

  socket.on("join-room", ({ roomId, role, nickname, avatar }) => {
    currentRoomId = roomId;
    userNickname = nickname || (role === "host" ? "房主宝贝" : "甜心观众");

    let room = rooms.get(roomId);
    if (!room) {
      room = {
        roomId,
        createdAt: Date.now(),
        participants: {},
        activeStreamMeta: {
          screenShare: false,
          camera: true,
          mic: true,
          audioShare: false,
        },
        messages: [],
      };
      rooms.set(roomId, room);
    }

    // Limit to 1v1 (2 participants)
    const existingParticipants = Object.keys(room.participants);
    if (existingParticipants.length >= 2 && !room.participants[socket.id]) {
      socket.emit("room-full", { message: "该陪伴房间已满员 (1v1 私密房间)" });
      return;
    }

    // If host joins, register as host
    if (role === "host") {
      room.hostId = socket.id;
    }

    room.participants[socket.id] = {
      socketId: socket.id,
      role: role || (existingParticipants.length === 0 ? "host" : "viewer"),
      nickname: userNickname,
      avatar: avatar || "🐱",
      joinedAt: Date.now(),
    };

    socket.join(roomId);

    // Notify caller of current room state
    const otherParticipant = Object.values(room.participants).find(
      (p) => p.socketId !== socket.id
    );

    socket.emit("joined-room-success", {
      roomId,
      role: room.participants[socket.id].role,
      participants: room.participants,
      otherParticipant: otherParticipant || null,
      streamMeta: room.activeStreamMeta,
    });

    // Notify other participant
    socket.to(roomId).emit("peer-joined", {
      participant: room.participants[socket.id],
      isInitiator: room.participants[socket.id].role === "host",
    });

    // Broadcast system message
    const joinMsg = {
      id: "sys-" + Date.now() + "-" + Math.random().toString(36).substring(2, 7),
      sender: "系统",
      text: `${userNickname} 进入了温馨陪伴空间 💕`,
      time: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
      type: "system" as const,
    };
    room.messages.push(joinMsg);
    io.to(roomId).emit("new-message", joinMsg);
  });

  // WebRTC Signaling: Offer
  socket.on("offer", ({ roomId, offer }) => {
    socket.to(roomId).emit("offer", { offer, from: socket.id });
  });

  // WebRTC Signaling: Answer
  socket.on("answer", ({ roomId, answer }) => {
    socket.to(roomId).emit("answer", { answer, from: socket.id });
  });

  // WebRTC Signaling: ICE Candidate
  socket.on("ice-candidate", ({ roomId, candidate }) => {
    socket.to(roomId).emit("ice-candidate", { candidate, from: socket.id });
  });

  // Stream Metadata Sync (e.g. screen sharing toggled, camera muted)
  socket.on("stream-meta-update", ({ roomId, meta }) => {
    const room = rooms.get(roomId);
    if (room) {
      room.activeStreamMeta = { ...room.activeStreamMeta, ...meta };
      socket.to(roomId).emit("stream-meta-update", room.activeStreamMeta);
    }
  });

  // Relay track-level metadata (explicitly distinguishing camera vs screen tracks)
  socket.on("stream-tracks-meta", ({ roomId, tracksMeta }) => {
    socket.to(roomId).emit("stream-tracks-meta", { tracksMeta, from: socket.id });
  });

  // Chat message & Sync
  socket.on("send-message", ({ roomId, text, type = "chat" }) => {
    const room = rooms.get(roomId);
    const participant = room?.participants[socket.id];
    const msg = {
      id: "msg-" + Date.now() + "-" + Math.random().toString(36).substring(2, 5),
      sender: participant ? participant.nickname : userNickname,
      text,
      time: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
      type: type as any,
    };
    if (room) {
      room.messages.push(msg);
      if (room.messages.length > 100) room.messages.shift();
    }
    io.to(roomId).emit("new-message", msg);
  });

  // Live subtitles broadcast
  socket.on("broadcast-subtitle", ({ roomId, text, isFinal }) => {
    const room = rooms.get(roomId);
    const participant = room?.participants[socket.id];
    socket.to(roomId).emit("remote-subtitle", {
      sender: participant?.nickname || userNickname,
      text,
      isFinal,
      time: Date.now(),
    });
  });

  // Couple Interactive Synced Actions (Love tap, Topic card, Sync countdown)
  socket.on("couple-action", ({ roomId, action, payload }) => {
    socket.to(roomId).emit("couple-action", {
      action,
      payload,
      senderId: socket.id,
      senderName: userNickname,
    });
  });

  // Disconnect handler
  socket.on("disconnect", () => {
    if (currentRoomId) {
      const room = rooms.get(currentRoomId);
      if (room && room.participants[socket.id]) {
        const leavingUser = room.participants[socket.id];
        delete room.participants[socket.id];

        socket.to(currentRoomId).emit("peer-left", {
          socketId: socket.id,
          nickname: leavingUser.nickname,
        });

        const leaveMsg = {
          id: "sys-" + Date.now() + "-" + Math.random().toString(36).substring(2, 7),
          sender: "系统",
          text: `${leavingUser.nickname} 暂时离开了房间`,
          time: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
          type: "system" as const,
        };
        room.messages.push(leaveMsg);
        socket.to(currentRoomId).emit("new-message", leaveMsg);

        if (Object.keys(room.participants).length === 0) {
          // Keep empty room for 15 minutes before cleanup
          setTimeout(() => {
            if (rooms.get(currentRoomId) && Object.keys(rooms.get(currentRoomId)!.participants).length === 0) {
              rooms.delete(currentRoomId);
            }
          }, 15 * 60 * 1000);
        }
      }
    }
  });
});

// REST API Endpoints

// 1. Create / Query Room
app.post("/api/rooms/create", (req, res) => {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const roomId = `room-${code}`;
  rooms.set(roomId, {
    roomId,
    createdAt: Date.now(),
    participants: {},
    activeStreamMeta: {
      screenShare: false,
      camera: true,
      mic: true,
      audioShare: false,
    },
    messages: [],
  });
  res.json({ success: true, roomId, code });
});

app.get("/api/rooms/:roomId", (req, res) => {
  const { roomId } = req.params;
  const room = rooms.get(roomId);
  if (!room) {
    return res.status(404).json({ error: "房间不存在或已过期" });
  }
  res.json({
    roomId: room.roomId,
    createdAt: room.createdAt,
    participantCount: Object.keys(room.participants).length,
    activeStreamMeta: room.activeStreamMeta,
  });
});

// 2. Gemini AI Emotion Analysis (Vision + Sentiment)
app.post("/api/gemini/emotion-analysis", async (req, res) => {
  try {
    const { imageBase64, transcriptSnippet } = req.body;
    const ai = getAI();

    const parts: any[] = [];
    if (imageBase64) {
      // Strip data url prefix if present
      const cleanData = imageBase64.replace(/^data:image\/\w+;base64,/, "");
      parts.push({
        inlineData: {
          mimeType: "image/jpeg",
          data: cleanData,
        },
      });
    }

    const prompt = `你是一位专注于异地情侣情感陪伴的温暖 AI 情感顾问。
请根据用户的摄像头截图和最近的对话片段进行细致、温情的情绪感知分析。

对话片段(如有): "${transcriptSnippet || "（双方正在静静看剧/陪伴）"}"

请严格以 JSON 格式输出以下结构：
{
  "primaryMood": "情绪词 (如: 甜美开心 / 专注沉浸 / 略显疲惫 / 害羞微笑 / 深情凝视 / 困惑好奇)",
  "emoji": "代表性 emoji (如 🥰 / 😊 / 🥺 / 🥱 / 💖 / ✨)",
  "happinessScore": 0-100的数字 (开心度),
  "romanticAtmosphere": "氛围描述 (如: '粉红泡泡爆棚，心有灵犀' / '温馨安宁，岁月静好' / '有点小走神，需要一句甜甜的问候')",
  "coupleTips": "一段简短温柔的情侣陪伴互动建议 (不超过50字，例如：'TA 看起来有些疲倦，不妨给 TA 隔空捏捏肩，或者讲个好笑的梗逗 TA 开心吧~')",
  "expressionDetails": "简述微表情细节 (如: 嘴角微微上扬，眼神专注)"
}
`;
    parts.push({ text: prompt });

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            primaryMood: { type: Type.STRING },
            emoji: { type: Type.STRING },
            happinessScore: { type: Type.NUMBER },
            romanticAtmosphere: { type: Type.STRING },
            coupleTips: { type: Type.STRING },
            expressionDetails: { type: Type.STRING },
          },
          required: ["primaryMood", "emoji", "happinessScore", "romanticAtmosphere", "coupleTips"],
        },
      },
    });

    const result = JSON.parse(response.text || "{}");
    res.json({ success: true, analysis: result });
  } catch (error: any) {
    console.error("Gemini Emotion Analysis Error:", error);
    // Fallback response for graceful offline degradation
    res.json({
      success: true,
      analysis: {
        primaryMood: "温馨甜蜜",
        emoji: "🥰",
        happinessScore: 88,
        romanticAtmosphere: "此刻的心跳和屏幕同步，安静而幸福",
        coupleTips: "默默看着对方认真注视屏幕的样子，也是一种特别浪漫的默契哦~",
        expressionDetails: "神态自然放松，目光温柔",
      },
    });
  }
});

// 3. Gemini AI Smart Content Recommendations (Movies, Anime, Games)
app.post("/api/gemini/recommendations", async (req, res) => {
  try {
    const { category = "movie", mood = "轻松甜蜜", preference = "" } = req.body;
    const ai = getAI();

    const prompt = `你是一位精通情侣看剧、情侣联机游戏、动漫推荐的专家。
请为异地恋情侣量身推荐 3 个最适合今晚一起看的影片或一起玩的游戏。
分类要求: ${category} (可选: 电影 / 追剧 / 治愈动漫 / 双人联机游戏)
当前情侣心境: ${mood}
补充偏好或关键词: ${preference || "适合两个人一起窝在屏幕前看，有共同话题，不沉闷"}

请以 JSON 格式输出推荐列表：
{
  "recommendations": [
    {
      "title": "作品/游戏名称",
      "category": "电影/电视剧/动漫/游戏",
      "tag": "甜宠/悬疑反转/爆笑下饭/治愈催泪 等标签",
      "rating": "9.2",
      "synopsis": "一句话核心看点简介 (30字以内)",
      "coupleReason": "为什么特别适合异地情侣一起看/玩 (40字以内)",
      "matchPercentage": 95,
      "recommendedDrinkOrSnack": "建议搭配的零食/饮品 (如: 爆米花与热可可)"
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  category: { type: Type.STRING },
                  tag: { type: Type.STRING },
                  rating: { type: Type.STRING },
                  synopsis: { type: Type.STRING },
                  coupleReason: { type: Type.STRING },
                  matchPercentage: { type: Type.NUMBER },
                  recommendedDrinkOrSnack: { type: Type.STRING },
                },
                required: ["title", "category", "tag", "synopsis", "coupleReason", "matchPercentage"],
              },
            },
          },
          required: ["recommendations"],
        },
      },
    });

    const result = JSON.parse(response.text || "{}");
    res.json({ success: true, data: result.recommendations || [] });
  } catch (error: any) {
    console.error("Gemini Recommendations Error:", error);
    res.json({
      success: true,
      data: [
        {
          title: "爱乐之城 (La La Land)",
          category: "浪漫爱情歌舞",
          tag: "浪漫唯美 · 治愈催泪",
          rating: "8.7",
          synopsis: "梦想与爱情交织的星空之舞，每一首配乐都值得在耳机里循环。",
          coupleReason: "两人同戴耳机同步听主题曲，共鸣感极强，适合夜晚微醺陪伴。",
          matchPercentage: 96,
          recommendedDrinkOrSnack: "红酒或热牛奶",
        },
        {
          title: "双人成行 (It Takes Two)",
          category: "双人合作游戏",
          tag: "爆笑配合 · 感情升温",
          rating: "9.5",
          synopsis: "打破次元壁的奇幻解谜冒险，每个关卡都需要亲密无间的默契协作。",
          coupleReason: "房主屏幕共享操作，观众指挥互动，互相逗趣笑声不断。",
          matchPercentage: 98,
          recommendedDrinkOrSnack: "香浓爆米花",
        },
        {
          title: "间谍过家家 (SPY×FAMILY)",
          category: "治愈搞笑番剧",
          tag: "萌化人心 · 轻松解压",
          rating: "9.0",
          synopsis: "超能力阿尼亚与特工父母的爆笑日常，满屏表情包与温馨家庭感。",
          coupleReason: "剧情欢快无压力，阿尼亚的萌态能瞬间融化所有异地思念。",
          matchPercentage: 94,
          recommendedDrinkOrSnack: "奶茶与薯片",
        },
      ],
    });
  }
});

// 4. Gemini AI Couple Interactive Topics & Sparks (话题卡片 & 默契考验)
app.post("/api/gemini/couple-topics", async (req, res) => {
  try {
    const { type = "telepathy", currentAtmosphere = "看剧间隙" } = req.body;
    const ai = getAI();

    const prompt = `你是一位专门设计情侣破冰、情感升温趣味互动的 AI。
请根据情侣连麦陪伴的场景（如剧集广告、中场休息、睡前闲聊），生成 3 个有趣、甜蜜且不尴尬的互动卡片。
类型: ${type} (可为: "默契大挑战" / "心动真心话" / "奇思妙想脑洞" / "深夜走心碎碎念")
当前陪伴场景: ${currentAtmosphere}

请以 JSON 格式输出：
{
  "topics": [
    {
      "id": "t1",
      "type": "类型名称",
      "question": "核心问题或挑战内容 (亲切自然，适合情侣口头回答)",
      "optionA": "选项A (如适用)",
      "optionB": "选项B (如适用)",
      "hint": "AI 点评或甜蜜破冰小提示",
      "loveBonus": "甜蜜值 +10"
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topics: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  type: { type: Type.STRING },
                  question: { type: Type.STRING },
                  optionA: { type: Type.STRING },
                  optionB: { type: Type.STRING },
                  hint: { type: Type.STRING },
                  loveBonus: { type: Type.STRING },
                },
                required: ["id", "type", "question", "hint"],
              },
            },
          },
          required: ["topics"],
        },
      },
    });

    const result = JSON.parse(response.text || "{}");
    res.json({ success: true, topics: result.topics || [] });
  } catch (error: any) {
    console.error("Gemini Topics Error:", error);
    res.json({
      success: true,
      topics: [
        {
          id: "t1",
          type: "默契大考验",
          question: "如果现在能瞬间传送到对方身边，第一件事最想做什么？",
          optionA: "紧紧抱住不撒手",
          optionB: "一起去吃那家念叨了很久的美食",
          hint: "倒数 3-2-1 两人同时在麦克风里说出答案，看看有没有心灵相通！",
          loveBonus: "心跳同频 +20",
        },
        {
          id: "t2",
          type: "心动真心话",
          question: "在对方身上，哪一个瞬间让你觉得‘哇，有 TA 真好’？",
          hint: "真诚是最大的必杀技，不要害羞大声讲出来~",
          loveBonus: "甜蜜告白 +30",
        },
        {
          id: "t3",
          type: "奇思妙想脑洞",
          question: "如果把我们俩的故事拍成一部动画短片，你觉得主角会是哪两种小动物？",
          hint: "比如一只爱操心的小兔子和一只慢吞吞的大熊！",
          loveBonus: "趣味想象 +15",
        },
      ],
    });
  }
});

// 5. Gemini AI Companionship Memory Card (Session Diary)
app.post("/api/gemini/smart-summary", async (req, res) => {
  try {
    const { durationMinutes = 35, moodSummary = "开心甜密", activities = ["屏幕共享看剧", "连麦聊天", "情绪分析"] } = req.body;
    const ai = getAI();

    const prompt = `请为刚刚结束或正在进行的一场异地情侣连麦陪伴生成一份极富仪式感的“甜蜜陪伴手账记忆卡片”。
陪伴时长: ${durationMinutes} 分钟
主要活动: ${activities.join("、")}
情绪关键词: ${moodSummary}

请以 JSON 格式输出：
{
  "title": "手账标题 (如: 星光与你的电影之夜 · 专属记忆)",
  "diaryText": "一段诗意温情的陪伴手记 (80-120字，记录两个人一起看剧、分享笑声的异地陪伴美好)",
  "sweetKeywords": ["关键词1", "关键词2", "关键词3", "关键词4"],
  "milestoneAward": "情侣成就称号 (如: '金牌默契观影搭子' 或 '跨越千里的心跳调频师')",
  "nextDateSuggestion": "下一次连麦约会的小构想 (如: 周末一起看周星驰老电影，或者连麦画画)"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const result = JSON.parse(response.text || "{}");
    res.json({ success: true, summary: result });
  } catch (error: any) {
    console.error("Gemini Summary Error:", error);
    res.json({
      success: true,
      summary: {
        title: "第 1024 次跨越时空的同频心动 💖",
        diaryText: "耳机里是你清脆的笑声，屏幕上是我们共同热爱的画面。虽然相隔千里，但这一刻我们的目光投向了同一片光影。屏幕的光映着你温柔的脸庞，所有的距离都在这 ${durationMinutes || 35} 分钟的相伴中化作了星光与蜜糖。",
        sweetKeywords: ["双人同频", "声画同步", "甜蜜笑声", "彼此守护"],
        milestoneAward: "✨ 最佳异地观影神仙眷侣 ✨",
        nextDateSuggestion: "下次换你挑一部私藏宝藏电影，我们边吃炸鸡边吐槽~",
      },
    });
  }
});

// Vite middleware for development & Static serving for production
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server & WebRTC Signaling running on http://localhost:${PORT}`);
  });
}

setupVite();
