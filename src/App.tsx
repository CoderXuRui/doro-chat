import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Flower2, RefreshCw } from 'lucide-react';

// Import our modularized code
import { Live2DViewer, TypewriterText, StatusBar } from './components';
import { Message, Clone, Cake, Selection } from './types';
import { EMOTIONS } from './constants/emotions';
import { DORO_PHRASES, DORO_NEWS } from './constants/phrases';
import {
  playBoing,
  playPop,
  playChew,
  playMagic,
} from './utils/audio';
import { filterText } from './utils/filterText';
import { fetchAIResponse, parseEmotionFromResponse } from './services/aiService';
import { fetchWeatherByIP } from './services/weatherService';

// Import our custom hooks
import { useChat } from './hooks/useChat';
import { useStatusBars } from './hooks/useStatusBars';
import { useEmotion } from './hooks/useEmotion';
import { usePomodoro } from './hooks/usePomodoro';
import { useStandbyMode } from './hooks/useStandbyMode';

const DoroIcon = () => <img src="/normal.png" className="w-5 h-5 inline-block object-contain drop-shadow-md" alt="doro" />;

export default function App() {
  // ------------------------------
  // CUSTOM HOOKS - 业务逻辑拆分
  // ------------------------------
  const {
    affection,
    setAffection,
    hunger,
    setHunger,
    stamina,
    setStamina,
    isSleeping,
    setIsSleeping,
    sleepClickCount,
    setSleepClickCount,
    feed,
    wakeUp,
  } = useStatusBars();

  const {
    currentEmotion,
    setCurrentEmotion,
    virusLevel,
    setVirusLevel,
    clickCount,
    setClickCount,
    showFakeError,
    setShowFakeError,
    isCorrupted,
    clearVirus,
    handleFakeErrorDismiss,
  } = useEmotion();

  const {
    pomoState,
    setPomoState,
    pomoWorkMinutes,
    setPomoWorkMinutes,
    pomoRestMinutes,
    setPomoRestMinutes,
    pomoTime,
    setPomoTime,
    formatTime,
    startWork,
    stop,
  } = usePomodoro();

  const {
    isStandbyMode,
    setIsStandbyMode,
    dvdPos,
    showFireworks,
    setShowFireworks,
  } = useStandbyMode();

  // ------------------------------
  // REMAINING LOCAL STATE
  // ------------------------------
  const [showContextMenu, setShowContextMenu] = useState(false);
  const [contextMenuPos, setContextMenuPos] = useState({ x: 0, y: 0 });
  const [contextMenuText, setContextMenuText] = useState('');
  const [imageError, setImageError] = useState(false);
  const [hiddenButtons, setHiddenButtons] = useState<string[]>([]);
  const [showIdleSign, setShowIdleSign] = useState(false);
  const [isPeeking, setIsPeeking] = useState(false);
  const [lastInteractionTime, setLastInteractionTime] = useState(Date.now());
  const [clones, setClones] = useState<Clone[]>([]);
  const [isCatchMode, setIsCatchMode] = useState(false);
  const [isVentingMode, setIsVentingMode] = useState(false);
  const [catchPos, setCatchPos] = useState({ x: 50, y: 50 });
  const [selection, setSelection] = useState<Selection>({ text: '', x: 0, y: 0 });
  const [cakes, setCakes] = useState<Cake[]>([]);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [useLive2D, setUseLive2D] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isEating, setIsEating] = useState(false);
  const [hasFedFile, setHasFedFile] = useState(false);
  const [doroStyle, setDoroStyle] = useState<DoroStyle>('dark');
  const [showPomodoroSettings, setShowPomodoroSettings] = useState(false);
  const [isRockPaperScissors, setIsRockPaperScissors] = useState(false);
  const [rpsResult, setRpsResult] = useState<'win' | 'lose' | 'draw' | null>(null);
  const [doroChoice, setDoroChoice] = useState<'rock' | 'paper' | 'scissors' | null>(null);
  const [playerChoice, setPlayerChoice] = useState<'rock' | 'paper' | 'scissors' | null>(null);
  const [randomEvent, setRandomEvent] = useState<string | null>(null);

  // ------------------------------
  // INTERACT FUNCTION
  // ------------------------------
  const interact = useCallback(() => {
    setLastInteractionTime(Date.now());
    setShowIdleSign(false);
    setIsPeeking(false);
  }, []);

  // ------------------------------
  // CHAT HOOK
  // ------------------------------
  const {
    messages,
    input,
    setInput,
    isTyping,
    chatEndRef,
    handleSend,
    addMessage,
    setMessages,
  } = useChat({
    affection,
    setAffection,
    setCurrentEmotion,
    isVentingMode,
    isSleeping,
    hunger,
    setStamina,
    setVirusLevel,
    setClickCount,
    setShowFakeError,
    interact,
    style: doroStyle,
  });

  // ------------------------------
  // IDLE BEHAVIOR
  // ------------------------------
  useEffect(() => {
    const idleTimer = setInterval(() => {
      if (pomoState === 'idle' && !isSleeping) {
        const idleTime = Date.now() - lastInteractionTime;
        if (idleTime > 3 * 60 * 1000) { // 3 minutes
          const rand = Math.random();
          if (rand < 0.3) {
            setShowIdleSign(true);
          } else if (rand < 0.6) {
            setIsPeeking(true);
          } else {
            setInput((prev) => prev + (prev.length > 0 ? ' ' : '') + 'Doro是世界第一可爱！');
          }
          setLastInteractionTime(Date.now());
        }
      }
    }, 10000);
    return () => clearInterval(idleTimer);
  }, [lastInteractionTime, pomoState, isSleeping]);

  // ------------------------------
  // GREETING EFFECT (Morning/Evening)
  // ------------------------------
  useEffect(() => {
    const checkGreeting = () => {
      const hour = new Date().getHours();
      let greeting = '';
      if (hour >= 5 && hour < 12) {
        greeting = doroStyle === 'cute' ? '主人起床了喵！Doro~' : '笨蛋主人，太阳晒屁股了！Doro!';
      } else if (hour >= 18 && hour < 22) {
        greeting = doroStyle === 'cute' ? '晚上好喵~ Doro~' : '晚上好，今晚也要加油哦。Doro!';
      } else if (hour >= 22 || hour < 5) {
        greeting = doroStyle === 'cute' ? '主人该睡觉了喵... Doro~' : '还不睡觉？想猝死吗？Doro!';
      }
      if (greeting && messages.length === 0) {
        addMessage({ id: Date.now().toString(), role: 'model', content: greeting, emotion: '[NORMAL]' });
      }
    };
    checkGreeting();
    const greetingTimer = setInterval(checkGreeting, 60000);
    return () => clearInterval(greetingTimer);
  }, [doroStyle, messages.length]);

  // ------------------------------
  // RANDOM EVENT EFFECT
  // ------------------------------
  useEffect(() => {
    const events = [
      { text: '地震了！！', emotion: '[SHOCK]' },
      { text: 'UFO 入侵！外星人要抓走 Doro 了！', emotion: '[NAUGHTY]' },
      { text: '天上掉了个陨石...砸到了 Doro 的头上！', emotion: '[ANGRY]' },
      { text: '突发！主人居然在摸鱼！', emotion: '[PROUD]' },
      { text: '停电了！一片漆黑！', emotion: '[SHOCK]' },
      { text: '恭喜发财！Doro 收到了红包！', emotion: '[HAPPY]' },
    ];

    const triggerRandomEvent = () => {
      if (pomoState === 'idle' && !isSleeping && !isRockPaperScissors && messages.length > 2) {
        if (Math.random() < 0.1) { // 10% chance every check
          const event = events[Math.floor(Math.random() * events.length)];
          setRandomEvent(event.text);
          setCurrentEmotion(event.emotion);
          addMessage({ id: Date.now().toString(), role: 'model', content: event.text, emotion: event.emotion });
          setTimeout(() => setRandomEvent(null), 3000);
        }
      }
    };

    const eventTimer = setInterval(triggerRandomEvent, 30000); // Check every 30 seconds
    return () => clearInterval(eventTimer);
  }, [pomoState, isSleeping, isRockPaperScissors, messages.length]);

  // ------------------------------
  // HUNGER EFFECT - Hide random button
  // ------------------------------
  useEffect(() => {
    if (hunger <= 1) {
      if (Math.random() < 0.3) {
        const buttons = ['divination', 'catch', 'vent', 'feed', 'clear', 'weather'];
        const randomBtn = buttons[Math.floor(Math.random() * buttons.length)];
        setHiddenButtons((hb) => (hb.includes(randomBtn) ? hb : [...hb, randomBtn]));
      }
    }
  }, [hunger]);

  // ------------------------------
  // CLONES GENERATION
  // ------------------------------
  useEffect(() => {
    if (currentEmotion === EMOTIONS.HAPPY || currentEmotion === EMOTIONS.ANGRY) {
      const newClones = Array.from({ length: 3 }).map((_, i) => ({
        id: Date.now() + i,
        x: Math.random() * (window.innerWidth - 100),
        y: Math.random() * (window.innerHeight - 100),
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 8,
        img: currentEmotion === EMOTIONS.HAPPY ? '/happy.png' : '/angry.png',
      }));
      setClones((prev) => [...prev, ...newClones]);
    }
  }, [currentEmotion]);

  // ------------------------------
  // CLONES ANIMATION
  // ------------------------------
  useEffect(() => {
    let animationFrameId: number;
    const updateClones = () => {
      setClones((prevClones) =>
        prevClones.map((clone) => {
          let { x, y, vx, vy } = clone;
          x += vx;
          y += vy;
          if (x <= 0 || x >= window.innerWidth - 64) vx *= -1;
          if (y <= 0 || y >= window.innerHeight - 64) vy *= -1;
          return { ...clone, x, y, vx, vy };
        })
      );
      animationFrameId = requestAnimationFrame(updateClones);
    };
    if (clones.length > 0) {
      animationFrameId = requestAnimationFrame(updateClones);
    }
    return () => cancelAnimationFrame(animationFrameId);
  }, [clones.length]);

  // ------------------------------
  // CATCH MODE
  // ------------------------------
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isCatchMode) {
      interval = setInterval(() => {
        setCatchPos({
          x: Math.random() * 80 + 10,
          y: Math.random() * 80 + 10,
        });
      }, 800);
    }
    return () => clearInterval(interval);
  }, [isCatchMode]);

  // ------------------------------
  // SELECTION HANDLER
  // ------------------------------
  useEffect(() => {
    const handleMouseUp = (e: MouseEvent) => {
      setTimeout(() => {
        const text = window.getSelection()?.toString().trim();
        if (text) {
          setSelection({ text, x: e.clientX, y: e.clientY });
        } else {
          setSelection({ text: '', x: 0, y: 0 });
        }
      }, 10);
    };
    document.addEventListener('mouseup', handleMouseUp);
    return () => document.removeEventListener('mouseup', handleMouseUp);
  }, []);

  // ------------------------------
  // CONTEXT MENU HANDLER
  // ------------------------------
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      setContextMenuPos({ x: e.clientX, y: e.clientY });
      setContextMenuText(DORO_PHRASES[Math.floor(Math.random() * DORO_PHRASES.length)]);
      setShowContextMenu(true);
      setTimeout(() => setShowContextMenu(false), 2500);
    };
    window.addEventListener('contextmenu', handleContextMenu);
    return () => window.removeEventListener('contextmenu', handleContextMenu);
  }, []);

  // ------------------------------
  // POMODORO STATE CHANGE MESSAGE
  // ------------------------------
  useEffect(() => {
    if (pomoTime === 0) {
      if (pomoState === 'work') {
        setCurrentEmotion(EMOTIONS.HAPPY);
        addMessage({ id: Date.now().toString(), role: 'model', content: '工作结束了！现在是 Doro 的玩耍时间！Doro!', emotion: EMOTIONS.HAPPY });
      } else if (pomoState === 'rest') {
        setCurrentEmotion(EMOTIONS.PROUD);
        addMessage({ id: Date.now().toString(), role: 'model', content: '休息结束。继续去干活吧，别想偷懒！Doro!', emotion: EMOTIONS.PROUD });
      }
    }
  }, [pomoTime, pomoState, addMessage, setCurrentEmotion]);

  // ------------------------------
  // EVENT HANDLERS
  // ------------------------------
  const handleFeed = useCallback((e?: React.MouseEvent) => {
    interact();
    if (isSleeping) {
      setIsSleeping(false);
      setSleepClickCount(0);
    }
    playPop();
    if (e) {
      const id = Date.now();
      setCakes((prev) => [...prev, { id, x: e.clientX, y: e.clientY }]);
      setTimeout(() => {
        setCakes((prev) => prev.filter((c) => c.id !== id));
        playChew();
      }, 1000);
    } else {
      playChew();
    }
    clearVirus();
    setCurrentEmotion(EMOTIONS.HAPPY);
    feed();
    addMessage({
      id: Date.now().toString(),
      role: 'model',
      content: '吧唧吧唧... 哼，看在蛋糕的份上，这次就原谅你了。Doro!',
      emotion: EMOTIONS.HAPPY,
    });
  }, [interact, isSleeping, clearVirus, feed, addMessage, setCurrentEmotion]);

  const handleClear = useCallback(() => {
    playPop();
    clearVirus();
    setClones([]);
  }, [clearVirus]);

  // ------------------------------
  // ROCK PAPER SCISSORS
  // ------------------------------
  const playRockPaperScissors = useCallback((playerChoiceParam: 'rock' | 'paper' | 'scissors') => {
    const choices: ('rock' | 'paper' | 'scissors')[] = ['rock', 'paper', 'scissors'];
    const doroChoiceValue = choices[Math.floor(Math.random() * 3)];

    // Show player's choice first, Doro's choice hidden as "🤔"
    setPlayerChoice(playerChoiceParam);
    setDoroChoice(null); // Hide Doro's choice initially
    setRpsResult(null);

    // Delay to reveal Doro's choice and show result
    setTimeout(() => {
      setDoroChoice(doroChoiceValue); // Reveal Doro's choice

      if (playerChoiceParam === doroChoiceValue) {
        setRpsResult('draw');
        setCurrentEmotion(EMOTIONS.NAUGHTY);
        addMessage({ id: Date.now().toString(), role: 'model', content: '哼，平手！再来一局！Doro!', emotion: EMOTIONS.NAUGHTY });
      } else if (
        (playerChoiceParam === 'rock' && doroChoiceValue === 'scissors') ||
        (playerChoiceParam === 'paper' && doroChoiceValue === 'rock') ||
        (playerChoiceParam === 'scissors' && doroChoiceValue === 'paper')
      ) {
        setRpsResult('win');
        setCurrentEmotion(EMOTIONS.SHOCK);
        addMessage({ id: Date.now().toString(), role: 'model', content: '什么？！居然赢了...哼，不服！再来！Doro!', emotion: EMOTIONS.SHOCK });
      } else {
        setRpsResult('lose');
        setCurrentEmotion(doroStyle === 'cute' ? EMOTIONS.HAPPY : EMOTIONS.PROUD);
        addMessage({ id: Date.now().toString(), role: 'model', content: doroStyle === 'cute' ? '嘿嘿，Doro 赢了喵~ Doro~' : '哈哈，主人太弱了！Doro 完胜！Doro!', emotion: doroStyle === 'cute' ? EMOTIONS.HAPPY : EMOTIONS.PROUD });
      }
      setTimeout(() => {
        setIsRockPaperScissors(false);
        setDoroChoice(null);
        setRpsResult(null);
        setPlayerChoice(null);
      }, 1500);
    }, 800);
  }, [doroStyle, addMessage]);

  const handleSummarize = useCallback(() => {
    const text = selection.text;
    setSelection({ text: '', x: 0, y: 0 });
    handleSend(`请用你的口吻总结这段话：\n"${text}"`);
  }, [selection.text, handleSend]);

  const handleTarot = useCallback(async () => {
    if (isLoading || isTyping) return;
    interact();

    if (isSleeping) {
      addMessage({ id: Date.now().toString(), role: 'user', content: 'Doro，帮我占卜一下今天的运势吧！' });
      addMessage({ id: (Date.now() + 1).toString(), role: 'model', content: 'Zzz... 梦里什么都有... Doro...', emotion: '[NORMAL]' });
      return;
    }

    if (hunger <= 0) {
      addMessage({ id: Date.now().toString(), role: 'user', content: 'Doro，帮我占卜一下今天的运势吧！' });
      addMessage({ id: (Date.now() + 1).toString(), role: 'model', content: '饿得没力气说话了，快给我蛋糕！Doro！', emotion: '[ANGRY]' });
      return;
    }

    setStamina((prev) => {
      const next = prev - 10;
      if (next <= 0) setIsSleeping(true);
      return Math.max(0, next);
    });

    playPop();
    setIsLoading(true);

    addMessage({ id: Date.now().toString(), role: 'user', content: 'Doro，帮我占卜一下今天的运势吧！' });

    try {
      const text = await fetchAIResponse({
        prompt: '用户请求占卜。请以 Doro 的可爱口吻，进行一次超级可爱且无厘头的今日运势占卜。格式类似："今天的幸运颜色是...建议你...否则...Doro~"。不要输出其他多余的解释，直接给出占卜结果。',
        history: messages,
        style: 'cute',
      });
      setCurrentEmotion(EMOTIONS.PROUD);
      addMessage({ id: (Date.now() + 1).toString(), role: 'model', content: text.replace(/^\[.*?\]\s*/, ''), emotion: EMOTIONS.PROUD });
    } catch (error) {
      console.error(error);
      addMessage({ id: (Date.now() + 1).toString(), role: 'model', content: '占卜失败了，肯定是因为你太倒霉了！Doro!', emotion: EMOTIONS.ANGRY });
    } finally {
      setIsLoading(false);
    }
  }, [interact, isSleeping, hunger, isLoading, isTyping, addMessage, messages, setCurrentEmotion, setStamina, setIsSleeping]);

  const handleWeather = useCallback(async () => {
    if (isLoading || isTyping) return;
    interact();

    if (isSleeping) {
      addMessage({ id: Date.now().toString(), role: 'user', content: 'Doro，今天天气怎么样？' });
      addMessage({ id: (Date.now() + 1).toString(), role: 'model', content: 'Zzz... 梦里全是晴天... Doro...', emotion: '[NORMAL]' });
      return;
    }

    if (hunger <= 0) {
      addMessage({ id: Date.now().toString(), role: 'user', content: 'Doro，今天天气怎么样？' });
      addMessage({ id: (Date.now() + 1).toString(), role: 'model', content: '饿得没力气看天气了，快给我蛋糕！Doro！', emotion: '[ANGRY]' });
      return;
    }

    setStamina((prev) => {
      const next = prev - 10;
      if (next <= 0) setIsSleeping(true);
      return Math.max(0, next);
    });

    playPop();
    setIsLoading(true);

    addMessage({ id: Date.now().toString(), role: 'user', content: 'Doro，今天天气怎么样？' });

    // Fetch real weather data
    const { weatherDesc, temp, city } = await fetchWeatherByIP();

    try {
      const text = await fetchAIResponse({
        prompt: `用户请求播报天气。当前位置：${city}，天气：${weatherDesc}，温度：${temp}摄氏度。请以 Doro 的可爱口吻，进行一次超级可爱的天气播报。如果天气好要开心地夸一夸，如果天气不好要软软地撒娇抱怨。格式类似："听好了喵，今天...所以...Doro~"。不要输出其他多余的解释，直接给出播报结果。`,
        history: messages,
        style: 'cute',
      });
      setCurrentEmotion(EMOTIONS.NORMAL);
      addMessage({ id: (Date.now() + 1).toString(), role: 'model', content: text.replace(/^\[.*?\]\s*/, ''), emotion: EMOTIONS.NORMAL });
    } catch (error) {
      console.error(error);
      addMessage({ id: (Date.now() + 1).toString(), role: 'model', content: '感知不到外面的天气，肯定是因为网络太差了！Doro!', emotion: EMOTIONS.ANGRY });
    } finally {
      setIsLoading(false);
    }
  }, [interact, isSleeping, hunger, isLoading, isTyping, addMessage, messages, setCurrentEmotion, setStamina, setIsSleeping]);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    interact();

    if (isCatchMode) return;

    if (isSleeping) {
      setIsSleeping(false);
      setSleepClickCount(0);
    }

    const file = e.dataTransfer.files[0];
    if (!file) return;

    playChew();
    setIsEating(true);
    setHasFedFile(true);
    setAffection((prev) => Math.min(100, prev + 5));
    setHunger((prev) => Math.min(100, prev + 10));

    addMessage({ id: Date.now().toString(), role: 'user', content: `[投喂了文件: ${file.name}]` });
    setIsTyping(true);

    try {
      const prompt = `用户刚刚往你嘴里塞了一个名为 "${file.name}" 的文件。请根据这个文件名和后缀，以 Doro 的口吻进行精准吐槽。例如："吧唧吧唧……这个叫 [xxx] 的东西口感真是干瘪啊，充满着打工人的绝望，Doro 觉得还不如小鱼干，Doro!"`;
      const text = await fetchAIResponse({ prompt, history: messages });
      const { emotion, cleanText } = parseEmotionFromResponse(text);

      setCurrentEmotion(emotion);
      addMessage({ id: (Date.now() + 1).toString(), role: 'model', content: cleanText, emotion });
    } catch (error) {
      console.error(error);
      addMessage({ id: (Date.now() + 1).toString(), role: 'model', content: '呸呸呸，这什么破文件，卡我嗓子了！Doro!', emotion: EMOTIONS.ANGRY });
    } finally {
      setIsTyping(false);
      setTimeout(() => setIsEating(false), 1000);
    }
  }, [interact, isCatchMode, isSleeping, addMessage, messages, setCurrentEmotion, setAffection, setHunger]);

  // ------------------------------
  // AVATAR CLICK HANDLER
  // ------------------------------
  const handleAvatarClick = useCallback((e: React.MouseEvent) => {
    interact();
    if (isSleeping) {
      const newSleepCount = sleepClickCount + 1;
      setSleepClickCount(newSleepCount);
      if (newSleepCount >= 3) {
        wakeUp();
        setAffection((prev) => Math.max(0, prev - 20));
        setCurrentEmotion(EMOTIONS.ANGRY);
        addMessage({ id: Date.now().toString(), role: 'model', content: '吵死了！没看到我在睡觉吗？！想死是不是？！Doro!', emotion: EMOTIONS.ANGRY });
      } else {
        setContextMenuPos({ x: e.clientX, y: e.clientY });
        setContextMenuText('Zzz...');
        setShowContextMenu(true);
        setTimeout(() => setShowContextMenu(false), 1000);
      }
      return;
    }
    playBoing();
    if (isCatchMode) {
      setIsCatchMode(false);
      setAffection((prev) => Math.min(100, prev + 15));
      addMessage({ id: Date.now().toString(), role: 'model', content: '竟然被你抓到了... 哼，算你厉害。Doro!', emotion: EMOTIONS.SHOCK });
      return;
    }
    if (isVentingMode) {
      setContextMenuPos({ x: e.clientX, y: e.clientY });
      setContextMenuText('骂得好！继续！Doro!');
      setShowContextMenu(true);
      setTimeout(() => setShowContextMenu(false), 2000);
      return;
    }
    setContextMenuPos({ x: e.clientX, y: e.clientY });
    setContextMenuText(DORO_PHRASES[Math.floor(Math.random() * DORO_PHRASES.length)]);
    setShowContextMenu(true);
    setTimeout(() => setShowContextMenu(false), 2500);

    setVirusLevel((prev) => Math.min(100, prev + 10));
    if (Math.random() < 0.1 && affection < 50) {
      setShowFakeError(true);
    }

    const newCount = clickCount + 1;
    setClickCount(newCount);

    if (affection > 50) {
      if (newCount === 3 || newCount >= 5) {
        setAffection((prev) => Math.max(0, prev - 10));
        setCurrentEmotion(EMOTIONS.SHOCK);
        addMessage({ id: Date.now().toString(), role: 'model', content: '哼，看在平时关系不错的份上，这次就不生你的气了，但好感度可是会下降的哦！别得寸进尺！Doro!', emotion: EMOTIONS.SHOCK });
      }
    } else {
      if (newCount === 3) {
        setAffection((prev) => Math.max(0, prev - 15));
        setCurrentEmotion(EMOTIONS.ANGRY);
        addMessage({ id: Date.now().toString(), role: 'model', content: '你再点一下试试看？我的忍耐是有限度的！Doro!', emotion: EMOTIONS.ANGRY });
      } else if (newCount >= 5) {
        setAffection((prev) => Math.max(0, prev - 20));
        setCurrentEmotion(EMOTIONS.DORO_VIRUS);
        addMessage({ id: Date.now().toString(), role: 'model', content: '这是你自找的... 准备好被吞噬吧！！！Doro!', emotion: EMOTIONS.DORO_VIRUS });
      }
    }
  }, [interact, isSleeping, isCatchMode, isVentingMode, sleepClickCount, clickCount, affection, wakeUp, addMessage, setCurrentEmotion, setSleepClickCount, setClickCount, setAffection, setVirusLevel, setShowFakeError]);

  // ------------------------------
  // STRIKE SCREEN (Affection <= 0)
  // ------------------------------
  const isStrike = affection <= 0;
  if (isStrike) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-200 font-sans">
        <img src="/normal.png" alt="Strike" className="w-48 h-48 grayscale opacity-50 mb-4 drop-shadow-lg" />
        <h2 className="text-2xl font-bold text-gray-500 mb-6">Doro 正在离家出走中...</h2>
        <button
          onClick={() => setAffection(50)}
          className="px-6 py-3 bg-pink-400 hover:bg-pink-500 text-white font-bold rounded-full shadow-lg transition-transform active:scale-95"
        >
          用十箱蛋糕哄回来
        </button>
      </div>
    );
  }

  // ------------------------------
  // RENDER
  // ------------------------------
  return (
    <div
      className={`min-h-[100dvh] relative overflow-hidden font-sans ${
        currentEmotion === EMOTIONS.DORO_VIRUS ? 'animate-shake' : ''
      } transition-colors duration-1000 flex justify-center`}
      style={{
        backgroundColor: isVentingMode ? '#4a0404' : doroStyle === 'cute' ? '#ffe6f2' : '#f3f4f6'
      }}
    >
      {/* Global Doro News */}
      <div className="absolute top-0 left-0 w-full bg-pink-600 text-white text-sm py-1.5 overflow-hidden z-[60] flex items-center shadow-md border-b-2 border-pink-400">
        <div className="whitespace-nowrap animate-marquee flex gap-12 font-bold tracking-wide min-w-[200%]">
          {DORO_NEWS.map((news, i) => (
            <span key={i}>📢 {news}</span>
          ))}
          {DORO_NEWS.map((news, i) => (
            <span key={`dup-${i}`}>📢 {news}</span>
          ))}
        </div>
      </div>

      {/* Main Layout Container */}
      <div className="w-full max-w-[1600px] h-[100dvh] relative z-10 pt-10">
        {/* Mobile Menu Toggle */}
        <button
          onClick={() => setShowMobileMenu(true)}
          className="md:hidden absolute top-12 left-2 z-50 bg-white/90 backdrop-blur-md p-2 rounded-full shadow-lg border-2 border-pink-300 text-pink-600 flex items-center justify-center w-10 h-10"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
          </svg>
        </button>

        {/* Mobile Menu Drawer Overlay */}
        {showMobileMenu && (
          <div className="md:hidden fixed inset-0 z-[90] bg-black/50 backdrop-blur-sm" onClick={() => setShowMobileMenu(false)} />
        )}

        {/* Side Panels Container */}
        <div
          className={`fixed md:absolute inset-y-0 right-0 md:inset-auto md:top-16 md:left-0 md:right-0 w-64 md:w-full h-full md:h-auto z-[100] md:z-50 flex flex-col md:flex-row justify-between pointer-events-none transition-transform duration-300 ${
            showMobileMenu ? 'translate-x-0' : 'translate-x-full md:translate-x-0'
          }`}
        >
          {/* Drawer Background on Mobile */}
          <div className="md:hidden absolute inset-0 bg-pink-50 pointer-events-auto shadow-2xl border-l-4 border-pink-300" />

          {/* Close Button on Mobile */}
          <button onClick={() => setShowMobileMenu(false)} className="md:hidden absolute top-4 right-4 z-50 text-pink-600 font-bold text-2xl pointer-events-auto w-8 h-8 flex items-center justify-center rounded-full bg-white shadow-md">
            ×
          </button>

          {/* Action Buttons & Status */}
          <div className="relative z-10 p-4 md:p-0 md:absolute md:top-0 md:right-8 flex-1 md:flex-none flex flex-col gap-2 md:gap-3 items-center md:items-end pointer-events-auto overflow-y-auto no-scrollbar pb-20 md:pb-0">
            {/* Status Bars */}
            <StatusBar
              icon={affection >= 80 ? '😍' : affection >= 50 ? '😊' : affection >= 20 ? '😐' : '😡'}
              label="心情"
              value={affection}
              color="pink"
            />
            <StatusBar
              icon={hunger >= 80 ? '🍖' : hunger >= 50 ? '🥪' : hunger >= 20 ? '🍙' : '🦴'}
              label="饱食度"
              value={hunger}
              color="orange"
            />
            <StatusBar
              icon="⚡"
              label="体力"
              value={stamina}
              color="blue"
            />

            {/* Action Buttons */}
            <button
              onClick={() => {
                interact();
                if (isSleeping) {
                  addMessage({ id: Date.now().toString(), role: 'model', content: 'Zzz... 梦里抓蝴蝶... Doro...', emotion: '[NORMAL]' });
                  return;
                }
                if (hunger <= 0) {
                  addMessage({ id: Date.now().toString(), role: 'model', content: '饿得没力气动了，快给我蛋糕！Doro！', emotion: '[ANGRY]' });
                  return;
                }
                setStamina((prev) => {
                  const next = prev - 15;
                  if (next <= 0) setIsSleeping(true);
                  return Math.max(0, next);
                });
                setIsCatchMode(true);
                setShowMobileMenu(false);
              }}
              className={`bg-white/90 backdrop-blur-md px-3 py-1.5 md:px-4 md:py-2 rounded-full shadow-lg border-2 border-pink-300 text-pink-600 font-bold hover:bg-pink-50 hover:scale-105 transition-all active:scale-95 flex items-center gap-2 ${
                hiddenButtons.includes('catch') ? 'hidden' : ''
              }`}
            >
              <span className="text-lg md:text-xl">{isCorrupted ? <DoroIcon /> : '🦋'}</span> 抓捕
            </button>

            <button
              onClick={() => {
                handleFeed();
                setShowMobileMenu(false);
              }}
              className={`bg-white/90 backdrop-blur-md px-3 py-1.5 md:px-4 md:py-2 rounded-full shadow-lg border-2 border-pink-300 text-pink-600 font-bold hover:bg-pink-50 hover:scale-105 transition-all active:scale-95 flex items-center gap-2 ${
                hiddenButtons.includes('feed') ? 'hidden' : ''
              }`}
            >
              <span className="text-lg md:text-xl">{isCorrupted ? <DoroIcon /> : '🍰'}</span> 喂食
            </button>

            <button
              onClick={() => {
                handleClear();
                setShowMobileMenu(false);
              }}
              className={`bg-white/90 backdrop-blur-md px-3 py-1.5 md:px-4 md:py-2 rounded-full shadow-lg border-2 border-pink-300 text-pink-600 font-bold hover:bg-pink-50 hover:scale-105 transition-all active:scale-95 flex items-center gap-2 ${
                hiddenButtons.includes('clear') ? 'hidden' : ''
              }`}
            >
              <span className="text-lg md:text-xl">{isCorrupted ? <DoroIcon /> : '🧹'}</span> 清空
            </button>

            <button
              onClick={() => {
                handleTarot();
                setShowMobileMenu(false);
              }}
              className={`bg-white/90 backdrop-blur-md px-3 py-1.5 md:px-4 md:py-2 rounded-full shadow-lg border-2 border-pink-300 text-pink-600 font-bold hover:bg-pink-50 hover:scale-105 transition-all active:scale-95 flex items-center gap-2 ${
                hiddenButtons.includes('divination') ? 'hidden' : ''
              }`}
            >
              <span className="text-lg md:text-xl">{isCorrupted ? <DoroIcon /> : '🔮'}</span> 占卜
            </button>

            <button
              onClick={() => {
                handleWeather();
                setShowMobileMenu(false);
              }}
              className={`bg-white/90 backdrop-blur-md px-3 py-1.5 md:px-4 md:py-2 rounded-full shadow-lg border-2 border-pink-300 text-pink-600 font-bold hover:bg-pink-50 hover:scale-105 transition-all active:scale-95 flex items-center gap-2 ${
                hiddenButtons.includes('weather') ? 'hidden' : ''
              }`}
            >
              <span className="text-lg md:text-xl">{isCorrupted ? <DoroIcon /> : '🌤️'}</span> 天气
            </button>

            <button
              onClick={() => {
                interact();
                playPop();
                setIsRockPaperScissors(true);
                setShowMobileMenu(false);
              }}
              className="bg-white/90 backdrop-blur-md px-3 py-1.5 md:px-4 md:py-2 rounded-full shadow-lg border-2 border-pink-300 text-pink-600 font-bold hover:bg-pink-50 hover:scale-105 transition-all active:scale-95 flex items-center gap-2"
            >
              <span className="text-lg md:text-xl">🎮</span> 猜拳
            </button>

            <button
              onClick={() => {
                setUseLive2D(!useLive2D);
                setShowMobileMenu(false);
              }}
              className="bg-white/90 backdrop-blur-md px-3 py-1.5 md:px-4 md:py-2 rounded-full shadow-lg border-2 border-pink-300 text-pink-600 font-bold hover:bg-pink-50 hover:scale-105 transition-all active:scale-95 flex items-center gap-2"
            >
              <span className="text-lg md:text-xl">
                <RefreshCw className="w-5 h-5" />
              </span>{' '}
              {useLive2D ? '2D 图片' : 'Live2D'}
            </button>
          </div>
        </div>

        {/* Fake System Error */}
        {showFakeError && !isStandbyMode && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/20 backdrop-blur-sm">
            <div className="bg-[#f0f0f0] border-2 border-[#0055ea] shadow-[4px_4px_0px_rgba(0,0,0,0.2)] w-96 font-sans rounded-t-md overflow-hidden animate-shake">
              <div className="bg-gradient-to-r from-[#0055ea] to-[#00aaff] text-white px-3 py-1.5 flex justify-between items-center text-sm font-bold">
                <span>⚠️ 严重系统警告</span>
                <button onClick={() => setShowFakeError(false)} className="hover:bg-red-500 px-2 rounded">
                  ×
                </button>
              </div>
              <div className="p-6 flex flex-col items-center text-center bg-white">
                <div className="flex items-center gap-4 mb-6">
                  <span className="text-5xl">⚠️</span>
                  <p className="text-gray-800 font-medium text-left">系统检测到用户对 Doro 的关注度严重不足，即将强制重启（骗你的）。</p>
                </div>
                <div className="flex gap-4 w-full justify-center">
                  <button onClick={handleFakeErrorDismiss} className="px-6 py-2 bg-[#e1e1e1] border border-[#adadad] hover:bg-[#d4d4d4] hover:border-[#0078d7] active:bg-[#c6c6c6] shadow-sm text-sm font-medium rounded transition-colors">
                    对不起 Doro
                  </button>
                  <button onClick={handleFakeErrorDismiss} className="px-6 py-2 bg-[#e1e1e1] border border-[#adadad] hover:bg-[#d4d4d4] hover:border-[#0078d7] active:bg-[#c6c6c6] shadow-sm text-sm font-medium rounded transition-colors">
                    我错了 Doro
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mental Corruption Background */}
        <div
          className="absolute inset-0 pointer-events-none z-0 transition-opacity duration-1000"
          style={{
            backgroundImage: 'url(/normal.png)',
            backgroundRepeat: 'repeat',
            backgroundSize: '150px 150px',
            opacity: virusLevel / 200,
          }}
        />

        {/* Flying Cakes */}
        {cakes.map((cake) => (
          <motion.div
            key={cake.id}
            initial={{ x: cake.x, y: cake.y, scale: 0.5, opacity: 1, rotate: 0 }}
            animate={{ x: window.innerWidth / 2, y: 150, scale: 2, opacity: 0, rotate: 360 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="fixed z-[100] text-4xl pointer-events-none -ml-4 -mt-4"
          >
            🍰
          </motion.div>
        ))}

        {/* Pomodoro (Desktop) */}
        <div className="absolute top-12 left-2 md:top-16 md:left-8 bg-white/90 backdrop-blur-md px-4 py-3 rounded-2xl shadow-xl border-2 border-pink-300 flex flex-col items-center gap-2 z-50 transition-transform hidden md:flex">
          <div className="flex items-center gap-2">
            <span className="text-pink-600 font-bold text-sm">{isCorrupted ? <DoroIcon /> : '🍅'} {pomoState === 'idle' ? '番茄钟' : pomoState === 'work' ? '工作中...' : '休息中'}</span>
            {pomoState === 'idle' && (
              <button
                onClick={() => setShowPomodoroSettings((prev) => !prev)}
                className="text-pink-500 hover:text-pink-700 p-1"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 0 1 1.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.894.149c-.424.07-.764.383-.929.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 0 1-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.398.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 0 1-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.506-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.108-1.204l-.526-.738a1.125 1.125 0 0 1 .12-1.45l.773-.773a1.125 1.125 0 0 1 1.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.149-.894z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" />
                </svg>
              </button>
            )}
          </div>
          <div className="text-3xl font-mono text-pink-500 font-black drop-shadow-sm">{formatTime(pomoTime)}</div>

          {pomoState === 'idle' && showPomodoroSettings && (
            <div className="flex gap-3 text-xs font-bold text-pink-600 mb-1">
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-[10px]">工作(分)</span>
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={pomoWorkMinutes}
                  onChange={(e) => setPomoWorkMinutes(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-12 text-center border border-pink-200 rounded focus:outline-none focus:border-pink-400 py-0.5 text-xs"
                />
              </div>
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-[10px]">休息(分)</span>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={pomoRestMinutes}
                  onChange={(e) => setPomoRestMinutes(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-12 text-center border border-pink-200 rounded focus:outline-none focus:border-pink-400 py-0.5 text-xs"
                />
              </div>
            </div>
          )}

          <div className="flex gap-1 w-full">
            {pomoState === 'idle' ? (
              <button onClick={startWork} className="flex-1 py-1.5 bg-pink-500 hover:bg-pink-600 text-white rounded-lg text-sm font-bold transition-colors shadow-md active:scale-95">
                开始
              </button>
            ) : (
              <button onClick={stop} className="flex-1 py-1.5 bg-gray-400 hover:bg-gray-500 text-white rounded-lg text-sm font-bold transition-colors shadow-md active:scale-95">
                停止
              </button>
            )}
          </div>
        </div>

        {/* Style Selector */}
        <div className="absolute top-[210px] left-2 md:top-[220px] md:left-8 z-50">
          <select
            value={isVentingMode ? 'vent' : doroStyle}
            onChange={(e) => {
              interact();
              playPop();
              if (e.target.value === 'vent') {
                setIsVentingMode(true);
              } else {
                setIsVentingMode(false);
                setDoroStyle(e.target.value as 'dark' | 'cute');
              }
            }}
            className="px-3 py-1.5 rounded-full font-bold shadow-lg bg-white/90 border-2 border-pink-300 text-gray-700 cursor-pointer text-sm"
          >
            <option value="dark">🌙 黑腹风</option>
            <option value="cute">🌸 可爱风</option>
            <option value="vent">🔥 吐槽模式</option>
          </select>
        </div>

        {/* Clones */}
        {clones.map((clone) => (
          <div
            key={clone.id}
            className="absolute z-40 w-16 h-16 cursor-pointer hover:scale-110 transition-transform"
            style={{ left: clone.x, top: clone.y }}
            onClick={() => setClones((prev) => prev.filter((c) => c.id !== clone.id))}
          >
            <img src={clone.img} alt="Clone" className="w-full h-full object-cover rounded-full shadow-lg border-2 border-pink-400" />
          </div>
        ))}

        {/* Selection Summary */}
        <AnimatePresence>
          {selection.text && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="fixed z-50"
              style={{ left: selection.x + 10, top: selection.y + 10 }}
            >
              <button onClick={handleSummarize} className="bg-pink-500 text-white px-3 py-1.5 rounded-lg shadow-xl hover:bg-pink-600 flex items-center gap-1 text-sm font-bold">
                <span>✨</span> 让 Doro 总结
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Rock Paper Scissors Game */}
        <AnimatePresence>
          {isRockPaperScissors && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 backdrop-blur-sm"
              onClick={() => setIsRockPaperScissors(false)}
            >
              <div
                className="bg-white/95 rounded-3xl p-6 shadow-2xl border-4 border-pink-300 flex flex-col items-center gap-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="text-2xl font-bold text-pink-600">🎮 猜拳游戏</div>

                {/* Show Doro's choice and waiting state */}
                <div className="flex items-center gap-6">
                  <div className="flex flex-col items-center gap-2">
                    <div className="text-sm text-gray-500">你的选择</div>
                    <div className="w-16 h-16 bg-pink-100 rounded-xl flex items-center justify-center text-3xl border-2 border-pink-300">
                      {playerChoice ? (playerChoice === 'rock' ? '✊' : playerChoice === 'paper' ? '✋' : '✌️') : '?'}
                    </div>
                  </div>
                  <div className="text-2xl">VS</div>
                  <div className="flex flex-col items-center gap-2">
                    <div className="text-sm text-gray-500">Doro 的选择</div>
                    <motion.div
                      animate={doroChoice ? {} : { scale: [1, 1.1, 1] }}
                      transition={{ repeat: Infinity, duration: 0.5 }}
                      className="w-16 h-16 bg-pink-100 rounded-xl flex items-center justify-center text-3xl border-2 border-pink-300"
                    >
                      {doroChoice ? (doroChoice === 'rock' ? '✊' : doroChoice === 'paper' ? '✋' : '✌️') : '🤔'}
                    </motion.div>
                  </div>
                </div>

                {/* Show result */}
                {rpsResult && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="text-xl font-bold mt-2"
                  >
                    {rpsResult === 'win' && '🟢 你赢了！'}
                    {rpsResult === 'lose' && '🔴 Doro 赢了！'}
                    {rpsResult === 'draw' && '⚪ 平局！'}
                  </motion.div>
                )}

                {/* Choice buttons */}
                {!doroChoice && (
                  <div className="text-sm text-gray-500 mt-2">选择你的手势：</div>
                )}

                <div className="flex gap-4 mt-2">
                  <button
                    onClick={() => playRockPaperScissors('rock')}
                    disabled={!!doroChoice}
                    className="text-5xl hover:scale-110 transition-transform bg-pink-50 rounded-xl p-3 border-2 border-pink-200 disabled:opacity-50 disabled:hover:scale-100"
                  >
                    ✊
                  </button>
                  <button
                    onClick={() => playRockPaperScissors('paper')}
                    disabled={!!doroChoice}
                    className="text-5xl hover:scale-110 transition-transform bg-pink-50 rounded-xl p-3 border-2 border-pink-200 disabled:opacity-50 disabled:hover:scale-100"
                  >
                    ✋
                  </button>
                  <button
                    onClick={() => playRockPaperScissors('scissors')}
                    disabled={!!doroChoice}
                    className="text-5xl hover:scale-110 transition-transform bg-pink-50 rounded-xl p-3 border-2 border-pink-200 disabled:opacity-50 disabled:hover:scale-100"
                  >
                    ✌️
                  </button>
                </div>

                <button
                  onClick={() => { setIsRockPaperScissors(false); setDoroChoice(null); setRpsResult(null); setPlayerChoice(null); }}
                  className="px-4 py-2 bg-gray-300 hover:bg-gray-400 rounded-full text-sm font-bold mt-2"
                >
                  关闭
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Virus Background */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          {Array.from({ length: Math.min(virusLevel, 150) }).map((_, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 0.85, scale: 1 }}
              className="absolute w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden shadow-2xl border-2 border-pink-400"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                transform: `rotate(${Math.random() * 360}deg)`,
              }}
            >
              <img src="/angry.png" alt="Angry Virus" className="w-full h-full object-cover" />
            </motion.div>
          ))}
        </div>

        {/* Random Event Effects */}
        {randomEvent && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-[150] bg-red-500 text-white px-6 py-3 rounded-full font-bold text-lg shadow-xl"
          >
            {randomEvent.includes('地震') && '🌋 地震中...'}
            {randomEvent.includes('UFO') && '🛸 UFO 入侵中...'}
            {randomEvent.includes('陨石') && '☄️ 陨石坠落中...'}
            {randomEvent.includes('摸鱼') && '🐟 主人摸鱼中...'}
            {randomEvent.includes('停电') && '⚡ 停电中...'}
            {randomEvent.includes('红包') && '🧧 发红包中...'}
          </motion.div>
        )}

        {/* Context Menu */}
        <AnimatePresence>
          {showContextMenu && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 10 }}
              className="absolute z-50 bg-white/95 backdrop-blur-md px-5 py-3 rounded-2xl shadow-xl border-2 border-pink-300 text-pink-600 font-bold pointer-events-none whitespace-nowrap"
              style={{ left: contextMenuPos.x, top: contextMenuPos.y }}
            >
              {contextMenuText}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <div
          className={`max-w-4xl mx-auto h-[100dvh] flex flex-col relative z-10 p-4 md:p-6 pt-24 md:pt-6 ${
            isStandbyMode ? 'opacity-0 pointer-events-none' : 'opacity-100 transition-opacity duration-500'
          } ${isSleeping ? 'brightness-50' : ''}`}
        >
          {/* Avatar Area */}
          <div
            className={isCatchMode ? 'fixed z-50 transition-all duration-700 ease-in-out' : 'flex-none flex flex-col items-center justify-center py-8'}
            style={isCatchMode ? { left: `${catchPos.x}%`, top: `${catchPos.y}%`, transform: 'translate(-50%, -50%)' } : {}}
          >
            {isSleeping && (
              <div className="absolute -top-10 right-0 text-4xl font-bold text-white animate-bounce" style={{ textShadow: '0 0 10px rgba(255,255,255,0.5)' }}>
                Zzz...
              </div>
            )}
            {showIdleSign && !isSleeping && (
              <div className="absolute -top-16 left-1/2 -translate-x-1/2 bg-white px-4 py-2 rounded-lg border-2 border-gray-800 shadow-lg whitespace-nowrap z-50 animate-bounce">
                <div className="text-gray-800 font-bold">笨蛋主人睡着了吗？</div>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-8 border-r-8 border-t-8 border-transparent border-t-gray-800"></div>
              </div>
            )}
            <motion.div
              animate={
                isPeeking
                  ? { x: [0, 50, 0], rotate: [0, 10, 0] }
                  : isEating
                  ? { scale: [1, 1.1, 0.95, 1.1, 1], y: [0, -10, 0, -10, 0], rotate: [0, -5, 5, -5, 0] }
                  : isDraggingOver
                  ? { scale: 1.15, boxShadow: '0px 0px 40px 15px rgba(236, 72, 153, 0.8)' }
                  : isTyping
                  ? { y: [0, -15, 0], rotate: [0, -10, 10, 0] }
                  : currentEmotion === EMOTIONS.ANGRY || currentEmotion === EMOTIONS.DORO_VIRUS
                  ? { x: [-3, 3, -3], y: [-3, 3, -3] }
                  : { y: [0, -8, 0] }
              }
              transition={
                isPeeking
                  ? { duration: 2, repeat: Infinity }
                  : isEating
                  ? { duration: 0.5 }
                  : isTyping
                  ? { duration: 0.5, repeat: Infinity }
                  : currentEmotion === EMOTIONS.ANGRY || currentEmotion === EMOTIONS.DORO_VIRUS
                  ? { duration: 0.1, repeat: Infinity }
                  : { duration: 2, repeat: Infinity, ease: 'easeInOut' }
              }
              onDragEnter={(e) => {
                e.preventDefault();
                playPop();
                setIsDraggingOver(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingOver(true);
              }}
              onDragLeave={() => setIsDraggingOver(false)}
              onDrop={handleDrop}
              onClick={handleAvatarClick}
              className={`w-56 h-56 md:w-80 md:h-80 bg-white/80 backdrop-blur-sm rounded-full flex items-center justify-center shadow-2xl border-4 ${
                isDraggingOver ? 'border-pink-500' : 'border-pink-300'
              } relative overflow-hidden cursor-pointer`}
            >
              {useLive2D ? (
                <Live2DViewer modelUrl="/live2d/Doro/Doro.model3.json" emotion={currentEmotion} isSleeping={isSleeping} width={320} height={320} />
              ) : (
                <>
                  {!imageError && currentEmotion === EMOTIONS.NORMAL && <img src="/normal.png" alt="Normal" className="w-full h-full object-cover" onError={() => setImageError(true)} />}
                  {!imageError && currentEmotion === EMOTIONS.HAPPY && <img src="/happy.png" alt="Happy" className="w-full h-full object-cover" onError={() => setImageError(true)} />}
                  {!imageError && currentEmotion === EMOTIONS.PROUD && <img src="/smug.png" alt="Smug" className="w-full h-full object-cover" onError={() => setImageError(true)} />}
                  {!imageError && currentEmotion === EMOTIONS.SHOCK && <img src="/shock.png" alt="Shock" className="w-full h-full object-cover" onError={() => setImageError(true)} />}
                  {!imageError && (currentEmotion === EMOTIONS.ANGRY || currentEmotion === EMOTIONS.DORO_VIRUS) && <img src="/angry.png" alt="Angry" className="w-full h-full object-cover" onError={() => setImageError(true)} />}

                  {imageError && <Flower2 className="w-16 h-16 md:w-20 md:h-20 text-pink-500 absolute" />}
                </>
              )}
            </motion.div>

            {/* File Drop Hint */}
            {!isCatchMode && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.5, duration: 0.8 }}
                className="mt-4 px-4 py-1.5 bg-white/80 backdrop-blur-sm rounded-full text-pink-500 text-xs md:text-sm font-bold shadow-sm border border-pink-200 animate-pulse pointer-events-none"
              >
                {isDraggingOver ? '✨ 快喂给我吃！Doro！' : '✨ 试试把电脑里的文件拖拽到我脸上...'}
              </motion.div>
            )}
          </div>

          {/* Chat Area */}
          <div id="chat-container" className="flex-1 overflow-y-auto mb-6 space-y-6 pr-2 scrollbar-hide">
            {messages.length === 0 && (
              <div className="text-center text-pink-400/80 mt-10 font-medium">试着和 Doro 打个招呼吧...</div>
            )}
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className={`max-w-[85%] p-4 md:p-5 rounded-3xl backdrop-blur-md shadow-sm text-[15px] md:text-base leading-relaxed ${
                    msg.role === 'user' ? 'bg-pink-500 text-white rounded-br-sm' : 'bg-white/80 text-gray-800 rounded-bl-sm border border-pink-200'
                  }`}
                >
                  {msg.role === 'model' ? <TypewriterText text={msg.content} /> : msg.content}
                </motion.div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-white/80 p-5 rounded-3xl rounded-bl-sm border border-pink-200 flex space-x-2 shadow-sm">
                  <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0 }} className="w-2.5 h-2.5 bg-pink-400 rounded-full" />
                  <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-2.5 h-2.5 bg-pink-400 rounded-full" />
                  <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }} className="w-2.5 h-2.5 bg-pink-400 rounded-full" />
                </div>
              </div>
            )}
            <div ref={chatEndRef} className="h-1" />
          </div>

          {/* Input Area */}
          <div className="flex-none bg-white/70 backdrop-blur-xl p-2 rounded-full shadow-xl border border-pink-200 flex items-center">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={
                isVentingMode
                  ? '尽情吐槽吧，Doro 帮你骂回去！'
                  : isCorrupted
                  ? '别看了，快赞美 Doro!'
                  : '输入消息... (如果惹她生气了，记得说"对不起")'
              }
              className="flex-1 bg-transparent border-none outline-none px-5 text-gray-700 placeholder-pink-300/80 font-medium"
              disabled={isTyping || isCatchMode}
            />
            <button
              onClick={() => handleSend()}
              disabled={isTyping || !input.trim() || isCatchMode}
              className="bg-pink-500 hover:bg-pink-600 disabled:bg-pink-300 text-white p-3.5 rounded-full transition-all active:scale-95 shadow-md"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* DVD Standby Mode */}
        {isStandbyMode && (
          <div className="fixed z-[100] pointer-events-none" style={{ left: dvdPos.x, top: dvdPos.y, width: 128, height: 128 }}>
            <img src="/smug.png" alt="Doro DVD" className="w-full h-full object-cover rounded-full shadow-2xl border-4 border-pink-500" />
          </div>
        )}

        {/* Fireworks */}
        {showFireworks && (
          <div className="fixed inset-0 z-[90] pointer-events-none">
            {Array.from({ length: 30 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute w-4 h-4 bg-pink-500 rounded-full"
                initial={{ x: window.innerWidth / 2, y: window.innerHeight / 2, scale: 0 }}
                animate={{
                  x: window.innerWidth / 2 + (Math.random() - 0.5) * 800,
                  y: window.innerHeight / 2 + (Math.random() - 0.5) * 800,
                  scale: [0, 1.5, 0],
                  opacity: [1, 1, 0],
                }}
                transition={{ duration: 1 + Math.random(), ease: 'easeOut' }}
              />
            ))}
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0, 1.2, 1], opacity: [0, 1, 0] }}
                transition={{ duration: 2 }}
                className="text-6xl font-bold text-pink-500 drop-shadow-[0_0_15px_rgba(236,72,153,0.8)]"
              >
                看到没有！这就是纯粹的实力！Doro!
              </motion.div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
